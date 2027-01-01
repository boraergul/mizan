import { createContext, useContext } from 'react';
import type { Locale } from '../core/commands';
import type { Action, GameState, Param } from '../core/game';
import type { Settings } from './settings';

export type Game = {
  game: GameState;
  locale: Locale;
  settings: Settings;
  change: (settings: Partial<Settings>) => void;
  t: (key: string, params?: Record<string, Param>) => string;
  submit: (command: string) => void;
  act: (action: Action) => void;
  /** Kişinin Arşiv’deki kartını açar. */
  showPerson: (id: string) => void;
};

export const GameContext = createContext<Game | null>(null);

export function useGame(): Game {
  const value = useContext(GameContext);
  if (!value) throw new Error('GameContext eksik');
  return value;
}
