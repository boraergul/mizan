import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { restore, serialize } from './save';
import { doneBefore, play, rich } from './testkit';

describe('kayıt', () => {
  it('kazanılanları geri getirir, açık bağlantıyı getirmez', () => {
    const start = rich({
      completed: doneBefore('sozlesme-7'),
      apps: { ...newGame().apps, zincir: 1, kilif: 1 },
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
  it('bozuk veya eski kaydı yok sayar', () => {
    for (const text of [null, '', '{', '{}', serialize(newGame()).replace('"version":1', '"version":0')]) {
      expect(restore(text)).toBeNull();
    }
  });
});
