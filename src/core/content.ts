import { z } from 'zod';
import appsJson from '../data/apps.json' with { type: 'json' };
import balanceJson from '../data/balance.json' with { type: 'json' };
import hardwareJson from '../data/hardware.json' with { type: 'json' };
import ordersJson from '../data/orders.json' with { type: 'json' };
import proxiesJson from '../data/proxies.json' with { type: 'json' };
import { jobs } from '../story';

const layerType = z.enum(['duvar', 'kimlik', 'kayit', 'sifre', 'cihaz']);
const appId = z.enum([
  'tunel', 'kirici', 'temizleyici', 'cozucu', 'taklitci', 'susturucu', 'kilif', 'gozcu', 'zincir', 'dedektor',
  'cevirici', 'geciktirici', 'oyalayici', 'dagitici', 'cifthat', 'esleyici', 'sessizkirici', 'ikili', 'fisilti', 'radyo',
]);
const factionId = z.enum(['acikkapi', 'golgepazar', 'sessizhat']);
export const formats = ['duz', 'base64', 'hex', 'parcali'] as const;
const formatId = z.enum(formats);
const price = z.number().int().min(0);
const share = z.number().min(0).max(1);

const balanceSchema = z.object({
  appPowerBase: z.number().positive(),
  appPowerGrowth: z.number().gt(1),
  passSeconds: z.number().positive(),
  silencerNoise: z.number().gt(0).lt(1),
  downloadNoise: z.number().gt(0),
  passiveTracePerSecond: z.number().positive(),
  traceMax: z.number().positive(),
  caughtPenaltyRate: share,
  repeatRewardRate: share,
  edrTrace: z.number().positive(),
  /** Honeypot'a dokunmanın izi. */
  trapTrace: z.number().positive(),
  /** SIEM iki geçişi birleştirirse, WAF bir denemeyi tanırsa, yanlış makineye atlanırsa eklenen iz. */
  siemTrace: z.number().positive(),
  wafTrace: z.number().positive(),
  hopTrace: z.number().positive(),
  /** Katmana uymayan uygulamanın izi; 1. bölümde sayılmaz. Hikâye zorluğunda bu cezalar `storyPenalty` ile çarpılır. */
  wrongAppTrace: z.number().positive(),
  wrongFileTrace: z.number().positive(),
  storyPenalty: share,
  /** SOAR'ın tüneli kesmesi için geçen süre; ikincisi Oyalayıcı açıkken. */
  soarSeconds: z.number().positive(),
  stallSeconds: z.number().positive(),
  /** Bekçi'nin tanıdığı uygulamanın gürültü çarpanı ve iş başına yenilenebilen imza sayısı. */
  bekciNoise: z.number().gt(1),
  renewals: z.number().int().positive(),
  /** Fısıltı açıkken geçen sürenin izi. */
  whisper: z.number().gt(0).lt(1),
  homeTrackSeconds: z.number().positive(),
  /** Zincire eklenen her sunucu bağlantı hızını bununla çarpar. */
  maxHops: z.number().int().positive(),
  /** Proxy türleri: takibi oyaladığı süre, indirme hızına çarpanı ve Pazar'daki fiyatının bölüm ödülüne oranı. */
  proxyKinds: z.record(z.enum(['hizli', 'dengeli', 'dayanikli']), z.object({ seconds: z.number().positive(), speed: z.number().gt(0).max(1), price: z.number().positive() })),
  /** Son işte kullanılan proxy takibi bu oranda oyalar. */
  tiredRate: z.number().gt(0).max(1),
  startingCredits: z.number().int().min(0),
  systemRamMb: z.number().int().positive(),
  /** Topluluk davetinin geldiği yakınlık puanı. */
  inviteAt: z.number().int().positive(),
  factionRewardRate: share,
  contractRewardRate: share,
  saleRate: share,
  saleDecay: share,
  orderRate: share,
  /** Fiberden indirmenin gürültüsü. */
  fiberNoise: z.number().gt(0),
  /** Aynı işe eklenen her işlemcinin kattığı hız ve paralel yürüyen her ek işin gürültüsü. */
  crewGain: share,
  crewNoise: share,
  /** Hat kesici devreye girince indirme hızı bununla çarpılır. */
  cutSpeed: z.number().gt(0).lt(1),
  /** Eşleyici, küme süresini bununla uzatır. */
  syncStretch: z.number().gt(1),
  /** Eski makine, ödenen paranın bu kadarına geri alınır. */
  tradeRate: share,
  /** Katman seviyesine göre iş yükü: büyük makineler büyük kapılara karşı çalışır. */
  layerLoad: z.array(z.number().min(1)),
  /** Zorluk, bütün izi bununla çarpar. */
  modes: z.object({ hikaye: z.number().positive(), operator: z.number().positive(), hayalet: z.number().positive() }),
  chapters: z.record(
    z.string(),
    z.object({ monitoring: z.number().positive(), baseReward: z.number().int().positive() }),
  ),
});

