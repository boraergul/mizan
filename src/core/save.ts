import { z } from 'zod';
import { appDefs, balance, hardware, partIds, proxies, type AppId, type Apps, type Machine } from './content';
import { missionAt } from './contracts';
import { newGame, type GameState } from './game';

const VERSION = 1;

const saveSchema = z.object({
  version: z.literal(VERSION),
  credits: z.number().int().min(0),
  machine: z.record(z.string(), z.number().int().min(1)),
  apps: z.record(z.string(), z.number().int().min(0)),
  running: z.array(z.string()),
  route: z.array(z.string()),
  /** İşler sırayla bittiği için sayısı yeter. */
  completed: z.number().int().min(0).max(100_000),
  clock: z.number().min(0),
  firstInsideAt: z.number().nullable(),
  attempts: z.number().int().min(0),
});

/** Açık bağlantı kaydedilmez: sayfa kapanırsa oyuncu işin başından, ceza almadan sürdürür. */
export function serialize(s: GameState): string {
  return JSON.stringify({
    version: VERSION,
    credits: s.credits,
    machine: s.machine,
    apps: s.apps,
    running: s.running.filter((id) => appDefs.some((a) => a.id === id && !a.passes)),
    route: s.route,
    completed: s.completed.length,
    clock: s.clock,
    firstInsideAt: s.firstInsideAt,
    attempts: s.attempts,
  });
}

/** Kayıt yoksa, bozuksa ya da eski sürümdense null döner. */
export function restore(text: string | null): GameState | null {
  if (!text) return null;
  try {
    const data = saveSchema.parse(JSON.parse(text));
    const fresh = newGame();
    const machine = Object.fromEntries(
      partIds.map((id) => [id, Math.min(data.machine[id] ?? 1, hardware[id].length)]),
    ) as Machine;
    const apps = Object.fromEntries(
      appDefs.map((a) => [a.id, Math.min(data.apps[a.id] ?? fresh.apps[a.id], a.versions.length)]),
    ) as Apps;
    return {
      ...fresh,
      machine,
      apps,
      credits: data.credits,
      running: data.running.filter((id): id is AppId => (apps as Record<string, number>)[id]! > 0),
      route: data.route.filter((id) => proxies.some((p) => p.id === id)).slice(0, balance.maxHops),
      completed: Array.from({ length: data.completed }, (_, i) => missionAt(i + 1).id),
      clock: data.clock,
      firstInsideAt: data.firstInsideAt,
      attempts: data.attempts,
    };
  } catch {
    return null;
  }
}
