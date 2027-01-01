import { describe, expect, it } from 'vitest';
import { missions } from './content';
import { buyProblem, hopsOf, newGame, openMissions, proxyPrice, routeOf, type Action, type GameState } from './game';
import { kindsIn, reached, type Hop } from './proxies';
import { routeMbps, trackSeconds } from './rules';
import { restore, serialize } from './save';
import { career, doneBefore, play, rich, tick } from './testkit';

const ready = (mission: string, over: Partial<GameState> = {}) =>
  rich({ completed: doneBefore(mission), running: [], apps: { ...newGame().apps, zincir: 1, gozcu: 1 }, ...over });
const hop = (proxy: string): Action => ({ type: 'toggleHop', proxy });
const go = (mission: string, ...route: string[]): Action[] => [{ type: 'accept', mission }, ...route.map(hop), { type: 'scan' }, { type: 'connect' }];
const best = (s: GameState, n: number) => hopsOf(s).filter((h) => !h.burned).sort((a, b) => b.seconds - a.seconds).slice(0, n).map((h) => h.id);
/** Takip başlamış ve `seconds` saniyedir sürüyor. */
const chased = (s: GameState, seconds: number): GameState => ({ ...s, session: { ...s.session!, tracked: seconds } });

describe('şehir proxy’leri', () => {
  it('her bölümde her türden iki tane vardır ve dağılım bölüm değişince değişir', () => {
    for (const chapter of [2, 3, 4, 5, 6, 7, 8, 9]) {
      expect([...kindsIn(chapter)].sort()).toEqual(['dayanikli', 'dayanikli', 'dengeli', 'dengeli', 'hizli', 'hizli']);
      const moved = kindsIn(chapter).filter((k, i) => k !== kindsIn(chapter + 1)[i]).length;
      if (chapter < 9) expect(moved, `${chapter}`).toBeGreaterThanOrEqual(3);
    }
  });
  it('yeni iş rotayı boşaltır, aynı işi yeniden açmak boşaltmaz', () => {
    const s = play([hop('akfener')], ready('arsiv')).state;
    const { state, keys } = play([{ type: 'accept', mission: 'arsiv' }], s);
    expect(state.route).toEqual([]);
    expect(keys).toEqual(['event.accepted', 'event.routeCleared']);
    expect(play([hop('akfener'), { type: 'accept', mission: 'arsiv' }], state).state.route).toEqual(['akfener']);
  });
  it('başarılı işte kullanılan bir iş yorulur: yarı süre dayanır, sonraki işten sonra dinlenir', () => {
    const won = play([{ type: 'disconnect' }], { ...play(go('arsiv', 'akfener'), ready('arsiv')).state, hasObjective: true }).state;
    expect(won.tired).toEqual(['akfener']);
    const fresh = hopsOf({ ...won, tired: [] }).find((h) => h.id === 'akfener')!;
    expect(hopsOf(won).find((h) => h.id === 'akfener')).toMatchObject({ tired: true, seconds: fresh.seconds / 2 });
    const next = play([{ type: 'closeReport' }, ...go('carsi')], won).state;
    expect(play([{ type: 'disconnect' }], { ...next, hasObjective: true }).state.tired).toEqual([]);
  });
  it('aynı rota iki iş üst üste en iyi rota değildir', () => {
    for (const mission of missions.filter((m) => m.chapter >= 2)) {
      const s = ready(mission.id);
      for (const n of [1, 2, 3, 4]) {
        const used = best(s, n);
        expect([...best({ ...s, tired: used }, n)].sort(), `${mission.id} ${n}`).not.toEqual([...used].sort());
      }
    }
  });
});

describe('takibin ulaştığı proxy', () => {
  const online = play(go('arsiv', 'akfener', 'gokliman'), ready('arsiv')).state;
  const last = routeOf(online)[1]!;
  it('hedeften oyuncuya doğru sayılır', () => {
    const route = [{ id: 'a', seconds: 10 }, { id: 'b', seconds: 15 }] as Hop[];
    expect(reached(route, null)).toEqual([]);
    expect(reached(route, 14)).toEqual([]);
    expect(reached(route, 15).map((h) => h.id)).toEqual(['b']);
    expect(reached(route, 26).map((h) => h.id)).toEqual(['b', 'a']);
  });
  it('bir iş bitene kadar kapanır; çıkıp kaçmak da kurtarmaz', () => {
    const { state, keys } = play([{ type: 'disconnect' }], chased(online, last.seconds));
    expect(state).toMatchObject({ burned: 'gokliman', route: ['akfener'] });
    expect(keys).toEqual(['event.disconnected', 'proxy.burned']);
    expect(play([hop('gokliman')], state).keys).toEqual(['error.proxyBurned']);
    const won = play([{ type: 'connect' }], state).state;
    expect(play([{ type: 'disconnect' }], { ...won, hasObjective: true }).state.burned).toBeNull();
  });
  it('yakalanınca yalnız biri kapanır; yeniden denemek için beş proxy kalır', () => {
    const { state } = play([tick(3000)], online);
    expect(state.report).toMatchObject({ kind: 'track', notes: [{ key: 'proxy.burned' }] });
    expect(hopsOf(state).filter((h) => !h.burned)).toHaveLength(5);
  });
});

