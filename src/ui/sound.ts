import { useEffect, useRef } from 'react';
import type { GameState } from '../core/game';
import { traceOf } from '../core/session';
import { driveRadio, stopRadio } from './broadcast';
import type { Settings } from './settings';
import { media } from './media';

/** Döngüler dosyadan, kısa sesler tarayıcının kendi ses üretecinden gelir. */
const loops = ['yagmur', 'gerilim', 'tema'] as const;
type Loop = (typeof loops)[number];
const players = new Map<Loop, HTMLAudioElement>();
let context: AudioContext | null = null;
let effects = 0;

function player(name: Loop): HTMLAudioElement {
  let audio = players.get(name);
  if (!audio) {
    audio = new Audio(media(`sound/${name}.mp3`));
    audio.loop = true;
    audio.volume = 0;
    players.set(name, audio);
  }
  return audio;
}

export type Tone = 'key' | 'good' | 'bad' | 'pass' | 'alarm' | 'win' | 'caught' | 'chapter';
const notes: Record<Tone, readonly [frequency: number, start: number, length: number][]> = {
  key: [[1500, 0, 0.018]],
  good: [[660, 0, 0.09]],
  bad: [[165, 0, 0.16]],
  pass: [[440, 0, 0.09], [660, 0.08, 0.14]],
  alarm: [[880, 0, 0.14], [622, 0.18, 0.14], [880, 0.36, 0.14], [622, 0.54, 0.2]],
  win: [[392, 0, 0.14], [523, 0.13, 0.14], [659, 0.26, 0.4]],
  // Deniz'in ezgisinin ilk dört notası.
  chapter: [[330, 0, 0.9], [440, 0.42, 0.9], [523, 0.84, 0.9], [494, 1.26, 1.6]],
  caught: [[294, 0, 0.25], [220, 0.22, 0.3], [147, 0.48, 0.7]],
};

export function play(tone: Tone): void {
  if (effects === 0) return;
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
    const start = context.currentTime;
    for (const [frequency, at, length] of notes[tone]) {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = tone === 'key' ? 'square' : tone === 'bad' || tone === 'caught' ? 'sawtooth' : 'triangle';
      osc.frequency.value = frequency;
      const loud = (tone === 'key' ? 0.012 : 0.07) * effects;
      gain.gain.setValueAtTime(0, start + at);
      gain.gain.linearRampToValueAtTime(loud, start + at + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + at + length);
      osc.connect(gain).connect(context.destination);
      osc.start(start + at);
      osc.stop(start + at + length + 0.02);
    }
  } catch {
    // Ses aygıtı yoksa oyun sessiz sürer.
  }
}

/**
 * Radyo uygulaması yayını hoparlörden çalar; bellek için kapatılınca yayın cep radyosundan kısık sürer.
 * Bağlantıda iz arttıkça radyo geri çekilir, gerilim yükselir.
 */
function mix(phase: string, game: GameState, settings: Settings): Record<Loop | 'radyo', number> {
  const { session } = game;
  const { master, volume, ambience } = settings;
  const score = master * settings.music;
  const share = session ? Math.min(1, traceOf(session) / session.traceLimit) : 0;
  const inGame = phase === 'game' && !game.scene;
  const music = settings.radio && volume > 0;
  const ended = phase === 'game' && game.scene === 'son' && !game.report;
  return {
    yagmur: (phase === 'video' ? 0 : inGame ? 0.22 : 0.35) * master * ambience,
    radyo: inGame && music ? master * volume * (game.running.includes('radyo') ? 0.8 : 0.45) * (1 - share * 0.6) : 0,
    gerilim: inGame && session && !game.paused ? score * (music ? Math.max(0, share - 0.4) * 0.8 : 0.12 + share * 0.45) : 0,
    tema: phase === 'title' || phase === 'login' || ended ? score * 0.4 : 0,
  };
}

export function useSound(phase: 'title' | 'login' | 'video' | 'game', game: GameState, settings: Settings): void {
  effects = settings.sound ? settings.master * settings.effects : 0;
  const latest = useRef({ phase, game, settings });
  latest.current = { phase, game, settings };

  // Tarayıcı sesi ancak oyuncu bir şeye bastıktan sonra açar.
  useEffect(() => {
    let touched = false;
    const touch = () => (touched = true);
    addEventListener('pointerdown', touch, { once: true });
    addEventListener('keydown', touch, { once: true });
    const timer = setInterval(() => {
      if (!touched) return;
      const { phase, game, settings } = latest.current;
      const on = settings.sound && !document.hidden;
      const target = mix(phase, game, settings);
      driveRadio(on ? target.radyo : 0, settings.station, settings.locale);
      for (const name of loops) {
        const goal = on ? target[name] : 0;
        if (goal === 0 && !players.has(name)) continue;
        const audio = player(name);
        audio.volume = Math.min(1, Math.max(0, audio.volume + Math.max(-0.04, Math.min(0.04, goal - audio.volume))));
        if (goal > 0 && audio.paused) audio.play().catch(() => {});
        if (goal === 0 && audio.volume < 0.005 && !audio.paused) audio.pause();
      }
    }, 100);
    return () => {
      clearInterval(timer);
      removeEventListener('pointerdown', touch);
      removeEventListener('keydown', touch);
      for (const audio of players.values()) audio.pause();
      stopRadio();
    };
  }, []);

  const { report, session } = game;
  const before = useRef({ passed: 0, alarm: false, report: false });
  useEffect(() => {
    const alarm = Boolean(session && (session.soar !== null || (session.tracked !== null && game.running.includes('gozcu'))));
    const now = { passed: session?.passed ?? 0, alarm, report: report !== null };
    const old = before.current;
    before.current = now;
    if (now.report && !old.report) play(report!.kind === 'success' ? 'win' : 'caught');
    else if (now.alarm && !old.alarm) play('alarm');
    else if (now.passed > old.passed) play('pass');
  }, [report, session?.passed, session?.soar === null, session?.tracked === null]);
}