/**
 * `value`: anakartta takılabilen en yüksek parça seviyesi, işlemcide GHz, bellekte toplam MB, ağ kartlarında Mb/sn.
 * `count`: takılı işlemci ya da bellek sayısı. Fiyatı 0 olan ilk parça kasayla gelir.
 */
const parts = z.array(z.object({ name: z.string(), price, value: z.number().positive(), count: z.number().int().positive() }));
const caseSchema = z.object({
  id: z.enum(['masaustu', 'istasyon', 'sunucu', 'kabin']),
  name: z.string(),
  /** Satın alınabildiği seviye. */
  level: z.number().int().min(1),
  price,
  sockets: z.number().int().positive(),
  slots: z.number().int().positive(),
  parts: z.object({ anakart: parts.min(1), islemci: parts.min(1), bellek: parts.min(1), ethernet: parts.min(1), fiber: parts }),
});

const appSchema = z.object({
  id: appId,
  passes: z.array(layerType),
  /** İşi bitince kapanmaz; kapatılana kadar bellekte kalır. */
  stays: z.boolean(),
  installed: z.boolean(),
  /** Oyuncunun uygulamayı yazabildiği ilk seviye. */
  level: z.number().int().min(1),
  /** Seviyeye gelince bu sürümü bedava kurulur. */
  gift: z.number().int().positive().optional(),
  /** Yalnızca bu topluluğun özel göreviyle kazanılır. */
  faction: factionId.optional(),
  /** Kendi gürültüsü ve gücünün kaç sürüm geriden geldiği. */
  noise: z.number().positive().default(1),
  behind: z.number().int().min(0).default(0),
  versions: z.array(z.object({ ramMb: z.number().int().positive(), price })).min(1),
});

const point = z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100) });

/** `seconds`: takibin bu sunucuyu aşma süresi. */
const proxySchema = point.extend({ id: z.string(), name: z.string() });

const textParams = z.record(z.string(), z.union([z.string(), z.number()]));
const files = z.array(z.object({ name: z.string(), text: z.string(), params: textParams.optional(), sizeMb: z.number().positive() }));

