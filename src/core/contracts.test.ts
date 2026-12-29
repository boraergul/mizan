import { describe, expect, it } from 'vitest';
import { appDefs, cases, missions, missionSchema, proxies, type AppId } from './content';
import { contract } from './contracts';
import { levelOf, openMissions, rewardOf, storyOver, type GameState } from './game';
import { career, doneBefore, everyJob, perfect, perfectFrom, play, rich, tick, topMachine } from './testkit';

const numbers = Array.from({ length: 60 }, (_, i) => i + 1);
const best = {
  machine: topMachine(4),
  apps: Object.fromEntries(appDefs.map((a) => [a.id, a.faction ? 0 : a.versions.length])) as GameState['apps'],
  running: ['kilif', 'susturucu', 'gozcu', 'dedektor', 'geciktirici', 'oyalayici', 'dagitici', 'cifthat', 'esleyici'] as AppId[],
  route: proxies.slice(0, 4).map((p) => p.id),
};
const finished = missions.map((m) => m.id);

describe('hikâye', () => {
  it('64 ana görev dokuz bölüme 5, 6, 7, 7, 8, 8, 8, 8, 7 diye dağılır; kimlikler ve adresler çakışmaz', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => missions.filter((m) => m.chapter === c).length)).toEqual([5, 6, 7, 7, 8, 8, 8, 8, 7]);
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
    for (const chapter of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      for (const n of numbers) {
        const m = contract(n, chapter, chapter === 9);
        expect(() => missionSchema.parse(m)).not.toThrow();
        expect(new Set(m.files.map((f) => f.name)).size).toBe(m.files.length);
        expect(m.trapFile).not.toBe(m.objectiveFile);
        expect(contract(n, chapter, chapter === 9)).toEqual(m);
      }
    }
  });
  it('hikâye bitince sınırsız sürer, tam ücret öder ve seviye açar', () => {
    for (const n of [1, 2, 3, 7, 15, 30, 45, 60, 1000]) expect(perfectFrom(after(n), `sozlesme-${n}`).hasObjective, `${n}`).toBe(true);
    const s = after(9);
    expect(storyOver(s)).toBe(true);
    expect(rewardOf(s, openMissions(s).at(-1)!)).toBe(8000);
    const done = play([{ type: 'disconnect' }], perfectFrom(s, 'sozlesme-9')).state;
    expect(levelOf(done)).toBe(levelOf(s) + 1);
    expect(openMissions(done).at(-1)!.id).toBe('sozlesme-10');
  });
});

it.each([
  ['hiç yakalanmayan', { caught: 0 }, 5],
  ['her görevde bir kez yakalanan', { caught: 1 }, 30],
  ['topluluğa giren, pazarda satan', { caught: 1, faction: 'acikkapi', ending: 'deniz' }, 20],
] as const)('%s oyuncu hikâyeyi az sayıda ek işle bitirir', (_, player, most) => {
  const { sideJobs, state } = career(player);
  if (process.env.DOKUM) console.log(sideJobs.join(' '), '|', state.credits, state.completed.length, Object.values(state.machine).join(''), Object.values(state.apps).join(' '));
  expect(storyOver(state)).toBe(true);
  expect(Math.max(...sideJobs), sideJobs.join(' ')).toBeLessThanOrEqual(5);
  expect(sideJobs.reduce((a, b) => a + b, 0), sideJobs.join(' ')).toBeLessThanOrEqual(most);
}, 30_000);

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

it('her kasa bir öncekinin en iyi hâlinden geri kalmaz ve yuvaları son yükseltmede dolar', () => {
  for (const [i, c] of cases.entries()) {
    expect(c.parts.islemci.at(-1)!.count).toBe(c.sockets);
    expect(c.parts.bellek.at(-1)!.count).toBe(c.slots);
    const before = cases[i - 1];
    if (!before) continue;
    expect(c.level).toBeGreaterThan(before.level);
    for (const id of ['islemci', 'bellek', 'ethernet'] as const) {
      expect(c.parts[id][0]!.value, `${c.id} ${id}`).toBeGreaterThanOrEqual(before.parts[id].at(-1)!.value);
      expect(c.parts[id][0]!.count, `${c.id} ${id}`).toBeGreaterThanOrEqual(id === 'islemci' ? before.sockets : 1);
    }
  }
});
