import { useEffect, useState } from 'react';
import type { Locale } from '../core/commands';
import { readItem, writeItem } from './storage';

export type Settings = { locale: Locale; sound: boolean; captions: boolean; radio: boolean; station: string; volume: number };

const KEY = 'kod-adi-ayar';

function load(): Settings {
  const fresh: Settings = { locale: 'tr', sound: true, captions: true, radio: true, station: 'korfez', volume: 0.6 };
  try {
    const saved = JSON.parse(readItem(KEY) ?? '{}') as Partial<Settings>;
    return {
      locale: saved.locale === 'en' ? 'en' : 'tr',
      sound: saved.sound ?? fresh.sound,
      captions: saved.captions ?? fresh.captions,
      radio: saved.radio ?? fresh.radio,
      station: saved.station ?? fresh.station,
      volume: typeof saved.volume === 'number' ? Math.min(1, Math.max(0, saved.volume)) : fresh.volume,
    };
  } catch {
    return fresh;
  }
}

/** Dil, ses, radyo ve altyazı oyunun kaydından ayrı durur; yeni oyun bunları silmez. */
export function useSettings() {
  const [settings, set] = useState(load);
  useEffect(() => writeItem(KEY, JSON.stringify(settings)), [settings]);
  return [settings, (change: Partial<Settings>) => set((s) => ({ ...s, ...change }))] as const;
}
