import { describe, expect, it } from 'vitest';
import { appDefs, balance, chapterOf, hardware, missions, missionSchema, partIds, proxies, type AppId } from './content';
import { contract } from './contracts';
import { currentMission, levelOf, openMissions, rewardOf, storyOver, type GameState } from './game';
import { nextPart, nextVersion } from './rules';
import { doneBefore, everyJob, perfect, perfectFrom, play, rich, tick } from './testkit';

const numbers = Array.from({ length: 60 }, (_, i) => i + 1);
const best = {
  machine: { anakart: 3, islemci: 4, bellek: 4, ethernet: 4 },
  apps: Object.fromEntries(appDefs.map((a) => [a.id, a.faction ? 0 : a.versions.length])) as GameState['apps'],
  running: ['kilif', 'susturucu', 'gozcu', 'dedektor', 'geciktirici', 'oyalayici'] as AppId[],
  route: proxies.slice(0, 4).map((p) => p.id),
};
const finished = missions.map((m) => m.id);

describe('hikâye', () => {
  it('40 ana görev altı bölüme 5, 6, 7, 7, 8, 7 diye dağılır; kimlikler ve adresler çakışmaz', () => {
    expect([1, 2, 3, 4, 5, 6].map((c) => missions.filter((m) => m.chapter === c).length)).toEqual([5, 6, 7, 7, 8, 7]);
    expect(new Set(everyJob.map((m) => m.id)).size).toBe(everyJob.length);
    expect(new Set(everyJob.map((m) => m.host)).size).toBe(everyJob.length);
    expect(new Set(everyJob.map((m) => m.address)).size).toBe(everyJob.length);
  });
  it('tuzağı her görevde bir belge haber verir ve aranan dosya değildir', () => {
    for (const m of everyJob) expect(m.trapFile === null || m.trapFile !== m.objectiveFile, m.id).toBe(true);
  });
  it('tam donanımlı oyuncu her görevi en zor kipte bile bitirebilir', () => {
    for (const m of missions) {
      const s = perfect(m.id, { ...best, mode: 'hayalet', lastApps: ['tunel', 'kirici', 'temizleyici', 'cozucu', 'taklitci'] });
      expect(s.hasObjective, `${m.id} ${s.report?.kind}`).toBe(true);
    }
    for (const m of everyJob.filter((j) => j.kind === 'faction')) {
      const before = everyJob.filter((j) => j.faction === m.faction).map((j) => j.id);
      const from = rich({ ...best, faction: m.faction, completed: [...doneBefore('defternobet'), ...before.slice(0, before.indexOf(m.id))] });
      expect(perfectFrom(from, m.id).hasObjective, m.id).toBe(true);
    }
  });
});

describe('sözleşmeler', () => {
  const after = (n: number) => rich({ ...best, completed: finished, contracts: n - 1 });
  it('şemaya uyar, aynı numara hep aynı işi verir', () => {
    for (const chapter of [1, 2, 3, 4, 5, 6]) {
      for (const n of numbers) {
        const m = contract(n, chapter, chapter === 6);
        expect(() => missionSchema.parse(m)).not.toThrow();
        expect(new Set(m.files.map((f) => f.name)).size).toBe(m.files.length);
        expect(m.trapFile).not.toBe(m.objectiveFile);
        expect(contract(n, chapter, chapter === 6)).toEqual(m);
      }
    }
  });
  it('hikâye bitince sınırsız sürer, tam ücret öder ve seviye açar', () => {
    for (const n of [1, 2, 3, 7, 15, 30, 45, 60, 1000]) expect(perfectFrom(after(n), `sozlesme-${n}`).hasObjective, `${n}`).toBe(true);
    const s = after(9);
    expect(storyOver(s)).toBe(true);
    expect(rewardOf(s, openMissions(s).at(-1)!)).toBe(1900);
    const done = play([{ type: 'disconnect' }], perfectFrom(s, 'sozlesme-9')).state;
    expect(levelOf(done)).toBe(levelOf(s) + 1);
    expect(openMissions(done).at(-1)!.id).toBe('sozlesme-10');
  });
});

/**
 * Her görevde bir kez yakalanan, sonra yetinceye kadar en ucuz yükseltmeyi alan oyuncu.
 * Parası yetmezse sözleşme yapar. Aracını satmaz, topluluğa girmez.
 */
