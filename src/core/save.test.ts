import { describe, expect, it } from 'vitest';
import { levelOf, newGame } from './game';
import { leastRam, ramTotal } from './rules';
import { restore, saveProblem, serialize } from './save';
import { doneBefore, play, rich } from './testkit';

describe('kayıt', () => {
  it('kazanılanları geri getirir, açık bağlantıyı getirmez', () => {
    const start = rich({
      name: 'gece',
      mode: 'hayalet',
      completed: [...doneBefore('tanisma'), 'sh1'],
      contracts: 6,
      choices: { ambar: 'sat', avukat: 'yayinla', muzayede: 'halk' },
      faction: 'sessizhat',
      format: 'hex',
      lastApps: ['tunel', 'kirici'],
      renewed: [],
      listing: { name: 'Kehribar', version: 2, power: 9, value: 0.81, earned: 300 },
      delivered: [2],
      apps: { ...newGame().apps, zincir: 1, kilif: 1, cozucu: 4, taklitci: 4 },
      machine: { kasa: 2, anakart: 1, islemci: 2, bellek: 3, ethernet: 1, fiber: 0 },
      running: ['kilif'],
      route: ['akfener'],
    });
    const online = play(
      [{ type: 'accept', mission: 'sozlesme-7' }, { type: 'scan' }, { type: 'connect' }, { type: 'run', app: 'tunel' }],
      start,
    ).state;
    expect(online.session).not.toBeNull();
    expect(restore(serialize(online))).toEqual({ ...start, route: [], attempts: 1 });
  });
  it('prototipin kaydını yeni hikâyeye taşır', () => {
    const { machine, apps } = rich();
    const old = { version: 1, credits: 77, machine, apps, running: [], route: [], completed: 4, clock: 5, firstInsideAt: 1, attempts: 6 };
    const state = restore(JSON.stringify(old))!;
    expect(state).toMatchObject({ credits: 77, name: '', attempts: 6 });
    expect(levelOf(state)).toBe(9);
  });
  it('eski final görevindeki oyuncuyu yeni 6. bölüme, sığan bir makineyle taşır', () => {
    const { machine: _, ...rest } = JSON.parse(serialize(rich({ credits: 900, apps: { ...newGame().apps, tunel: 6, kirici: 6 }, choices: { ambar: 'sat', anahtar: 'acik' }, delivered: [2, 6] })));
    const old = { ...rest, version: 2, story: 40, after: 7, scene: 'son', machine: { anakart: 3, islemci: 4, bellek: 4, ethernet: 4 } };
    const state = restore(JSON.stringify(old))!;
    expect(levelOf(state)).toBe(34);
    expect(state).toMatchObject({ credits: 900, after: 0, scene: null, choices: { ambar: 'sat' }, delivered: [2] });
    expect(leastRam(state.apps)).toBeLessThanOrEqual(ramTotal(state.machine));
    const early = restore(JSON.stringify({ ...old, story: 12, apps: newGame().apps }))!;
    expect(early.machine).toEqual({ kasa: 1, fiber: 0, ...old.machine });
  });
  it('daha yeni sürümün kaydını bozuk kayıttan ayırır', () => {
    const save = JSON.parse(serialize(newGame()));
    const problem = (change: object) => saveProblem(JSON.stringify({ ...save, ...change }));
    expect(saveProblem(null)).toBeNull();
    expect(problem({})).toBeNull();
    expect(problem({ game: undefined })).toBeNull();
    expect(problem({ game: '0.13.0' })).toBeNull();
    expect(problem({ game: '999.0.0' })).toBe('newer');
    expect(problem({ version: 99, credits: 'başka biçim' })).toBe('newer');
    expect(problem({ credits: -1 })).toBe('broken');
    expect(saveProblem('{')).toBe('broken');
  });
  it('bozuk kaydı yok sayar', () => {
    for (const text of [null, '', '{', '{}', serialize(newGame()).replace('"version":3', '"version":9')]) expect(restore(text)).toBeNull();
  });
});
