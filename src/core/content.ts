import { z } from 'zod';
import appsJson from '../data/apps.json';
import balanceJson from '../data/balance.json';
import hardwareJson from '../data/hardware.json';
import missionsJson from '../data/missions.json';
import proxiesJson from '../data/proxies.json';

const layerType = z.enum(['kimlik', 'duvar', 'kayit']);
const appId = z.enum(['tunel', 'kirici', 'temizleyici', 'susturucu', 'kilif', 'gozcu', 'zincir', 'dedektor', 'radyo']);
const price = z.number().int().min(0);

const balanceSchema = z.object({
  appPowerBase: z.number().positive(),
  appPowerGrowth: z.number().gt(1),
  passSeconds: z.number().positive(),
  silencerNoise: z.number().gt(0).lt(1),
  downloadNoise: z.number().gt(0),
  passiveTracePerSecond: z.number().positive(),
  traceMax: z.number().positive(),
  caughtPenaltyRate: z.number().min(0).max(1),
  repeatRewardRate: z.number().min(0).max(1),
  edrTrace: z.number().positive(),
  /** Honeypot'a dokunmanın izi. */
  trapTrace: z.number().positive(),
  homeTrackSeconds: z.number().positive(),
  /** Zincire eklenen her sunucu bağlantı hızını bununla çarpar. */
  hopSpeed: z.number().gt(0).max(1),
  maxHops: z.number().int().positive(),
  startingCredits: z.number().int().min(0),
  systemRamMb: z.number().int().positive(),
  chapters: z.record(
    z.string(),
    z.object({ monitoring: z.number().positive(), baseReward: z.number().int().positive() }),
  ),
});

/** `value`: anakartta takılabilen en yüksek parça seviyesi, işlemcide GHz, bellekte MB, ethernette Mb/sn. */
const parts = z.array(z.object({ name: z.string(), price, value: z.number().positive() })).min(1);
const hardwareSchema = z.object({ anakart: parts, islemci: parts, bellek: parts, ethernet: parts });

const appSchema = z.object({
  id: appId,
  passes: layerType.nullable(),
  /** İşi bitince kapanmaz; kapatılana kadar bellekte kalır. */
  stays: z.boolean(),
  installed: z.boolean(),
  /** Oyuncunun uygulamayı yazabildiği ilk seviye. */
  level: z.number().int().min(1),
  versions: z.array(z.object({ ramMb: z.number().int().positive(), price })).min(1),
});

const point = z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100) });

/** `seconds`: takibin bu sunucuyu aşma süresi. */
const proxySchema = point.extend({ id: z.string(), name: z.string(), seconds: z.number().positive() });

const textParams = z.record(z.string(), z.union([z.string(), z.number()]));

export const missionSchema = z
  .object({
    id: z.string(),
    /** Posta ve olay metinlerinin anahtarı; üretilen işler ortak metin kullanır. */
    textId: z.string(),
    params: textParams,
    /** Honeypot: açan ya da indiren büyük iz bırakır. */
    trapFile: z.string().nullable(),
    /** Doğru dosyayı anlatan belge; tüyolarda geçer. */
    clueFile: z.string(),
    chapter: z.number().int(),
    // Yalnızca belgelendirme için ayrılmış adresler: oyun gerçek bir sistemi işaret edemez.
    host: z.string().regex(/\.example$/),
    address: z.string().regex(/^(192\.0\.2|198\.51\.100|203\.0\.113)\.\d{1,3}$/),
    /** Haritadaki yeri, yüzde olarak. */
    map: point,
    /** EDR varsa: içeride çalışan bir uygulamayı bu kadar saniye sonra yakalar. */
    edrSeconds: z.number().positive().nullable(),
    /** Takip varsa: iz bu değere ulaşınca başlar. */
    alarmAt: z.number().positive().nullable(),
    traceLimit: z.number().positive(),
    layers: z.array(z.object({ type: layerType, level: z.number().int().min(1), port: z.number().int() })).min(1),
    files: z.array(z.object({ name: z.string(), text: z.string(), params: textParams.optional(), sizeMb: z.number().positive() })),
    objectiveFile: z.string(),
  })
  .refine(
    (m) => [m.objectiveFile, m.clueFile, m.trapFile].every((n) => n === null || m.files.some((f) => f.name === n)),
    'objectiveFile, clueFile veya trapFile, files içinde yok',
  );

export type LayerType = z.infer<typeof layerType>;
export type AppId = z.infer<typeof appId>;
export type PartId = keyof z.infer<typeof hardwareSchema>;
export type Mission = z.infer<typeof missionSchema>;
export type Layer = Mission['layers'][number];
export type AppDef = z.infer<typeof appSchema>;
/** Takılı parçaların seviyesi; 1'den başlar. */
export type Machine = Record<PartId, number>;
/** Kurulu uygulamaların sürümü; 0 kurulu değil demektir. */
export type Apps = Record<AppId, number>;

export const balance = balanceSchema.parse(balanceJson);
export const hardware = hardwareSchema.parse(hardwareJson);
export const partIds = Object.keys(hardware) as PartId[];
export const appDefs = z.array(appSchema).parse(appsJson);
export const proxies = z.array(proxySchema).parse(proxiesJson);
export const missions = z.array(missionSchema).min(1).parse(missionsJson);

export function appDef(id: AppId): AppDef {
  const def = appDefs.find((a) => a.id === id);
  if (!def) throw new Error(`Uygulama verisi yok: ${id}`);
  return def;
}

export function chapterOf(m: Mission) {
  const chapter = balance.chapters[String(m.chapter)];
  if (!chapter) throw new Error(`Bölüm verisi yok: ${m.chapter}`);
  return chapter;
}
