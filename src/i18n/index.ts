import type { Locale } from '../core/commands';
import type { Param } from '../core/game';
import { texts } from '../story';
import en from './en.json' with { type: 'json' };
import tr from './tr.json' with { type: 'json' };

const dictionaries: Record<Locale, Record<string, string>> = {
  tr: { ...tr, ...texts.tr },
  en: { ...en, ...texts.en },
};

export const formatNumber = (locale: Locale, n: number): string =>
  n.toLocaleString(locale, { maximumFractionDigits: 1 });

export function translate(locale: Locale, key: string, params: Record<string, Param> = {}): string {
  const text = dictionaries[locale][key] ?? key;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = params[name];
    if (value === undefined) return whole;
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return formatNumber(locale, value);
    return 'gb' in value ? `${formatNumber(locale, value.gb / 1000)} GB` : translate(locale, value.key);
  });
}

export const hasText = (key: string): boolean => key in dictionaries.tr;
