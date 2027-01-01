import { describe, expect, it } from 'vitest';
import { missions, type Mission } from './content';
import { career, doneBefore, everyJob, perfectFrom, play, rich, tick, topMachine } from './testkit';
import { currentMission, newGame, type GameState } from './game';
import { isInside } from './session';

const big = (m: Mission) => m.files.filter((f) => f.sizeMb >= 1 && f.name !== m.trapFile).map((f) => f.name);
/** Her sırada kaç doğru dosya var? */
const share = (jobs: Mission[], place: (m: Mission) => number) => {
  const counts = [0, 0, 0, 0];
  for (const m of jobs) counts[place(m)]!++;
  return Math.max(...counts) / jobs.length;
};
const byName = (a: string, b: string) => a.localeCompare(b, 'tr', { numeric: true });

describe('dosya sırası', () => {
  const four = everyJob.filter((m) => big(m).length === 4);
  it('doğru dosya hiçbir sırada üçte birden fazla çıkmaz, ada göre dizince de', () => {
    expect(four.length).toBeGreaterThan(45);
    expect(share(four, (m) => big(m).indexOf(m.objectiveFile))).toBeLessThanOrEqual(0.35);
    expect(share(four, (m) => big(m).sort(byName).indexOf(m.objectiveFile))).toBeLessThanOrEqual(0.35);
  });
  it('okunacak belgeler listenin başında durur', () => {
    for (const m of everyJob) expect(m.files.findIndex((f) => f.sizeMb >= 1), m.id).toBe(m.files.filter((f) => f.sizeMb < 1).length);
  });
});

describe('yanlış dosya', () => {
  /** Takip sayıları örtmesin diye alarm kapalıdır. */
  const inside = (mode: GameState['mode']): GameState => {
    const s = perfectFrom(rich({ mode, completed: doneBefore('carsi'), running: [], machine: topMachine(1), apps: { ...newGame().apps, tunel: 2, kirici: 2, temizleyici: 2 } }), 'carsi', 0);
    return { ...s, hasObjective: false, session: { ...s.session!, alarmAt: null, tracked: null } };
  };
  const miss = (s: GameState, ...files: string[]) => files.reduce((state, file) => play([{ type: 'download', file }, tick(12)], state).state, s);
  it('sırayla 15, 30, 45 iz bırakır; okumak iz bırakmaz', () => {
    const s = inside('operator');
    expect(isInside(s.session!)).toBe(true);
    const read = play([{ type: 'read', file: 'duzen.txt' }], s).state;
    expect(read.session?.trace).toEqual(s.session?.trace);
    expect(miss(s, 'kepenk-1.log').session?.trace.wrongFile).toBe(15);
    expect(miss(s, 'kepenk-1.log', 'kepenk-3.log').session?.trace.wrongFile).toBe(45);
    expect(miss(inside('hikaye'), 'kepenk-1.log', 'kepenk-3.log', 'kepenk-4.log').session?.trace.wrongFile).toBe(45);
  });
  it('üç yanlış dosya yakalatır, tüyo okunacak belgeyi söyler', () => {
    const { report } = play([tick(1)], miss(inside('operator'), 'kepenk-1.log', 'kepenk-3.log', 'kepenk-4.log')).state;
    expect(report?.kind).toBe('trace');
    expect(report?.hints[0]).toMatchObject({ key: 'hint.wrongFile', params: { file: 'duzen.txt' } });
  });
  it('okumadan sırayla indiren oyuncu hikâyeyi ilk denemede bitiremez, okuyan bitirir', () => {
    const { log } = career();
    const orders: Record<string, (m: Mission) => string[]> = {
      'yukarıdan aşağı': big,
      'aşağıdan yukarı': (m) => big(m).reverse(),
      'üçüncüden': (m) => [2, 1, 3, 0, 4].map((i) => big(m)[i]!).filter(Boolean),
      'adla üçüncüden': (m) => [2, 1, 3, 0, 4].map((i) => big(m).sort(byName)[i]!).filter(Boolean),
    };
    for (const [name, order] of Object.entries(orders)) {
      let s: GameState = play([]).state;
      let won = 0;
      let all = 0;
      for (const [i, action] of log.entries()) {
        const mission = currentMission(s);
        // Ara makineden önce de okunmaz; okuma süresi yerine hemen indirmeye başlar.
        if (log[i + 1]?.type === 'download' && mission?.kind === 'story' && !s.completed.includes(mission.id)) {
          all++;
          let guess = s;
          for (const file of order(mission)) {
            if (!guess.session || guess.hasObjective) break;
            guess = play([{ type: 'download', file }], guess).state;
            guess = play([tick(guess.session?.task?.remaining ?? 0), tick(0.01)], guess).state;
          }
          if (guess.hasObjective && guess.session) won++;
        }
        s = play([action], s).state;
      }
      expect(all).toBe(missions.length);
      if (process.env.DOKUM) console.log(name, won);
      expect(won, name).toBeLessThanOrEqual(50);
    }
  }, 30_000);
});
