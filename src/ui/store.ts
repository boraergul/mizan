import { normalize, parse, type Locale, type View } from '../core/commands';
import { currentMission, levelOf, machineEvents, newGame, reduce, type Action, type GameEvent, type GameState } from '../core/game';
import { restore } from '../core/save';
import { isInside } from '../core/session';
import { readSave } from './storage';

export type Line = { id: number } & (
  | { kind: 'input'; prompt: string; text: string }
  | { kind: 'help' }
  | { kind: 'event'; event: GameEvent }
);
export type Store = { game: GameState; view: View; lines: Line[]; nextId: number };
export type StoreAction =
  | { type: 'submit'; text: string; locale: Locale }
  | { type: 'options'; options: string[] }
  | { type: 'view'; view: View }
  | { type: 'game'; action: Action };

const MAX_LINES = 200;
type NewLine = Line extends infer L ? (L extends Line ? Omit<L, 'id'> : never) : never;

function append(store: Store, lines: NewLine[]): Store {
  if (lines.length === 0) return store;
  const added = lines.map((line, i) => ({ ...line, id: store.nextId + i }) as Line);
  return { ...store, lines: [...store.lines, ...added].slice(-MAX_LINES), nextId: store.nextId + lines.length };
}

const event = (e: GameEvent): NewLine => ({ kind: 'event', event: e });

/** Kabuk istemi: nerede olduğunu ve yetkini söyler. */
export function promptOf(game: GameState): string {
  const host = currentMission(game)?.host.split('.')[0];
  if (!game.session || !host) return `${normalize(game.name).replace(/[^a-z0-9_-]+/g, '-') || 'sen'}@oda:~$`;
  return isInside(game.session) ? `root@${host}:/#` : `?@${host}:/$`;
}

export function initialStore(saved: GameState | null = restore(readSave())): Store {
  const game = saved ?? newGame();
  return append({ game, view: 'shell', lines: [], nextId: 1 }, [
    event({ key: 'shell.boot', tone: 'good' }),
    ...machineEvents(game).map(event),
    ...(saved ? [event({ key: 'shell.restored', tone: 'info', params: { level: levelOf(saved) } })] : []),
    ...(saved ? [] : [event({ key: 'shell.note', tone: 'info' })]),
    event({ key: 'shell.bootMail', tone: 'info' }),
  ]);
}

function play(store: Store, action: Action): Store {
  const { state, events } = reduce(store.game, action);
  const accepted = action.type === 'accept' && state.missionId !== null;
  return append({ ...store, game: state, view: accepted ? 'shell' : store.view }, events.map(event));
}

/** Düğmeler de komut yazar; fareyle oynayan oyuncu komutları görerek öğrenir. */
export function storeReducer(store: Store, action: StoreAction): Store {
  switch (action.type) {
    case 'view':
      return { ...store, view: action.view };
    case 'game':
      return action.action.type === 'reset' ? initialStore(null) : play(store, action.action);
    case 'options':
      return append(store, [
        event({ key: 'shell.options', tone: 'info', params: { options: action.options.join('  ') } }),
      ]);
  }
  const parsed = parse(action.text, action.locale);
  if (!parsed) return store;
  if (parsed.kind === 'clear') return { ...store, lines: [] };
  const echoed = append({ ...store, view: 'shell' }, [
    { kind: 'input', prompt: promptOf(store.game), text: action.text },
  ]);
  switch (parsed.kind) {
    case 'view':
      return { ...echoed, view: parsed.view };
    case 'help':
      return append(echoed, [{ kind: 'help' }]);
    case 'error':
      return append(echoed, [event({ key: parsed.key, tone: 'bad', params: parsed.params })]);
    case 'action':
      return play(echoed, parsed.action);
  }
}