describe('özel proxy', () => {
  const buy: Action = { type: 'buyProxy', kind: 'dayanikli' };
  it('fiyatı bölümle artar; Zincir ve para ister, en çok iki tane tutulur', () => {
    expect((['hizli', 'dengeli', 'dayanikli'] as const).map((k) => proxyPrice(ready('arsiv'), k))).toEqual([18, 27, 45]);
    expect(proxyPrice(ready('sifir'), 'dayanikli')).toBe(2000);
    expect(buyProblem(rich({ completed: doneBefore('arsiv') }), 'hizli')?.key).toBe('error.notInstalled');
    expect(buyProblem(newGame(), 'hizli')?.key).toBe('market.locked');
    expect(play([buy], ready('arsiv', { credits: 44 })).keys).toEqual(['error.credits']);
    const { state } = play([buy, buy], ready('arsiv', { credits: 100 }));
    expect(state).toMatchObject({ credits: 10, bought: { 'ozel-1': 'dayanikli', 'ozel-2': 'dayanikli' } });
    expect(play([buy], state).keys).toEqual(['error.proxyFull']);
  });
  it('yorulmaz, takip ulaşırsa kaybolur', () => {
    const s = play([buy, ...go('arsiv', 'ozel-1', 'akfener')], ready('arsiv')).state;
    const won = play([{ type: 'disconnect' }], { ...s, hasObjective: true }).state;
    expect(won).toMatchObject({ tired: ['akfener'], bought: { 'ozel-1': 'dayanikli' } });
    const lost = play([tick(3000)], s).state;
    expect(lost).toMatchObject({ bought: {}, burned: 'akfener', route: [] });
    expect(lost.report?.notes.map((n) => n.key)).toEqual(['proxy.burned', 'proxy.lost']);
  });
  it('süreye ve hıza türüne göre katılır', () => {
    const s = play([buy, hop('ozel-1')], ready('arsiv')).state;
    expect(trackSeconds(routeOf(s))).toBe(36);
    expect(routeMbps(s.machine, routeOf(s))).toBeCloseTo(7.5);
  });
});

describe('kayıt ve denge', () => {
  it('proxy’lerin hâli kaydedilir; eski kayıt boş hâliyle açılır', () => {
    const s = { ...ready('arsiv'), name: 'gece', tired: ['akfener'], burned: 'gokliman', bought: { 'ozel-2': 'hizli' as const }, route: ['ozel-2', 'akfener'] };
    expect(restore(serialize(s))).toMatchObject({ tired: ['akfener'], burned: 'gokliman', bought: { 'ozel-2': 'hizli' }, route: ['ozel-2', 'akfener'] });
    const { tired: _, burned: __, bought: ___, ...old } = JSON.parse(serialize({ ...s, route: ['akfener', 'gokliman'] }));
    expect(restore(JSON.stringify(old))).toMatchObject({ tired: [], burned: null, bought: {}, route: ['akfener', 'gokliman'] });
  });
  it('hiç proxy satın almayan oyuncu hikâyeyi bitirir ve rotasını değiştirir', () => {
    const { state, log } = career();
    expect(state.completed).toHaveLength(missions.length);
    expect(log.some((a) => a.type === 'buyProxy')).toBe(false);
    let s = newGame();
    const used: string[] = [];
    for (const a of log) {
      if (a.type === 'connect' && s.route.length) used.push([...s.route].sort().join(' '));
      s = play([a], s).state;
    }
    const repeats = used.filter((r, i) => r === used[i - 1]).length;
    if (process.env.DOKUM) console.log(used.length, 'rota', new Set(used).size, 'farklı', repeats, 'tekrar');
    expect(openMissions(state).length).toBeGreaterThan(0);
    expect(new Set(used).size).toBeGreaterThan(10);
    expect(repeats).toBe(0);
  }, 30_000);
});