function career(caught = 1) {
  let s: GameState = rich({ credits: balance.startingCredits, running: [] });
  const sideJobs: number[] = [];
  for (const m of missions) {
    s.credits -= Math.min(s.credits, caught * Math.round(chapterOf(m).baseReward * balance.caughtPenaltyRate));
    let count = 0;
    const attempt = () => {
      const wanted = (['susturucu', 'gozcu', 'kilif', 'oyalayici', 'geciktirici'] as AppId[]).filter((id) => s.apps[id] > 0);
      const sets = [wanted, ...wanted.map((id) => wanted.filter((x) => x !== id)), wanted.slice(0, 2), wanted.slice(0, 1), []];
      const routes = s.apps.zincir && m.alarmAt ? [4, 3, 2, 1, 0] : [0];
      for (const running of sets) {
        for (const n of routes) {
          const end = perfectFrom({ ...s, running, route: proxies.slice(0, n).map((p) => p.id) }, m.id);
          if (end.hasObjective) return end;
        }
      }
      return null;
    };
    let won = attempt();
    while (!won) {
      const offers = [
        ...partIds.flatMap((part) => {
          const o = nextPart(s.machine, part);
          return o && !o.blockedBy ? [{ price: o.price, buy: { type: 'upgrade', part } as const }] : [];
        }),
        ...appDefs.flatMap((a) => {
          const o = nextVersion(s.apps, a.id);
          return o && !a.faction && a.level <= levelOf(s) && a.id !== 'dedektor' ? [{ price: o.price, buy: { type: 'develop', app: a.id } as const }] : [];
        }),
      ].sort((x, y) => x.price - y.price);
      const next = offers[0];
      if (!next) throw new Error(`${m.id} her şeyle bile geçilemiyor`);
      while (s.credits < next.price) {
        s = { ...s, credits: s.credits + Math.round(chapterOf(m).baseReward * (levelOf(s) >= 3 ? balance.contractRewardRate : balance.repeatRewardRate)), contracts: s.contracts + 1 };
        count++;
      }
      s = play([next.buy], s).state;
      won = attempt();
    }
    expect(currentMission(won)?.id).toBe(m.id);
    s = play([{ type: 'disconnect' }], won).state;
    if (m.choice) s = play([{ type: 'choose', option: m.choice[0]!.id }], s).state;
    s = { ...s, report: null, scene: null, running: [], route: [] };
    sideJobs.push(count);
  }
  return { sideJobs, state: s };
}

it('her görevde bir kez yakalanan oyuncu hikâyeyi az sayıda ek işle bitirir', () => {
  const { sideJobs, state } = career();
  if (process.env.DOKUM) console.log(sideJobs.join(' '), state.credits, JSON.stringify(state.machine), JSON.stringify(state.apps));
  expect(storyOver(state)).toBe(true);
  expect(Math.max(...sideJobs), sideJobs.join(' ')).toBeLessThanOrEqual(5);
  expect(sideJobs.reduce((a, b) => a + b, 0), sideJobs.join(' ')).toBeLessThanOrEqual(30);
});

describe('honeypot', () => {
  const m = everyJob.find((j) => j.id === 'kredi')!;
  const inside = (running: AppId[] = []) => perfect('kredi', { ...best, running: ['kilif', ...running] });
  it('okuyan da indiren de 20 iz bırakır', () => {
    for (const type of ['read', 'download'] as const) {
      const { state, keys } = play([{ type, file: m.trapFile! }], inside());
      expect(keys).toEqual(['event.trap']);
      expect(state.session?.trace.trap).toBe(20);
      expect(state.session?.task).toBeNull();
    }
  });
  it('Dedektör açıkken listede işaretlenir', () => {
    expect(play([{ type: 'list' }], inside()).keys).not.toContain('event.row.trap');
    expect(play([{ type: 'list' }], inside(['dedektor'])).keys).toContain('event.row.trap');
  });
  it('iz sınırını aştırırsa bir sonraki anda yakalatır', () => {
    const trap = { type: 'read', file: m.trapFile! } as const;
    expect(play([trap, trap, trap, trap, trap, tick(0.1)], inside()).state.report?.kind).toBe('trace');
  });
});

it('donanım seviyeleri', () => {
  expect(partIds.map((p) => hardware[p].length)).toEqual([3, 4, 4, 4]);
});
