import { appDefs, formats, partIds, proxies, type AppId, type Format, type PartId } from './content';
import { currentMission, type Action, type GameState, hopsOf } from './game';
import { slots } from './proxies';
import { atPivot, isInside } from './session';

export type View = 'shell' | 'mail' | 'map' | 'machine' | 'apps' | 'market' | 'city' | 'archive';
type Simple = 'hint' | 'scan' | 'connect' | 'processes' | 'machine' | 'list' | 'disconnect' | 'togglePause';
type Name = Simple | 'run' | 'kill' | 'renew' | 'format' | 'jump' | 'upgrade' | 'develop' | 'read' | 'download' | 'help' | 'mail' | 'map' | 'route' | 'clear';
type Spec = { name: Name; tr: string; en: string; also: string[]; arg: 'none' | 'app' | 'part' | 'file' | 'proxy' | 'format' | 'host' };

export const commands: readonly Spec[] = [
  { name: 'help', tr: 'yardim', en: 'help', also: ['man'], arg: 'none' },
  { name: 'mail', tr: 'posta', en: 'mail', also: [], arg: 'none' },
  { name: 'map', tr: 'harita', en: 'map', also: ['traceroute'], arg: 'none' },
  { name: 'route', tr: 'zincir', en: 'chain', also: ['proxy'], arg: 'proxy' },
  { name: 'scan', tr: 'tara', en: 'scan', also: ['nmap'], arg: 'none' },
  { name: 'connect', tr: 'baglan', en: 'connect', also: ['ssh'], arg: 'none' },
  { name: 'run', tr: 'calistir', en: 'run', also: ['start'], arg: 'app' },
  { name: 'kill', tr: 'kapat', en: 'kill', also: ['pkill'], arg: 'app' },
  { name: 'format', tr: 'bicim', en: 'encode', also: ['format'], arg: 'format' },
  { name: 'renew', tr: 'imza', en: 'sign', also: ['yenile', 'renew'], arg: 'app' },
  { name: 'jump', tr: 'atla', en: 'jump', also: ['pivot'], arg: 'host' },
  { name: 'processes', tr: 'ps', en: 'ps', also: ['top', 'htop', 'free'], arg: 'none' },
  { name: 'list', tr: 'ls', en: 'ls', also: ['dir', 'dosyalar', 'files'], arg: 'none' },
  { name: 'read', tr: 'cat', en: 'cat', also: ['oku', 'read', 'less'], arg: 'file' },
  { name: 'download', tr: 'indir', en: 'get', also: ['download', 'scp'], arg: 'file' },
  { name: 'disconnect', tr: 'cikis', en: 'exit', also: ['cik', 'logout'], arg: 'none' },
  { name: 'machine', tr: 'donanim', en: 'hardware', also: ['neofetch', 'lshw'], arg: 'none' },
  { name: 'upgrade', tr: 'yukselt', en: 'upgrade', also: [], arg: 'part' },
  { name: 'develop', tr: 'gelistir', en: 'develop', also: ['make'], arg: 'app' },
  { name: 'hint', tr: 'tuyo', en: 'hint', also: ['ipucu'], arg: 'none' },
  { name: 'togglePause', tr: 'duraklat', en: 'pause', also: [], arg: 'none' },
  { name: 'clear', tr: 'temizle', en: 'clear', also: ['cls'], arg: 'none' },
];

