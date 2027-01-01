import { z } from 'zod';
import {
  appDefs, balance, cases, factionIds, factionMissions, formats, missions, partIds, proxies, type AppId, type Apps, type Machine, type PartId,
} from './content';
import { leastRam, newMachine, nextPart, ramTotal } from './rules';
import { newGame, withGifts, type GameState } from './game';
import { proxyKinds, slots } from './proxies';
import { gameVersion, isNewer } from './version';

const VERSION = 3;
const count = z.number().int().min(0).max(100_000);

const common = {
  credits: z.number().int().min(0),
  machine: z.record(z.string(), z.number().int().min(0)),
  apps: z.record(z.string(), z.number().int().min(0)),
  running: z.array(z.string()),
  route: z.array(z.string()),
  /** 0.22.0'dan önceki kayıtlarda yoktur. */
  tired: z.array(z.string()).default([]),
  burned: z.string().nullable().default(null),
  bought: z.partialRecord(z.enum(slots.map((s) => s.id)), z.enum(proxyKinds)).default({}),
  clock: z.number().min(0),
  firstInsideAt: z.number().nullable(),
  attempts: count,
};
/** Prototipin kaydı: işler sırayla bittiği için yalnızca sayısı vardı. */
const oldSchema = z.object({ version: z.literal(1), completed: count, ...common });
const body = {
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
};
/** 2. sürümde tek bir masaüstü ve 40 görevlik hikâye vardı. */
const deskSchema = z.object({ version: z.literal(2), ...body });
const saveSchema = z.object({ version: z.literal(VERSION), ...body });
type Save = z.infer<typeof saveSchema>;

/** Açık bağlantı kaydedilmez: sayfa kapanırsa oyuncu işin başından, ceza almadan sürdürür. */
export function serialize(s: GameState): string {
  return JSON.stringify({
    version: VERSION,
    game: gameVersion,
    name: s.name,
    mode: s.mode,
    credits: s.credits,
    machine: s.machine,
    apps: s.apps,
    running: s.running.filter((id) => appDefs.some((a) => a.id === id && a.passes.length === 0)),
    route: s.route,
    tired: s.tired,
    burned: s.burned,
    bought: s.bought,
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

function upgrade(old: z.infer<typeof oldSchema>): Save {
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

/** Eski finalin görevleri artık 9. bölümdedir: oraya gelmiş oyuncu, parası ve araçlarıyla yeni 6. bölümden sürer. */
const OLD_STORY = missions.findIndex((m) => m.chapter === 6);

function widen({ version: _, ...old }: z.infer<typeof deskSchema>): Save {
  // Yeni sürümler çok daha fazla bellek ister: eldeki uygulamalar sığana kadar makine büyütülür.
  const apps = { ...newGame().apps, ...old.apps } as Apps;
  let machine = machineOf(old.machine);
  while (leastRam(apps) > ramTotal(machine)) machine = nextPart(machine, 'bellek') ? { ...machine, bellek: machine.bellek + 1 } : newMachine(machine.kasa + 1);
  const kept: Save = { ...old, machine, version: VERSION };
  if (old.story <= OLD_STORY) return kept;
  const removed = new Set(missions.slice(OLD_STORY).map((m) => m.id));
  return {
    ...kept,
    story: OLD_STORY,
    after: 0,
    choices: Object.fromEntries(Object.entries(old.choices).filter(([id]) => !removed.has(id))),
    asking: null,
    scene: null,
    delivered: old.delivered.filter((chapter) => chapter < 6),
  };
}

/** Kasanın sunmadığı bir seviye kayıtta varsa en yakınına iner; yalnızca fiber takılmamış olabilir. */
function machineOf(saved: Record<string, number>): Machine {
  const kasa = Math.min(Math.max(1, saved.kasa ?? 1), cases.length);
  const { parts } = cases[kasa - 1]!;
  const level = (id: PartId): number => (id === 'kasa' ? kasa : Math.min(Math.max(id === 'fiber' ? 0 : 1, saved[id] ?? 0), parts[id].length));
  return Object.fromEntries(partIds.map((id) => [id, level(id)])) as Machine;
}

const isApp = (id: string): id is AppId => appDefs.some((a) => a.id === id);

const stampSchema = z.object({ version: z.number(), game: z.string().optional() });

/**
 * Kaydın neden açılmadığı: `newer` daha yeni bir sürümün kaydı, `broken` okunamayan kayıt.
 * Kayıt yoksa ya da açılıyorsa null döner.
 */
export function saveProblem(text: string | null): 'newer' | 'broken' | null {
  if (!text) return null;
  try {
    const { version, game } = stampSchema.parse(JSON.parse(text));
    if (version > VERSION || (game && isNewer(game))) return 'newer';
  } catch {
    return 'broken';
  }
  return restore(text) ? null : 'broken';
}

/** Kayıt yoksa, bozuksa ya da daha yeni bir biçimdeyse null döner. */
export function restore(text: string | null): GameState | null {
  if (!text) return null;
  try {
    const raw: unknown = JSON.parse(text);
    const old = oldSchema.safeParse(raw);
    const desk = deskSchema.safeParse(raw);
    const data = old.success ? upgrade(old.data) : desk.success ? widen(desk.data) : saveSchema.parse(raw);
    const fresh = newGame();
    const machine = machineOf(data.machine);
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
      route: data.route.filter((id) => id !== data.burned && (proxies.some((p) => p.id === id) || id in data.bought)).slice(0, balance.maxHops),
      tired: data.tired,
      burned: data.burned,
      bought: data.bought,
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
