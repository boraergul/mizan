import { describe, expect, it } from 'vitest';
import { levelOf, newGame } from './game';
import { restore, serialize } from './save';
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
      machine: { anakart: 2, islemci: 2, bellek: 3, ethernet: 1 },
      running: ['kilif'],
      route: ['akfener'],
    });
    const online = play(
      [{ type: 'accept', mission: 'sozlesme-7' }, { type: 'scan' }, { type: 'connect' }, { type: 'run', app: 'tunel' }],
      start,
    ).state;
    expect(online.session).not.toBeNull();
    expect(restore(serialize(online))).toEqual({ ...start, attempts: 1 });
  });
  it('prototipin kaydını yeni hikâyeye taşır', () => {
    const { machine, apps } = rich();
    const old = { version: 1, credits: 77, machine, apps, running: [], route: [], completed: 4, clock: 5, firstInsideAt: 1, attempts: 6 };
    const state = restore(JSON.stringify(old))!;
    expect(state).toMatchObject({ credits: 77, name: '', attempts: 6 });
    expect(levelOf(state)).toBe(9);
  });
  it('bozuk kaydı yok sayar', () => {
    for (const text of [null, '', '{', '{}', serialize(newGame()).replace('"version":2', '"version":9')]) expect(restore(text)).toBeNull();
  });
});
