import { describe, expect, it } from 'vitest';
import { appDefs, balance, chapterOf, hardware, missionSchema, partIds, proxies, type AppId } from './content';
import { missionAt, planOf } from './contracts';
import type { GameState } from './game';
import { nextPart, nextVersion } from './rules';
import { doneBefore, perfect, play, rich, tick } from './testkit';

const levels = Array.from({ length: 60 }, (_, i) => i + 5);

describe('üretilen işler', () => {
  it('şemaya uyar, aynı seviye hep aynı işi verir, kimlikler çakışmaz', () => {
    for (const n of levels) {
      expect(() => missionSchema.parse(missionAt(n))).not.toThrow();
      expect(new Set(missionAt(n).files.map((f) => f.name)).size).toBe(missionAt(n).files.length);
    }
    expect(missionAt(9)).toEqual(missionAt(9));
    expect(new Set(levels.map((n) => missionAt(n).id)).size).toBe(levels.length);
  });
  it('honeypot hiçbir zaman aranan dosya değildir ve uyarısı vardır', () => {
    for (const n of levels) {
      const m = missionAt(n);
      expect(m.trapFile).not.toBe(m.objectiveFile);
      expect(m.files.some((f) => f.name === 'uyari.txt')).toBe(m.trapFile !== null);
    }
  });
  it('zorluk 25. seviyeden sonra artmaz, işler sürer', () => {
    expect(planOf(5)).toEqual({ chapter: 3, layerLevel: 2, startsChapter: true });
    expect(planOf(25).layerLevel).toBe(6);
    expect(planOf(1000)).toEqual({ chapter: 6, layerLevel: 6, startsChapter: false });
    expect(missionAt(1000).files.length).toBeGreaterThan(4);
  });
  it('tam donanımlı oyuncu 5-64 arası her seviyeyi bitirebilir', () => {
    const kit = {
      machine: { anakart: 2, islemci: 3, bellek: 3, ethernet: 3 },
      apps: Object.fromEntries(appDefs.map((a) => [a.id, a.versions.length])) as GameState['apps'],
      running: ['kilif', 'susturucu', 'gozcu', 'dedektor'] as AppId[],
      route: proxies.slice(0, 4).map((p) => p.id),
    };
    for (const n of levels) expect(perfect(missionAt(n).id, kit).hasObjective, `seviye ${n}`).toBe(true);
  });
});

/**
 * Her seviyede bir kez yakalanan, sonra yetinceye kadar en ucuz yükseltmeyi alan oyuncu.
 * Parası yetmezse son bitirdiği işi tekrar oynar.
 */
function career(until: number) {
  let s: GameState = rich({ credits: balance.startingCredits, running: [] });
  const repeats: number[] = [];
  for (let level = 1; level <= until; level++) {
    const m = missionAt(level);
    s = { ...s, completed: doneBefore(m.id) };
    if (level > 1) s.credits -= Math.min(s.credits, Math.round(chapterOf(m).baseReward * balance.caughtPenaltyRate));
    let count = 0;
    const loadout = () => {
      const wanted: AppId[] = [];
      if (m.edrSeconds) wanted.push('kilif');
      if (m.alarmAt) wanted.push('gozcu');
      wanted.push('susturucu');
      let sets = [wanted.filter((id) => s.apps[id] > 0)];
      sets = [...sets, ...sets[0]!.map((id) => sets[0]!.filter((x) => x !== id)), []];
      const routes = s.apps.zincir && m.alarmAt ? [4, 3, 2, 1, 0] : [0];
      return sets.flatMap((running) => routes.map((n) => ({ running, route: proxies.slice(0, n).map((p) => p.id) })));
    };
    const wins = () => loadout().some((l) => perfect(m.id, { ...l, machine: s.machine, apps: s.apps }).hasObjective);
    while (!wins()) {
      const offers = [
        ...partIds.flatMap((part) => {
          const o = nextPart(s.machine, part);
          return o && !o.blockedBy ? [{ price: o.price, buy: { type: 'upgrade', part } as const }] : [];
        }),
        ...appDefs.flatMap((a) => {
          const o = nextVersion(s.apps, a.id);
          return o && a.level <= level && a.id !== 'dedektor' ? [{ price: o.price, buy: { type: 'develop', app: a.id } as const }] : [];
        }),
      ].sort((x, y) => x.price - y.price);
      const next = offers[0];
      if (!next) throw new Error(`Seviye ${level} her şeyle bile geçilemiyor`);
      while (s.credits < next.price) {
        s.credits += Math.round(chapterOf(missionAt(Math.max(1, level - 1))).baseReward * balance.repeatRewardRate);
        count++;
      }
      s = play([next.buy], s).state;
    }
    s.credits += chapterOf(m).baseReward;
    repeats.push(count);
  }
  return repeats;
}

it('her seviyede bir kez yakalanan oyuncu bile uzun süre aynı işi tekrarlamak zorunda kalmaz', () => {
  const repeats = career(30);
  expect(Math.max(...repeats), repeats.join(' ')).toBeLessThanOrEqual(6);
  expect(repeats.reduce((a, b) => a + b, 0), repeats.join(' ')).toBeLessThanOrEqual(30);
});

describe('honeypot', () => {
  const inside = (running: AppId[] = []) => {
    const m = missionAt(5);
    const apps = { ...rich().apps, temizleyici: 6, tunel: 6, kirici: 6, kilif: 1, dedektor: 1 };
    const machine = { anakart: 2, islemci: 3, bellek: 3, ethernet: 3 };
    const s = perfect(m.id, { apps, machine, running: ['kilif', ...running] });
    return { m, s };
  };
  it('okuyan da indiren de 20 iz bırakır', () => {
    const { m, s } = inside();
    for (const type of ['read', 'download'] as const) {
      const { state, keys } = play([{ type, file: m.trapFile! }], s);
      expect(keys).toEqual(['event.trap']);
      expect(state.session?.trace.trap).toBe(20);
      expect(state.session?.task).toBeNull();
    }
  });
  it('Dedektör açıkken listede işaretlenir', () => {
    expect(play([{ type: 'list' }], inside().s).keys).not.toContain('event.row.trap');
    expect(play([{ type: 'list' }], inside(['dedektor']).s).keys).toContain('event.row.trap');
  });
  it('iz sınırını aştırırsa bir sonraki anda yakalatır', () => {
    const { m, s } = inside();
    const trap = { type: 'read', file: m.trapFile! } as const;
    expect(play([trap, trap, trap, trap, trap, tick(0.1)], s).state.report?.kind).toBe('trace');
  });
});

it('donanım seviyeleri görselle aynı sayıdadır', () => {
  expect(partIds.map((p) => hardware[p].length)).toEqual([2, 3, 3, 3]);
});
