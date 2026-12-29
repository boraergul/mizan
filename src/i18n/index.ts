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

const formatSize = (locale: Locale, mb: number): string =>
  mb >= 1_000_000 ? `${formatNumber(locale, mb / 1_000_000)} TB` : mb >= 1000 || mb === 0 ? `${formatNumber(locale, mb / 1000)} GB` : `${formatNumber(locale, mb)} MB`;
const formatSpeed = (locale: Locale, mbps: number): string => {
  const second = locale === 'tr' ? 'sn' : 's';
  return mbps >= 1000 ? `${formatNumber(locale, mbps / 1000)} Gb/${second}` : `${formatNumber(locale, mbps)} Mb/${second}`;
};

export function translate(locale: Locale, key: string, params: Record<string, Param> = {}): string {
  const text = dictionaries[locale][key] ?? key;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = params[name];
    if (value === undefined) return whole;
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return formatNumber(locale, value);
    if ('gb' in value) return formatSize(locale, value.gb);
    if ('mbps' in value) return formatSpeed(locale, value.mbps);
    return translate(locale, value.key);
  });
}

export const hasText = (key: string): boolean => key in dictionaries.tr;
