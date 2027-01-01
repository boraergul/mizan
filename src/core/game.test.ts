import { describe, expect, it } from 'vitest';
import { contract } from './contracts';
import { doneBefore, everyJob, perfect, play, rich, tick, topMachine } from './testkit';
import { appDef, appDefs, balance, cases, missions, proxies } from './content';
import { newGame, nextStep, openMissions, ramFree, reduce, type Action, type GameState } from './game';
import { traceOf } from './session';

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

describe('görev akışı', () => {
  it('doğru uygulamalar ve dosyayla görev biter, ödül verilir, ikinci iş gelir', () => {
    const { state, keys } = play(win);
    expect(state.completed).toEqual(['kirtasiye']);
    expect(state.credits).toBe(300);
    expect(state.report).toMatchObject({ kind: 'success', levelUp: 2, trace: { tunel: 10, kirici: 10, download: 4 } });
    expect(state.report?.trace.time).toBeCloseTo(28 * 0.05);
    expect(keys).toEqual(['event.success.kirtasiye', 'event.newMail']);
    expect(openMissions(state)).toHaveLength(2);
    expect(state.running).toEqual([]);
  });
  it('yanlış dosya görevi bitirmez', () => {
    const { state, keys } = play([...inside, { type: 'download', file: 'yedek-14-kasim.csv' }, tick(8)]);
    expect(keys).toEqual(['event.wrongFile.kirtasiye', 'event.wrongFileFree']);
    expect(state.hasObjective).toBe(false);
    expect(state.session?.trace).not.toHaveProperty('wrongFile');
  });
  it('iz dolunca yakalanır, 25 kredi öder ve yeniden deneyebilir', () => {
    const { state } = play([...inside, tick(1000)]);
    expect(state.report?.kind).toBe('trace');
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
    const done = play([...win, { type: 'closeReport' }, { type: 'sceneDone' }]).state;
    expect(play(win, done).state.credits).toBe(320);
    expect(play([...inside, tick(1000)], done).state.credits).toBe(300);
  });
  it('sıradaki iş gelmeden kabul edilemez', () => {
    expect(play([{ type: 'accept', mission: 'okul' }]).keys).toEqual(['error.noMission']);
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
      rich({ completed: ['kirtasiye', 'okul', 'ambar'] }),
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
  it('1. bölümde yanlış uygulama iz bırakmaz, doğrusunun adı söylenir', () => {
    const step = reduce(play(connect).state, { type: 'run', app: 'kirici' });
    expect(step.events[0]).toMatchObject({
      key: 'error.wrongApp',
      params: { app: { key: 'app.tunel' }, layer: { key: 'layer.duvar' } },
    });
    expect(step.state.session?.trace).toEqual({});
  });
});

describe('araç sırası', () => {
  const inner = (m: { layers: { type: string }[] }) => m.layers.slice(1).map((l) => l.type).join(' ');
  const late = everyJob.filter((m) => m.chapter > 1);
  it('güvenlik duvarı hep dıştadır, içerideki katmanlar görevden göreve karışır', () => {
    for (const m of everyJob) expect(m.layers[0]!.type, m.id).toBe('duvar');
    for (const m of everyJob.filter((m) => m.chapter === 1)) expect('kimlik kayit'.startsWith(inner(m)), m.id).toBe(true);
    expect(new Set(late.map(inner)).size).toBeGreaterThanOrEqual(15);
    const most = Math.max(...late.map((m) => late.filter((o) => inner(o) === inner(m)).length));
    expect(most / late.length).toBeLessThan(0.2);
    const contracts = Array.from({ length: 60 }, (_, i) => inner(contract(i + 1, 6, false)));
    expect(new Set(contracts).size).toBeGreaterThanOrEqual(15);
  });
  const wrong = (mode: GameState['mode']) => {
    const start: Action[] = [{ type: 'accept', mission: 'nakliye' }, { type: 'scan' }, { type: 'connect' }];
    return play([...start, { type: 'run', app: 'kirici' }], rich({ mode, completed: doneBefore('nakliye'), running: [] }));
  };
  it('2. bölümden sonra yanlış uygulama 4 iz bırakır, Hikâye zorluğunda 2; doğrusunun adı söylenmez', () => {
    const { state, keys } = wrong('operator');
    expect(keys).toEqual(['event.wrongApp']);
    expect(state.session).toMatchObject({ task: null, trace: { wrongApp: 4 } });
    expect(state.running).toEqual([]);
    expect(wrong('hikaye').state.session?.trace.wrongApp).toBe(2);
    const step = reduce(state, { type: 'run', app: 'kirici' });
    expect(JSON.stringify(step.events)).not.toContain('app.tunel');
  });
  it('yanlış uygulamayla sınıra ulaşan yakalanır ve tüyosunu alır', () => {
    let { state } = wrong('operator');
    while (!state.report) state = play([{ type: 'run', app: 'kirici' }, tick(0.1)], state).state;
    expect(state.report).toMatchObject({ kind: 'trace' });
    expect(state.report.hints[0]?.key).toBe('hint.wrongApp');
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
  it('Susturucu 4. seviyeden önce yazılamaz, yazılmadan çalışmaz', () => {
    expect(play([{ type: 'run', app: 'susturucu' }]).keys).toEqual(['error.notInstalled']);
    expect(play([{ type: 'develop', app: 'susturucu' }]).keys).toEqual(['error.level']);
    const second = rich({ completed: ['kirtasiye', 'okul', 'ambar'] });
    expect(play([{ type: 'develop', app: 'susturucu' }, { type: 'run', app: 'susturucu' }], second).keys).toEqual([
      'event.started.susturucu',
    ]);
  });
});

describe('yeni makineler', () => {
  const at = (n: number, over: Partial<GameState> = {}) => rich({ completed: missions.slice(0, n - 1).map((m) => m.id), ...over });
  it('kasa seviyesinde satılır, kendi parçalarıyla gelir', () => {
    expect(play([{ type: 'upgrade', part: 'kasa' }], at(18)).keys).toEqual(['error.caseLevel']);
    const { state, keys } = play([{ type: 'upgrade', part: 'kasa' }], at(19));
    expect(keys).toEqual(['event.newCase']);
    expect(state.machine).toEqual({ kasa: 2, anakart: 1, islemci: 1, bellek: 1, ethernet: 1, fiber: 0 });
    expect(play([{ type: 'upgrade', part: 'fiber' }], state).state.machine.fiber).toBe(1);
    expect(play([{ type: 'upgrade', part: 'fiber' }], at(19)).keys).toEqual(['error.noFiber']);
  });
  it('belleğe sığmayacak sürüm yazılamaz', () => {
    const three = { ...newGame().apps, tunel: 3, kirici: 3 };
    expect(play([{ type: 'develop', app: 'kirici' }], at(26, { apps: three })).keys).toEqual(['error.tooBig']);
    expect(play([{ type: 'develop', app: 'kirici' }], at(26, { apps: three, machine: topMachine(1) })).state.apps.kirici).toBe(4);
  });
  it('Dağıtıcı kapıları bölüştürür; bellek yetmezse yettiği kadarıyla başlar', () => {
    const go = (over: Partial<GameState>) =>
      play([{ type: 'accept', mission: 'kamera' }, { type: 'scan' }, { type: 'connect' }], at(39, { apps: Object.fromEntries(appDefs.map((a) => [a.id, a.faction ? 0 : Math.min(6, a.versions.length)])) as GameState['apps'], running: ['dagitici'], ...over })).state;
    const at4 = (s: GameState): GameState => ({ ...s, session: { ...s.session!, passed: s.session!.layers.findIndex((l) => l.type === 'sifre') }, running: [...s.running, 'tunel'] });
    const full = play([{ type: 'run', app: 'cozucu' }], at4(go({ machine: topMachine(3) })));
    expect(full.keys).toEqual(['event.started.cozucu', 'event.crew']);
    expect(full.state.session?.task).toMatchObject({ gates: 4 });
    const tight = play([{ type: 'run', app: 'cozucu' }], at4(go({ machine: { ...topMachine(3), bellek: 1 } })));
    expect(tight.keys).toContain('event.crew');
    const short = play([{ type: 'run', app: 'cozucu' }], at4(go({ machine: { ...topMachine(3), bellek: 1 }, running: ['dagitici', 'kilif', 'susturucu', 'cifthat', 'esleyici'] })));
    expect(short.keys).toContain('event.fewCopies');
    expect(ramFree(short.state)).toBeGreaterThanOrEqual(0);
    const alone = play([{ type: 'run', app: 'cozucu' }], at4(go({ machine: topMachine(3), running: [] })));
    expect(alone.state.session?.task).toMatchObject({ gates: 1 });
  });
});

describe('denge', () => {
  const { machine, apps } = newGame();
  const written = { ...apps, temizleyici: 1 };
  const wins = (missionId: string, over: Partial<GameState> = {}) => perfect(missionId, over).hasObjective;

  it('ilk üç iş hiçbir parça yükseltmeden bitirilebilir', () => {
    expect(wins('kirtasiye')).toBe(true);
    expect(wins('okul')).toBe(true);
    expect(wins('ambar', { apps: written })).toBe(true);
  });
  it('EDR li iş, ya Kılıf ve 8 GB bellekle ya da hızlı işlemciyle biter', () => {
    const cloak = { apps: { ...written, kilif: 1 }, running: ['kilif' as const] };
    expect(wins('nakliye', { apps: written })).toBe(false);
    expect(wins('nakliye', cloak)).toBe(false);
    expect(wins('nakliye', { ...cloak, machine: { ...machine, bellek: 2 } })).toBe(true);
    expect(wins('nakliye', { apps: written, machine: { ...machine, islemci: 2 } })).toBe(true);
  });
  it('takipli iş, zincir ve Susturucu olmadan bitmez', () => {
    const kit = {
      machine: { ...machine, bellek: 2, islemci: 2 },
      apps: { ...written, kilif: 1, susturucu: 1, zincir: 1, gozcu: 1 },
      running: ['kilif', 'susturucu', 'gozcu'] as GameState['running'],
    };
    const chain = proxies.slice(0, 3).map((p) => p.id);
    expect(wins('arsiv', kit)).toBe(false);
    expect(wins('arsiv', { ...kit, route: chain, running: ['kilif', 'gozcu'] })).toBe(false);
    expect(wins('arsiv', { ...kit, route: chain })).toBe(true);
    expect(ramFree({ ...newGame(), ...kit, route: chain })).toBeGreaterThanOrEqual(1000 + 1600);
  });
  it('her yükseltme ikinci işte izi azaltır', () => {
    const base = traceOf(perfect('ambar', { apps: written }).session!);
    const better: Partial<GameState>[] = [
      { apps: written, machine: { ...machine, islemci: 2 } },
      { apps: written, machine: { ...machine, ethernet: 2 } },
      { apps: { ...written, kirici: 2 } },
      { apps: { ...written, susturucu: 1 }, running: ['susturucu'], machine: { ...machine, bellek: 2 } },
    ];
    for (const over of better) expect(traceOf(perfect('ambar', over).session!)).toBeLessThan(base - 3);
  });
  it('zorunlu uygulamalar ve ikinci bellek, işlerin parasıyla alınabilir', () => {
    const income = balance.startingCredits + 5 * 100 + 180 + 180;
    const needed = (['temizleyici', 'susturucu', 'kilif', 'gozcu', 'zincir'] as const).map((id) => appDef(id).versions[0]!.price);
    expect(needed.reduce((a, b) => a + b, cases[0]!.parts.bellek[1]!.price)).toBeLessThanOrEqual(income);
  });
});

describe('zincir ve takip', () => {
  const ready = (over: Partial<GameState> = {}) =>
    rich({ completed: doneBefore('arsiv'), running: [], apps: { ...newGame().apps, zincir: 1, gozcu: 1 }, ...over });
  const hop: Action = { type: 'toggleHop', proxy: 'akfener' };

  it('proxy bellek kullanır, ikinci kez seçilince çıkar', () => {
    const { state } = play([hop], ready());
    expect(state.route).toEqual(['akfener']);
    expect(ramFree(ready()) - ramFree(state)).toBe(300);
    expect(play([hop], state).state.route).toEqual([]);
  });
  it('Zincir yazılmadan ve bağlıyken değiştirilemez', () => {
    expect(play([hop]).keys).toEqual(['error.notInstalled']);
    const online: Action[] = [{ type: 'accept', mission: 'arsiv' }, { type: 'scan' }, { type: 'connect' }, hop];
    expect(play(online, ready()).keys).toEqual(['error.routeWhileConnected']);
  });
  it('takip başlayınca yalnızca açık Gözcü haber verir', () => {
    const wait: Action[] = [{ type: 'accept', mission: 'arsiv' }, { type: 'scan' }, { type: 'connect' }, tick(30 / 0.055 + 1)];
    expect(play(wait, ready()).keys).toEqual([]);
    expect(play(wait, ready({ running: ['gozcu'] })).keys).toEqual(['event.alarm']);
    expect(play([...wait, tick(20)], ready()).state.report?.kind).toBe('track');
  });
  it('EDR nin kapattığı uygulama bellekten çıkar', () => {
    const { state, keys } = play(
      [
        { type: 'accept', mission: 'nakliye' }, { type: 'scan' }, { type: 'connect' },
        { type: 'run', app: 'tunel' }, tick(10), { type: 'run', app: 'temizleyici' }, tick(9),
      ],
      ready({ completed: doneBefore('nakliye'), apps: { ...newGame().apps, temizleyici: 1 } }),
    );
    expect(keys).toEqual(['event.edr']);
    expect(state.running).toEqual(['tunel']);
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
