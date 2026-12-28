import { z } from 'zod';
import balanceJson from '../data/balance.json';
import missionJson from '../data/mission.json';
import modulesJson from '../data/modules.json';

const layerType = z.enum(['kimlik', 'duvar', 'kayit']);
const moduleId = z.enum(['kirici', 'tunel', 'temizleyici', 'susturucu']);
const level = z.number().int().min(1);

const balanceSchema = z.object({
  modulePowerBase: z.number().positive(),
  modulePowerGrowth: z.number().gt(1),
  passSeconds: z.number().positive(),
  silencerNoise: z.number().gt(0).lt(1),
  passiveTracePerSecond: z.number().positive(),
  traceMax: z.number().positive(),
  caughtPenaltyRate: z.number().min(0).max(1),
  startingCredits: z.number().int().min(0),
  startingSlots: z.number().int().min(1),
  downloadSeconds: z.number().positive(),
  chapters: z.record(
    z.string(),
    z.object({ monitoring: z.number().positive(), baseReward: z.number().int().positive() }),
  ),
});

const modulesSchema = z.array(z.object({ id: moduleId, passes: layerType.nullable() }));

const missionSchema = z
  .object({
    id: z.string(),
    chapter: z.number().int(),
    // Yalnızca belgelendirme için ayrılmış adresler: oyun gerçek bir sistemi işaret edemez.
    host: z.string().regex(/\.example$/),
    address: z.string().regex(/^(192\.0\.2|198\.51\.100|203\.0\.113)\.\d{1,3}$/),
    traceLimit: z.number().positive(),
    layers: z.array(z.object({ type: layerType, level })).min(1),
    ownedModules: z.array(z.object({ id: moduleId, level })),
    files: z.array(z.object({ name: z.string(), text: z.string() })),
    objectiveFile: z.string(),
  })
  .refine((m) => m.files.some((f) => f.name === m.objectiveFile), 'objectiveFile, files içinde yok');

export type LayerType = z.infer<typeof layerType>;
export type ModuleId = z.infer<typeof moduleId>;
export type Layer = { type: LayerType; level: number };
export type OwnedModule = { id: ModuleId; level: number };
export type Balance = z.infer<typeof balanceSchema>;
export type Mission = z.infer<typeof missionSchema>;

export const balance: Balance = balanceSchema.parse(balanceJson);
export const moduleDefs = modulesSchema.parse(modulesJson);
export const mission: Mission = missionSchema.parse(missionJson);

export function chapterOf(m: Mission) {
  const chapter = balance.chapters[String(m.chapter)];
  if (!chapter) throw new Error(`Bölüm verisi yok: ${m.chapter}`);
  return chapter;
}
