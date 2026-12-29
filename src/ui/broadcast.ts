import { useSyncExternalStore } from 'react';
import type { Locale } from '../core/commands';
import { stations, type Ident, type Station, type Track } from '../story/radio';
import { media } from './media';

/** Yayın: istasyonun parçaları sırayla döner, iki parçada bir sunucu araya girer. */
export type Playing = { station: Station; track: Track; ident: Ident | null };

const position = new Map<string, number>();
let current: Playing | null = null;
let audio: HTMLAudioElement | null = null;
let locale: Locale = 'tr';
let retry: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

export const stationOf = (id: string): Station => stations.find((s) => s.id === id) ?? stations[0]!;

function load(next: Playing): void {
  clearTimeout(retry);
  current = next;
  if (!audio) {
    audio = new Audio();
    audio.volume = 0;
    audio.addEventListener('ended', () => skip());
    // Dosya açılamazsa yayın durmaz; biraz bekleyip sıradakine geçer.
    audio.addEventListener('error', () => (retry = setTimeout(skip, 4000)));
  }
  const playing = !audio.paused || audio.ended;
  audio.src = next.ident ? media(`voice/${locale}/${next.ident.id}.mp3`) : media(`sound/radio/${next.track.id}.mp3`);
  if (playing) audio.play().catch(() => {});
  for (const f of listeners) f();
}

/** Sıradaki kayda geçer. `chosen` oyuncunun düğmesidir; o zaman anons beklenmez. */
export function skip(chosen = false): void {
  if (!current) return;
  const { station, ident } = current;
  const at = (position.get(station.id) ?? 0) + (ident ? 0 : 1);
  position.set(station.id, at);
  const track = station.tracks[at % station.tracks.length]!;
  const talks = !ident && !chosen && at % 2 === 1;
  load({ station, track, ident: talks ? station.idents[((at - 1) / 2) % station.idents.length]! : null });
}

/** Oyuncunun listeden seçtiği parça; istasyon o parçadan sürer. */
export function pick(station: Station, index: number): void {
  position.set(station.id, index);
  load({ station, track: station.tracks[index]!, ident: null });
}

function tune(id: string): void {
  if (current?.station.id === id) return;
  const station = stationOf(id);
  if (current?.station === station) return;
  load({ station, track: station.tracks[(position.get(station.id) ?? 0) % station.tracks.length]!, ident: null });
}

/** Ses karışımı bunu sık sık çağırır; ses yüksekliği yumuşakça değişir. */
export function driveRadio(goal: number, station: string, speech: Locale): void {
  locale = speech;
  if (goal > 0) tune(station);
  if (!audio) return;
  const step = Math.max(-0.05, Math.min(0.05, goal - audio.volume));
  audio.volume = Math.min(1, Math.max(0, audio.volume + step));
  if (goal > 0 && audio.paused && !audio.error) audio.play().catch(() => {});
  if (goal === 0 && audio.volume < 0.005 && !audio.paused) audio.pause();
}

export function stopRadio(): void {
  audio?.pause();
}

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
export const usePlaying = (): Playing | null => useSyncExternalStore(subscribe, () => current);
