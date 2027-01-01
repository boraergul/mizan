import type { FactionId, Format, Mission } from '../core/content';
import { mixed, shuffleLayers } from '../core/order';

/** Bütün hikâye metinleri iki dilde yan yana yazılır: [Türkçe, İngilizce]. */
export type L = readonly [tr: string, en: string];
type FileSpec = readonly [name: string, sizeMb: number, text: L];

export type Spec = {
  id: string;
  chapter: number;
  faction?: FactionId;
  host: string;
  address: string;
  at: readonly [x: number, y: number];
  limit?: number;
  /** Katman güçleri: güvenlik duvarı, kimlik, kayıt, şifreleme, cihaz denetimi. İçtekilerin sırası 2. bölümden sonra görevden göreve karışır. */
  layers: readonly number[];
  /** Küme: katmanların kapı sayısı ve hepsinin geçilmesi gereken süre. */
  gates?: readonly number[];
  window?: number;
  /** Yedek düğümün süresi ve hat kesicinin iz eşiği. */
  failover?: number;
  cut?: number;
  edr?: number;
  alarm?: number;
  waf?: Format;
  siem?: number;
  soar?: number;
  bekci?: boolean;
  trap?: string;
  pivot?: { at: number; hosts: readonly string[]; target: string; clue: string; files: readonly FileSpec[] };
  from: L;
  subject: L;
  body: L;
  done: L;
  wrong: L;
  files: readonly FileSpec[];
  goal: string;
  clue: string;
  choice?: { q: L; options: readonly [Option, Option] };
  video?: string;
};
type Option = { id: string; faction?: FactionId; text: L; after: L };

const kinds = ['duvar', 'kimlik', 'kayit', 'sifre', 'cihaz'] as const;
const ports = [443, 22, 514, 990, 802];

/** Metin anahtarları görev kimliğinden türer; sözlüklere `index.ts` ekler. */
export const texts: Record<'tr' | 'en', Record<string, string>> = { tr: {}, en: {} };

function say(key: string, [tr, en]: L): string {
  texts.tr[key] = tr;
  texts.en[key] = en;
  return key;
}

export function job(s: Spec): Mission {
  const layers = s.layers.map((level, i) => ({ type: kinds[i]!, level, port: ports[i]!, gates: s.gates?.[i] ?? 1 }));
  const list = (files: readonly FileSpec[]) =>
    files.map(([name, sizeMb, text]) => ({ name, sizeMb, text: say(`file.${s.id}.${name}`, text) }));
  say(`mail.${s.id}.from`, s.from);
  say(`mail.${s.id}.subject`, s.subject);
  say(`mail.${s.id}.body`, s.body);
  say(`event.success.${s.id}`, s.done);
  say(`event.wrongFile.${s.id}`, s.wrong);
  if (s.choice) {
    say(`choice.${s.id}`, s.choice.q);
    for (const o of s.choice.options) {
      say(`choice.${s.id}.${o.id}`, o.text);
      say(`choice.${s.id}.${o.id}.after`, o.after);
    }
  }
  // Küçük belgeler üstte kalır; indirilecek dosyalar ve tuzak her görevde başka sırada durur.
  const all = list(s.files);
  const papers = all.filter((f) => f.sizeMb < 1);
  const big = all.filter((f) => f.sizeMb >= 1);
  if (s.trap) big.push({ name: s.trap, text: 'event.trap', sizeMb: 2 });
  const files = [...papers, ...mixed(big, `${s.id}/dosya`)];
  return {
    id: s.id,
    kind: s.faction ? 'faction' : 'story',
    faction: s.faction ?? null,
    textId: s.id,
    params: {},
    trapFile: s.trap ?? null,
    clueFile: s.clue,
    chapter: s.chapter,
    host: `${s.host}.example`,
    address: s.address,
    map: { x: s.at[0], y: s.at[1] },
    edrSeconds: s.edr ?? null,
    alarmAt: s.alarm ?? null,
    waf: s.waf ?? null,
    siemSeconds: s.siem ?? null,
    soarAt: s.soar ?? null,
    bekci: s.bekci ?? false,
    windowSeconds: s.window ?? null,
    failoverSeconds: s.failover ?? null,
    cutAt: s.cut ?? null,
    pivot: s.pivot
      ? { at: s.pivot.at, hosts: [...s.pivot.hosts], target: s.pivot.target, clueFile: s.pivot.clue, files: list(s.pivot.files) }
      : null,
    traceLimit: s.limit ?? 100,
    layers: s.chapter === 1 ? layers : shuffleLayers(layers, s.id),
    files,
    objectiveFile: s.goal,
    choice: s.choice ? s.choice.options.map((o) => ({ id: o.id, faction: o.faction ?? null })) : null,
    video: s.video ?? null,
  };
}
