import type { Locale } from '../core/commands';
import type { Param } from '../core/game';
import en from './en.json';
import tr from './tr.json';

const dictionaries: Record<Locale, Record<string, string>> = { tr, en };

export function translate(locale: Locale, key: string, params: Record<string, Param> = {}): string {
  const text = dictionaries[locale][key] ?? key;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = params[name];
    if (value === undefined) return whole;
    return typeof value === 'object' ? translate(locale, value.key) : String(value);
  });
}
