import { z } from 'zod';
import {
  appDefs, balance, factionIds, factionMissions, formats, hardware, missions, partIds, proxies, type AppId, type Apps, type Machine,
} from './content';
import { newGame, withGifts, type GameState } from './game';

const VERSION = 2;
const count = z.number().int().min(0).max(100_000);

const common = {
  credits: z.number().int().min(0),
  machine: z.record(z.string(), z.number().int().min(1)),
  apps: z.record(z.string(), z.number().int().min(0)),
  running: z.array(z.string()),
  route: z.array(z.string()),
  clock: z.number().min(0),
  firstInsideAt: z.number().nullable(),
  attempts: count,
};
/** Prototipin kaydı: işler sırayla bittiği için yalnızca sayısı vardı. */
const oldSchema = z.object({ version: z.literal(1), completed: count, ...common });
const saveSchema = z.object({
  version: z.literal(VERSION),
  ...common,
  name: z.string().max(16),
  mode: z.enum(['hikaye', 'operator', 'hayalet']),
  story: count,
  factionJobs: z.array(z.string()),
  contracts: count,
  after: count,
  choices: z.record(z.string(), z.string()),
  asking: z.string().nullable(),
  faction: z.enum(factionIds).nullable(),
  scene: z.string().nullable(),
  format: z.enum(formats),
  lastApps: z.array(z.string()),
  listing: z
    .object({ name: z.string().max(20), version: count, power: count, value: z.number().min(0).max(1), earned: count })
    .nullable(),
  delivered: z.array(z.number().int()),
});

/** Açık bağlantı kaydedilmez: sayfa kapanırsa oyuncu işin başından, ceza almadan sürdürür. */
export function serialize(s: GameState): string {
  return JSON.stringify({
    version: VERSION,
    name: s.name,
    mode: s.mode,
    credits: s.credits,
    machine: s.machine,
    apps: s.apps,
    running: s.running.filter((id) => appDefs.some((a) => a.id === id && a.passes.length === 0)),
    route: s.route,
    story: s.completed.filter((id) => missions.some((m) => m.id === id)).length,
    factionJobs: s.completed.filter((id) => factionMissions.some((m) => m.id === id)),
    contracts: s.contracts,
    after: s.after,
    choices: s.choices,
    asking: s.asking,
    faction: s.faction,
    scene: s.scene,
    format: s.format,
    lastApps: s.lastApps,
    listing: s.listing,
    delivered: s.delivered,
    clock: s.clock,
    firstInsideAt: s.firstInsideAt,
    attempts: s.attempts,
  });
}

/** Prototipte biten iş sayısının yeni hikâyedeki karşılığı: aynı dört iş araya girenlerle birlikte sayılır. */
const OLD_PROGRESS = [0, 1, 3, 6, 8];

function upgrade(old: z.infer<typeof oldSchema>): z.infer<typeof saveSchema> {
  const fresh = newGame();
  return {
    ...old,
    version: VERSION,
    name: '',
    mode: 'operator',
    story: OLD_PROGRESS[Math.min(old.completed, OLD_PROGRESS.length - 1)]!,
    factionJobs: [],
    contracts: Math.max(0, old.completed - 4),
    after: 0,
    choices: {},
    asking: null,
    faction: null,
    scene: null,
    format: fresh.format,
    lastApps: [],
    listing: null,
    delivered: [],
  };
}

const isApp = (id: string): id is AppId => appDefs.some((a) => a.id === id);

/** Kayıt yoksa ya da bozuksa null döner. */
export function restore(text: string | null): GameState | null {
  if (!text) return null;
  try {
    const raw: unknown = JSON.parse(text);
    const old = oldSchema.safeParse(raw);
    const data = old.success ? upgrade(old.data) : saveSchema.parse(raw);
    const fresh = newGame();
    const machine = Object.fromEntries(
      partIds.map((id) => [id, Math.min(data.machine[id] ?? 1, hardware[id].length)]),
    ) as Machine;
    const apps = Object.fromEntries(
      appDefs.map((a) => [a.id, Math.min(data.apps[a.id] ?? fresh.apps[a.id], a.versions.length)]),
    ) as Apps;
    const story = missions.slice(0, data.story).map((m) => m.id);
    const asking = missions.find((m) => m.id === data.asking && m.choice && story.includes(m.id)) ?? null;
    return withGifts({
      ...fresh,
      name: data.name,
      mode: data.mode,
      machine,
      apps,
      credits: data.credits,
      running: data.running.filter((id): id is AppId => isApp(id) && apps[id] > 0),
      route: data.route.filter((id) => proxies.some((p) => p.id === id)).slice(0, balance.maxHops),
      completed: [...story, ...data.factionJobs.filter((id) => factionMissions.some((m) => m.id === id))],
      contracts: data.contracts,
      after: data.after,
      choices: data.choices,
      asking: asking?.id ?? null,
      faction: data.faction,
      scene: data.scene,
      format: data.format,
      lastApps: data.lastApps.filter(isApp),
      listing: data.listing,
      delivered: data.delivered,
      clock: data.clock,
      firstInsideAt: data.firstInsideAt,
      attempts: data.attempts,
    });
  } catch {
    return null;
  }
}
