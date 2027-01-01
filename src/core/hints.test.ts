import { describe, expect, it } from 'vitest';
import type { Action, GameState } from './game';
import { doneBefore, play, rich, tick } from './testkit';

const go = (mission: string): Action[] => [{ type: 'accept', mission }, { type: 'scan' }, { type: 'connect' }];
const again: Action[] = [{ type: 'closeReport' }, { type: 'connect' }];
const keys = (s: GameState) => s.report?.hints.map((h) => h.key);
const at = (mission: string, over: Partial<GameState> = {}) => rich({ completed: doneBefore(mission), running: [], ...over });

describe('tüyolar', () => {
  it('her yakalanmada bir tüyo daha açılır, üçüncüde çözüm yolu gelir', () => {
    const first = play([...go('kirtasiye'), tick(2000)]).state;
    expect(keys(first)).toEqual(['hint.time']);
    const second = play([...again, tick(2000)], first).state;
    expect(keys(second)).toEqual(['hint.time', 'hint.prepare']);
    const third = play([...again, tick(2000)], second).state;
    expect(third.report?.hints.at(-1)).toMatchObject({
      key: 'hint.path2',
      params: { app1: { key: 'app.tunel' }, app2: { key: 'app.kirici' }, file: 'notlar.txt' },
    });
  });
  it('takipte önce zinciri söyler: yoksa yazmayı, kısaysa uzatmayı', () => {
    expect(keys(play([...go('arsiv'), tick(2000)], at('arsiv')).state)).toEqual(['hint.chainWrite']);
    const apps = { ...rich().apps, zincir: 1 };
    expect(keys(play([...go('arsiv'), tick(2000)], at('arsiv', { apps, route: ['akfener'] })).state)).toEqual([
      'hint.chainLonger',
    ]);
  });
  it('EDR nin kapattığı oyuncuya, yazılıysa açmasını, değilse yazmasını söyler', () => {
    const run: Action[] = [...go('nakliye'), { type: 'run', app: 'tunel' }, tick(10), { type: 'run', app: 'temizleyici' }, tick(2000)];
    const how = (over: Partial<GameState> = {}) => play(run, at('nakliye', { apps: { ...rich().apps, temizleyici: 1 }, ...over })).state.report?.hints[0];
    expect(how()).toMatchObject({ key: 'hint.cloak', params: { how: { key: 'hint.how.write' } } });
    expect(how({ apps: { ...rich().apps, temizleyici: 1, kilif: 1 } })).toMatchObject({ params: { how: { key: 'hint.how.run' } } });
  });
  it('kapalı seviyenin uygulamasını önermez, başarıda ve yeni işte sıfırlanır', () => {
    const caught = play([...go('kirtasiye'), tick(2000), { type: 'closeReport' }]).state;
    expect(caught.hints).toHaveLength(1);
    expect(play([{ type: 'hint' }], caught).keys).toEqual(['hint.time']);
    const fresh = play([{ type: 'accept', mission: 'kirtasiye' }], caught).state;
    expect(fresh).toMatchObject({ fails: 0, hints: [] });
    expect(play([{ type: 'hint' }], fresh).keys).toEqual(['event.noHint']);
  });
});