type Words = { tr: string; en: string };
const appWords: Record<AppId, Words> = {
  tunel: { tr: 'tunel', en: 'tunnel' },
  kirici: { tr: 'kirici', en: 'cracker' },
  temizleyici: { tr: 'temizleyici', en: 'cleaner' },
  susturucu: { tr: 'susturucu', en: 'silencer' },
  kilif: { tr: 'kilif', en: 'cloak' },
  gozcu: { tr: 'gozcu', en: 'watcher' },
  dedektor: { tr: 'dedektor', en: 'detector' },
  cozucu: { tr: 'cozucu', en: 'decoder' },
  taklitci: { tr: 'taklitci', en: 'mimic' },
  cevirici: { tr: 'cevirici', en: 'encoder' },
  geciktirici: { tr: 'geciktirici', en: 'delayer' },
  oyalayici: { tr: 'oyalayici', en: 'staller' },
  dagitici: { tr: 'dagitici', en: 'spreader' },
  cifthat: { tr: 'cifthat', en: 'twinline' },
  esleyici: { tr: 'esleyici', en: 'syncer' },
  sessizkirici: { tr: 'sessizkirici', en: 'quietcracker' },
  ikili: { tr: 'ikili', en: 'double' },
  fisilti: { tr: 'fisilti', en: 'whisper' },
  zincir: { tr: 'zincir', en: 'chain' },
  radyo: { tr: 'radyo', en: 'radio' },
};
const partWords: Record<PartId, Words> = {
  kasa: { tr: 'kasa', en: 'case' },
  anakart: { tr: 'anakart', en: 'board' },
  islemci: { tr: 'islemci', en: 'cpu' },
  bellek: { tr: 'bellek', en: 'ram' },
  ethernet: { tr: 'ethernet', en: 'network' },
  fiber: { tr: 'fiber', en: 'fiber' },
};

const formatWords: Record<Format, Words> = {
  duz: { tr: 'duz', en: 'plain' },
  base64: { tr: 'base64', en: 'base64' },
  hex: { tr: 'hex', en: 'hex' },
  parcali: { tr: 'parcali', en: 'chunked' },
};

export type Locale = 'tr' | 'en';
export type Parsed =
  | { kind: 'action'; action: Action }
  | { kind: 'view'; view: View }
  | { kind: 'help' }
  | { kind: 'clear' }
  | { kind: 'error'; key: string; params?: Record<string, string> };

/** Türkçe harfli ve harfsiz yazım aynı sayılır: "bağlan" = "baglan". */
export function normalize(text: string): string {
  return text
    .replace(/[İIı]/g, 'i')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const swap = (row[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1);
      next.push(Math.min(swap, (row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1));
    }
    row = next;
  }
  return row[b.length] ?? 0;
}

function closest(word: string, options: string[]): string | null {
  const ranked = options.map((o) => ({ o, d: distance(word, o) })).sort((x, y) => x.d - y.d);
  const best = ranked[0];
  return best && best.d <= Math.max(1, Math.floor(best.o.length / 3)) ? best.o : null;
}

const findWord = <Id extends string>(words: Record<Id, Words>, word: string): Id | null =>
  (Object.keys(words) as Id[]).find((id) => words[id].tr === word || words[id].en === word) ?? null;

const findCommand = (word: string) => commands.find((c) => c.tr === word || c.en === word || c.also.includes(word));

export const commandWord = (name: Name, locale: Locale): string =>
  commands.find((c) => c.name === name)?.[locale] ?? name;
export const appWord = (id: AppId, locale: Locale): string => appWords[id][locale];
export const formatWord = (id: Format, locale: Locale): string => formatWords[id][locale];
export const partWord = (id: PartId, locale: Locale): string => partWords[id][locale];

function badWord(word: string, options: string[], unknown: string): Parsed {
  const near = closest(word, options);
  return near
    ? { kind: 'error', key: 'error.didYouMean', params: { word, near } }
    : { kind: 'error', key: unknown, params: { word } };
}