export const missionSchema = z
  .object({
    id: z.string(),
    kind: z.enum(['story', 'faction', 'contract']),
    faction: factionId.nullable(),
    /** Posta ve olay metinlerinin anahtarı; üretilen işler ortak metin kullanır. */
    textId: z.string(),
    params: textParams,
    /** Honeypot: açan ya da indiren büyük iz bırakır. */
    trapFile: z.string().nullable(),
    /** Doğru dosyayı anlatan belge; tüyolarda geçer. */
    clueFile: z.string(),
    chapter: z.number().int().min(1).max(9),
    // Yalnızca belgelendirme için ayrılmış adresler: oyun gerçek bir sistemi işaret edemez.
    host: z.string().regex(/\.example$/),
    address: z.string().regex(/^(192\.0\.2|198\.51\.100|203\.0\.113)\.\d{1,3}$/),
    /** Haritadaki yeri, yüzde olarak. */
    map: point,
    /** EDR varsa: içeride çalışan bir uygulamayı bu kadar saniye sonra yakalar. */
    edrSeconds: z.number().positive().nullable(),
    /** Takip varsa: iz bu değere ulaşınca başlar. */
    alarmAt: z.number().positive().nullable(),
    /** WAF varsa: tanımadığı tek biçim. */
    waf: formatId.nullable(),
    /** SIEM varsa: iki katman geçişi arasında bu kadar saniye yoksa ikisini birleştirir. */
    siemSeconds: z.number().positive().nullable(),
    /** SOAR varsa: iz bu değere ulaşınca tüneli kesmek için geri sayar. */
    soarAt: z.number().positive().nullable(),
    /** Bekçi, son başarılı işte kullanılan uygulamaları tanır. */
    bekci: z.boolean(),
    /** Ara makine: `at` katmandan sonra durulur, içerideki doğru makineye atlanır. */
    /** Küme varsa: bir katmanın kapılarından ilki geçilince ötekiler bu kadar saniye içinde geçilmelidir. */
    windowSeconds: z.number().positive().nullable().default(null),
    /** Yedek düğüm varsa: bu kadar saniye boş durulursa son geçilen katman yeniden kapanır. */
    failoverSeconds: z.number().positive().nullable().default(null),
    /** Hat kesici varsa: iz bu değere ulaşınca indirme hattını keser. */
    cutAt: z.number().positive().nullable().default(null),
    pivot: z.object({ at: z.number().int().min(1), hosts: z.array(z.string()).min(2), target: z.string(), clueFile: z.string(), files }).nullable(),
    traceLimit: z.number().positive(),
    layers: z.array(z.object({ type: layerType, level: z.number().int().min(1), port: z.number().int(), gates: z.number().int().min(1).max(8).default(1) })).min(1),
    files,
    objectiveFile: z.string(),
    /** Topluluklara yakınlık veren ya da finali belirleyen seçim. */
    choice: z.array(z.object({ id: z.string(), faction: factionId.nullable() })).length(2).nullable(),
    /** İş bitince oynayan video. */
    video: z.string().nullable(),
  })
  .refine(
    (m) => [m.objectiveFile, m.clueFile, m.trapFile].every((n) => n === null || m.files.some((f) => f.name === n)),
    'objectiveFile, clueFile veya trapFile, files içinde yok',
  )
  .refine((m) => m.layers.every((l) => l.gates === 1 || m.windowSeconds !== null), 'küme süresi yok')
  .refine((m) => !m.pivot || (m.pivot.hosts.includes(m.pivot.target) && m.pivot.at < m.layers.length && m.pivot.files.some((f) => f.name === m.pivot!.clueFile)), 'pivot tutarsız');

const orderSchema = z.object({ chapter: z.number().int(), needs: z.array(z.object({ app: appId, version: z.number().int().positive() })).min(1) });

export type LayerType = z.infer<typeof layerType>;
export type AppId = z.infer<typeof appId>;
export type FactionId = z.infer<typeof factionId>;
export type Format = z.infer<typeof formatId>;
export type Mode = keyof z.infer<typeof balanceSchema>['modes'];
export type Case = z.infer<typeof caseSchema>;
/** `kasa` makinenin kendisi, ötekiler içine takılan parçalardır. */
export type PartId = 'kasa' | keyof Case['parts'];
export type Mission = z.infer<typeof missionSchema>;
export type Layer = Mission['layers'][number];
export type AppDef = z.infer<typeof appSchema>;
/** Takılı parçaların seviyesi; 1'den başlar, fiber 0 ise takılı değildir. */
export type Machine = Record<PartId, number>;
/** Kurulu uygulamaların sürümü; 0 kurulu değil demektir. */
export type Apps = Record<AppId, number>;

export const balance = balanceSchema.parse(balanceJson);
export const cases = z.array(caseSchema).min(1).parse(hardwareJson);
export const partIds: readonly PartId[] = ['kasa', 'anakart', 'islemci', 'bellek', 'ethernet', 'fiber'];
export const factionIds = factionId.options;
export const appDefs = z.array(appSchema).parse(appsJson);
export const proxies = z.array(proxySchema).parse(proxiesJson);
export const orders = z.array(orderSchema).parse(ordersJson);
const written = z.array(missionSchema).min(1).parse(jobs);
export const missions = written.filter((m) => m.kind === 'story');
export const factionMissions = written.filter((m) => m.kind === 'faction');

export function appDef(id: AppId): AppDef {
  const def = appDefs.find((a) => a.id === id);
  if (!def) throw new Error(`Uygulama verisi yok: ${id}`);
  return def;
}

export function chapterData(n: number) {
  const chapter = balance.chapters[String(n)];
  if (!chapter) throw new Error(`Bölüm verisi yok: ${n}`);
  return chapter;
}
export const chapterOf = (m: Mission) => chapterData(m.chapter);
