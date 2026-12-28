import { useEffect, useState } from 'react';
import type { Locale } from '../core/commands';
import { readItem, writeItem } from './storage';

export type Settings = { locale: Locale; sound: boolean; captions: boolean };

const KEY = 'kod-adi-ayar';

function load(): Settings {
  const fresh: Settings = { locale: 'tr', sound: true, captions: true };
  try {
    const saved = JSON.parse(readItem(KEY) ?? '{}') as Partial<Settings>;
    return {
      locale: saved.locale === 'en' ? 'en' : 'tr',
      sound: saved.sound ?? fresh.sound,
      captions: saved.captions ?? fresh.captions,
    };
  } catch {
    return fresh;
  }
}

/** Dil, ses ve altyazı oyunun kaydından ayrı durur; yeni oyun bunları silmez. */
export function useSettings() {
  const [settings, set] = useState(load);
  useEffect(() => writeItem(KEY, JSON.stringify(settings)), [settings]);
  return [settings, (change: Partial<Settings>) => set((s) => ({ ...s, ...change }))] as const;
}