/** Her iki dilin komutları her zaman çalışır; öneriler seçili dilde verilir. */
export function parse(input: string, locale: Locale): Parsed | null {
  const [head, first] = normalize(input).split(/[\s,+]+/).filter(Boolean);
  if (!head) return null;
  const spec = findCommand(head);
  if (!spec) {
    // Gerçek bir kabukta olduğu gibi uygulamanın adını yazmak onu çalıştırır.
    const app = findWord(appWords, head);
    if (app) return { kind: 'action', action: { type: 'run', app } };
    const apps = appDefs.map((a) => appWord(a.id, locale));
    return badWord(head, [...commands.map((c) => c[locale]), ...apps], 'error.unknownCommand');
  }

  if (spec.name === 'mail' || spec.name === 'map') return { kind: 'view', view: spec.name };
  if (spec.name === 'help' || spec.name === 'clear') return { kind: spec.name };
  if (spec.arg === 'none') return { kind: 'action', action: { type: spec.name as Simple } };
  if (!first) return { kind: 'error', key: `error.needs.${spec.arg}`, params: { command: spec[locale] } };

  if (spec.arg === 'file') {
    return { kind: 'action', action: { type: spec.name as 'read' | 'download', file: first } };
  }
  if (spec.arg === 'proxy') {
    const ids = [...proxies, ...slots].map((p) => p.id);
    if (ids.includes(first)) return { kind: 'action', action: { type: 'toggleHop', proxy: first } };
    return badWord(first, ids, 'error.unknownProxy');
  }
  if (spec.arg === 'part') {
    const part = findWord(partWords, first);
    if (part) return { kind: 'action', action: { type: 'upgrade', part } };
    return badWord(first, partIds.map((p) => partWord(p, locale)), 'error.unknownPart');
  }
  if (spec.arg === 'host') return { kind: 'action', action: { type: 'jump', host: first } };
  if (spec.arg === 'format') {
    const format = findWord(formatWords, first);
    if (format) return { kind: 'action', action: { type: 'format', format } };
    return badWord(first, formats.map((f) => formatWord(f, locale)), 'error.unknownFormat');
  }
  const app = findWord(appWords, first);
  if (app) return { kind: 'action', action: { type: spec.name as 'run' | 'kill' | 'develop' | 'renew', app } };
  return badWord(first, appDefs.map((a) => appWord(a.id, locale)), 'error.unknownApp');
}

/** Sekme tuşu: tek aday varsa tamamlar, birden çok aday varsa listeler. */
export function complete(input: string, locale: Locale, state: GameState): { text: string; options: string[] } {
  const words = normalize(input).split(/\s+/);
  const last = /\s$/.test(input) ? '' : (words.pop() ?? '');
  const before = words.filter(Boolean);
  const spec = before[0] ? findCommand(before[0]) : undefined;
  const installed = appDefs.filter((a) => state.apps[a.id] > 0).map((a) => a.id);

  let pool: string[] = [];
  if (before.length === 0) pool = [...commands.map((c) => c[locale]), ...installed.map((id) => appWord(id, locale))];
  else if (before.length > 1) pool = [];
  else if (spec?.arg === 'proxy') pool = hopsOf(state).filter((p) => !p.burned).map((p) => p.id);
  else if (spec?.arg === 'part') pool = partIds.map((p) => partWord(p, locale));
  else if (spec?.arg === 'format') pool = formats.map((f) => formatWord(f, locale));
  else if (spec?.arg === 'host') pool = state.session && atPivot(state.session) ? (currentMission(state)?.pivot?.hosts ?? []) : [];
  else if (spec?.arg === 'file' && state.session && (isInside(state.session) || atPivot(state.session))) {
    const mission = currentMission(state);
    pool = ((atPivot(state.session) ? mission?.pivot?.files : mission?.files) ?? []).map((f) => f.name);
  } else if (spec?.name === 'renew') pool = state.lastApps.map((id) => appWord(id, locale));
  else if (spec?.name === 'kill') pool = state.running.map((id) => appWord(id, locale));
  else if (spec?.name === 'run') pool = installed.map((id) => appWord(id, locale));
  else if (spec?.name === 'develop') pool = appDefs.map((a) => appWord(a.id, locale));

  const options = pool.filter((w) => w.startsWith(last));
  const only = options.length === 1 ? options[0] : undefined;
  return only ? { text: [...before, only].join(' ') + ' ', options: [] } : { text: input, options };
}
