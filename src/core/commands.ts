import { mission, type ModuleId } from './content';
import type { Action, GameState } from './game';
import { isInside } from './session';

type Name = Exclude<Action['type'], 'tick' | 'reset' | 'closeReport' | 'addModule' | 'removeModule'> | 'help' | 'clear';

type Spec = { name: Name; tr: string; en: string; arg: 'none' | 'module' | 'modules' | 'file' };

export const commands: readonly Spec[] = [
  { name: 'help', tr: 'yardim', en: 'help', arg: 'none' },
  { name: 'scan', tr: 'tara', en: 'scan', arg: 'none' },
  { name: 'setTool', tr: 'kur', en: 'build', arg: 'modules' },
  { name: 'connect', tr: 'baglan', en: 'connect', arg: 'none' },
  { name: 'run', tr: 'calistir', en: 'run', arg: 'module' },
  { name: 'list', tr: 'dosyalar', en: 'files', arg: 'none' },
  { name: 'read', tr: 'oku', en: 'read', arg: 'file' },
  { name: 'download', tr: 'indir', en: 'download', arg: 'file' },
  { name: 'disconnect', tr: 'cik', en: 'exit', arg: 'none' },
  { name: 'togglePause', tr: 'duraklat', en: 'pause', arg: 'none' },
  { name: 'clear', tr: 'temizle', en: 'clear', arg: 'none' },
];

const moduleWords: Record<ModuleId, { tr: string; en: string }> = {
  kirici: { tr: 'kirici', en: 'cracker' },
  tunel: { tr: 'tunel', en: 'tunnel' },
  temizleyici: { tr: 'temizleyici', en: 'cleaner' },
  susturucu: { tr: 'susturucu', en: 'silencer' },
};

export type Locale = 'tr' | 'en';
export type Parsed =
  | { kind: 'action'; action: Action }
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

function findModule(word: string): ModuleId | null {
  const hit = Object.entries(moduleWords).find(([, w]) => w.tr === word || w.en === word);
  return hit ? (hit[0] as ModuleId) : null;
}

export const commandWord = (name: Name, locale: Locale): string =>
  commands.find((c) => c.name === name)?.[locale] ?? name;
export const moduleWord = (id: ModuleId, locale: Locale): string => moduleWords[id][locale];

function badWord(word: string, options: string[], unknown: string, suggest: string): Parsed {
  const near = closest(word, options);
  return near
    ? { kind: 'error', key: suggest, params: { word, near } }
    : { kind: 'error', key: unknown, params: { word } };
}

/** Her iki dilin komutları her zaman çalışır; öneriler seçili dilde verilir. */
export function parse(input: string, locale: Locale): Parsed | null {
  const [head, ...args] = normalize(input).split(/[\s,+]+/).filter(Boolean);
  if (!head) return null;
  const spec = commands.find((c) => c.tr === head || c.en === head);
  if (!spec) return badWord(head, commands.map((c) => c[locale]), 'error.unknownCommand', 'error.didYouMean');

  if (spec.name === 'help' || spec.name === 'clear') return { kind: spec.name };
  if (spec.arg === 'none') return { kind: 'action', action: { type: spec.name } as Action };
  const first = args[0];
  if (!first) return { kind: 'error', key: `error.needs.${spec.arg}`, params: { command: spec[locale] } };

  if (spec.arg === 'file') {
    return { kind: 'action', action: { type: spec.name as 'read' | 'download', file: first } };
  }
  const modules: ModuleId[] = [];
  for (const word of spec.arg === 'module' ? [first] : args) {
    const id = findModule(word);
    if (!id) {
      const words = Object.values(moduleWords).map((w) => w[locale]);
      return badWord(word, words, 'error.unknownModule', 'error.didYouMean');
    }
    modules.push(id);
  }
  const [only] = modules;
  return spec.name === 'run' && only
    ? { kind: 'action', action: { type: 'run', module: only } }
    : { kind: 'action', action: { type: 'setTool', modules } };
}

/** Sekme tuşu: tek aday varsa tamamlar, birden çok aday varsa listeler. */
export function complete(input: string, locale: Locale, state: GameState): { text: string; options: string[] } {
  const words = normalize(input).split(/\s+/);
  const last = /\s$/.test(input) ? '' : (words.pop() ?? '');
  const before = words.filter(Boolean);
  const spec = commands.find((c) => c.tr === before[0] || c.en === before[0]);

  let pool: string[] = [];
  if (before.length === 0) pool = commands.map((c) => c[locale]);
  else if (spec?.arg === 'file' && state.session && isInside(state.session)) pool = mission.files.map((f) => f.name);
  else if (spec?.arg === 'module') pool = state.tool.map((id) => moduleWord(id, locale));
  else if (spec?.arg === 'modules') pool = mission.ownedModules.map((m) => moduleWord(m.id, locale));

  const options = pool.filter((w) => w.startsWith(last) && !before.includes(w));
  const only = options.length === 1 ? options[0] : undefined;
  return only ? { text: [...before, only].join(' ') + ' ', options: [] } : { text: input, options };
}
