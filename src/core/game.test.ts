import { describe, expect, it } from 'vitest';
import { missions } from './content';
import { newGame, nextStep, openMissions, reduce, type Action, type GameState } from './game';
import { appFor } from './rules';
import { traceOf } from './session';

function play(actions: Action[], from: GameState = newGame()) {
  let state = from;
  let keys: string[] = [];
  for (const a of actions) {
    const step = reduce(state, a);
    state = step.state;
    keys = step.events.map((e) => e.key);
  }
  return { state, keys };
}
const tick = (seconds: number): Action => ({ type: 'tick', seconds });
const connect: Action[] = [{ type: 'accept', mission: 'kirtasiye' }, { type: 'scan' }, { type: 'connect' }];
const inside: Action[] = [
  ...connect,
  { type: 'run', app: 'tunel' },
  tick(10),
  { type: 'kill', app: 'radyo' },
  { type: 'run', app: 'kirici' },
  tick(10),
];
const win: Action[] = [...inside, { type: 'download', file: 'yedek-13-kasim.csv' }, tick(8), { type: 'disconnect' }];
const rich = (over: Partial<GameState> = {}): GameState => ({ ...newGame(), credits: 5000, ...over });

describe('görev akışı', () => {
  it('doğru uygulamalar ve dosyayla görev biter, ödül verilir, ikinci iş gelir', () => {
    const { state, keys } = play(win);
    expect(state.completed).toEqual(['kirtasiye']);
    expect(state.credits).toBe(300);
    expect(state.report).toMatchObject({ kind: 'success', trace: { tunel: 10, kirici: 10, download: 4 } });
    expect(state.report?.trace.time).toBeCloseTo(28 * 0.05);
    expect(keys).toEqual(['event.success.kirtasiye', 'event.newMail']);
    expect(openMissions(state)).toHaveLength(2);
    expect(state.running).toEqual([]);
  });
  it('yanlış dosya görevi bitirmez', () => {
    const { state, keys } = play([...inside, { type: 'download', file: 'yedek-14-kasim.csv' }, tick(8)]);
    expect(keys).toEqual(['event.wrongFile.kirtasiye']);
    expect(state.hasObjective).toBe(false);
  });
  it('iz dolunca yakalanır, 25 kredi öder ve yeniden deneyebilir', () => {
    const { state } = play([...inside, tick(1000)]);
    expect(state.report?.kind).toBe('caught');
    expect(state.credits).toBe(175);
    const again = play([{ type: 'closeReport' }, { type: 'connect' }], state).state;
    expect(again.session?.elapsed).toBe(0);
    expect(again.attempts).toBe(2);
  });
  it('ceza bakiyeyi sıfırın altına indirmez', () => {
    expect(play([...inside, tick(1000)], { ...newGame(), credits: 10 }).state.credits).toBe(0);
  });
  it('dosyayı almadan çıkmak ceza getirmez', () => {
    const { state } = play([...inside, { type: 'disconnect' }]);
    expect(state.credits).toBe(200);
    expect(state.report).toBeNull();
  });
  it('tekrar oynanan iş ödülün %20 sini verir, yakalanınca ceza yoktur', () => {
    const done = play([...win, { type: 'closeReport' }]).state;
    expect(play(win, done).state.credits).toBe(320);
    expect(play([...inside, tick(1000)], done).state.credits).toBe(300);
  });
  it('sıradaki iş gelmeden kabul edilemez', () => {
    expect(play([{ type: 'accept', mission: 'ambar' }]).keys).toEqual(['error.noMission']);
  });
});

describe('uygulamalar ve bellek', () => {
  it('sığmayan uygulama açılmaz, yer açılınca açılır', () => {
    const { state, keys } = play([...connect, { type: 'run', app: 'tunel' }, tick(10), { type: 'run', app: 'kirici' }]);
    expect(keys).toEqual(['error.noRam']);
    expect(state.session?.task).toBeNull();
    expect(play([{ type: 'kill', app: 'radyo' }, { type: 'run', app: 'kirici' }], state).keys).toEqual(['event.started.kirici']);
  });
  it('8 GB bellekte radyo ve Susturucu açıkken de içeri girilir', () => {
    const { state } = play(
      [
        { type: 'upgrade', part: 'bellek' },
        { type: 'develop', app: 'susturucu' },
        { type: 'run', app: 'susturucu' },
        ...connect,
        { type: 'run', app: 'tunel' },
        tick(10),
        { type: 'run', app: 'kirici' },
        tick(10),
      ],
      rich(),
    );
    expect(state.running).toEqual(['radyo', 'susturucu', 'tunel']);
    expect(state.session?.trace.tunel).toBeCloseTo(6);
  });
  it('Kırıcı işi bitince kapanır, Tünel açık kalır', () => {
    expect(play(inside).state.running).toEqual(['tunel']);
  });
  it('Tünel kapanınca bağlantı kopar', () => {
    const { state } = play([...inside, { type: 'kill', app: 'tunel' }]);
    expect(state.session).toBeNull();
    expect(state.running).toEqual([]);
  });
  it('çalışırken kapatılan uygulama katmanı geçmez', () => {
    const { state } = play([...inside.slice(0, -1), { type: 'kill', app: 'kirici' }, tick(20)]);
    expect(state.session).toMatchObject({ passed: 1, task: null });
  });
  it('yanlış uygulamada doğrusunun adını söyler', () => {
    const step = reduce(play(connect).state, { type: 'run', app: 'kirici' });
    expect(step.events[0]).toMatchObject({
      key: 'error.wrongApp',
      params: { app: { key: 'app.tunel' }, layer: { key: 'layer.duvar' } },
    });
  });
});

