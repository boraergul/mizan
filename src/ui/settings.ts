import { useEffect, useState } from 'react';
import type { Locale } from '../core/commands';
import { readItem, writeItem } from './storage';

/** Ses kanalları 0-1 arasıdır; hepsi `master` ile çarpılır. `volume` radyonun kendi düzeyidir. */
export const channels = ['master', 'volume', 'music', 'speech', 'ambience', 'effects'] as const;
export type Channel = (typeof channels)[number];
export type Settings = { locale: Locale; sound: boolean; captions: boolean; radio: boolean; station: string; revision: number } & Record<Channel, number>;

const KEY = 'kod-adi-ayar';
export const levels: Record<Channel, number> = { master: 1, volume: 0.6, music: 1, speech: 1, ambience: 0, effects: 1 };
/** Düğmeyle açılan yağmurun düzeyi. */
export const RAIN = 0.6;
/** 2: yağmur kapalı başlar. Eski ayarda %100’de duran yağmur bir kez kapatılır. */
const REVISION = 2;

export function readSettings(text: string | null): Settings {
  const fresh: Settings = { locale: 'tr', sound: true, captions: true, radio: true, station: 'korfez', revision: REVISION, ...levels };
  try {
    const saved = JSON.parse(text ?? '{}') as Partial<Settings>;
    const settings: Settings = {
      ...fresh,
      locale: saved.locale === 'en' ? 'en' : 'tr',
      sound: saved.sound ?? fresh.sound,
      captions: saved.captions ?? fresh.captions,
      radio: saved.radio ?? fresh.radio,
      station: saved.station ?? fresh.station,
    };
    for (const c of channels) if (typeof saved[c] === 'number') settings[c] = Math.min(1, Math.max(0, saved[c]));
    if ((saved.revision ?? 1) < 2 && settings.ambience === 1) settings.ambience = 0;
    return settings;
  } catch {
    return fresh;
  }
}

/** Dil, ses, radyo ve altyazı oyunun kaydından ayrı durur; yeni oyun bunları silmez. */
export function useSettings() {
  const [settings, set] = useState(() => readSettings(readItem(KEY)));
  useEffect(() => writeItem(KEY, JSON.stringify(settings)), [settings]);
  return [settings, (change: Partial<Settings>) => set((s) => ({ ...s, ...change }))] as const;
}