describe('yükseltme', () => {
  it('parça satın alır, bakiyeyi düşer', () => {
    const { state } = play([{ type: 'upgrade', part: 'bellek' }]);
    expect(state.machine.bellek).toBe(2);
    expect(state.credits).toBe(80);
  });
  it('parası, anakartı yetmeyene veya bağlı olana satmaz', () => {
    expect(play([{ type: 'upgrade', part: 'bellek' }, { type: 'upgrade', part: 'islemci' }]).keys).toEqual(['error.credits']);
    const twice: Action[] = [{ type: 'upgrade', part: 'islemci' }, { type: 'upgrade', part: 'islemci' }];
    expect(play(twice, rich()).keys).toEqual(['error.boardTooOld']);
    expect(play([{ type: 'upgrade', part: 'anakart' }, ...twice], rich()).state.machine.islemci).toBe(3);
    expect(play([...connect, { type: 'upgrade', part: 'bellek' }]).keys).toEqual(['error.whileConnected']);
  });
  it('Susturucu yazılmadan çalışmaz', () => {
    expect(play([{ type: 'run', app: 'susturucu' }]).keys).toEqual(['error.notInstalled']);
    expect(play([{ type: 'develop', app: 'susturucu' }, { type: 'run', app: 'susturucu' }]).keys).toEqual([
      'event.started.susturucu',
    ]);
  });
});

/** İşi hatasız oynar; 60 saniye dosya okumaya ayrılır. */
function perfect(from: GameState, missionId: string): GameState {
  const mission = missions.find((m) => m.id === missionId)!;
  let { state } = play([{ type: 'accept', mission: missionId }, { type: 'scan' }, { type: 'connect' }], from);
  const wait = () => (state = play([tick(state.session?.task?.remaining ?? 0)], state).state);
  for (const layer of mission.layers) {
    state = play([{ type: 'run', app: appFor(layer.type) }], state).state;
    wait();
  }
  state = play([tick(60), { type: 'download', file: mission.objectiveFile }], state).state;
  wait();
  return state;
}

describe('denge', () => {
  const quiet = (over: Partial<GameState> = {}) =>
    rich({ completed: ['kirtasiye'], running: [], ...over });

  it('bütün işler hiçbir yükseltme almadan bitirilebilir', () => {
    for (const m of missions) expect(perfect(quiet(), m.id).hasObjective, m.id).toBe(true);
  });
  it('her yükseltme ikinci işte izi azaltır', () => {
    const base = traceOf(perfect(quiet(), 'ambar').session!);
    const machine = newGame().machine;
    const apps = newGame().apps;
    const better: GameState[] = [
      quiet({ machine: { ...machine, islemci: 2 } }),
      quiet({ machine: { ...machine, ethernet: 2 } }),
      quiet({ apps: { ...apps, kirici: 2 } }),
      quiet({ apps: { ...apps, susturucu: 1 }, running: ['susturucu'], machine: { ...machine, bellek: 2 } }),
    ];
    for (const start of better) expect(traceOf(perfect(start, 'ambar').session!)).toBeLessThan(base - 3);
  });
});

describe('duraklatma', () => {
  it('iz ve saat ilerlemez, eylemler beklemeye alınır', () => {
    const before = play(inside).state;
    const { state, keys } = play([{ type: 'togglePause' }, tick(60), { type: 'list' }], before);
    expect(keys).toEqual(['error.paused']);
    expect(state.session).toEqual(before.session);
    expect(state.clock).toBe(before.clock);
  });
});

it('sıradaki iş satırı akışı izler', () => {
  const steps = inside.map((_, i) => nextStep(play(inside.slice(0, i + 1)).state));
  expect(steps).toEqual(['scan', 'connect', 'pass', 'wait', 'memory', 'pass', 'wait', 'search']);
  expect(nextStep(newGame())).toBe('mail');
});
