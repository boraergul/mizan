import { parse, type Locale } from '../core/commands';
import { newGame, reduce, type Action, type GameEvent, type GameState } from '../core/game';

export type Line = { id: number } & (
  | { kind: 'input'; text: string }
  | { kind: 'help' }
  | { kind: 'event'; event: GameEvent }
);
export type Store = { game: GameState; lines: Line[]; nextId: number };
export type StoreAction =
  | { type: 'submit'; text: string; locale: Locale }
  | { type: 'options'; options: string[] }
  | { type: 'game'; action: Action };

const MAX_LINES = 200;
type NewLine = Line extends infer L ? (L extends Line ? Omit<L, 'id'> : never) : never;

function append(store: Store, lines: NewLine[]): Store {
  if (lines.length === 0) return store;
  const added = lines.map((line, i) => ({ ...line, id: store.nextId + i }) as Line);
  return { ...store, lines: [...store.lines, ...added].slice(-MAX_LINES), nextId: store.nextId + lines.length };
}

const event = (e: GameEvent): NewLine => ({ kind: 'event', event: e });
const welcome = () => event({ key: 'terminal.welcome', tone: 'info' });

export const initialStore = (): Store => append({ game: newGame(), lines: [], nextId: 1 }, [welcome()]);

function play(store: Store, action: Action): Store {
  const { state, events } = reduce(store.game, action);
  return append({ ...store, game: state }, events.map(event));
}

/** Düğmeler de komut yazar; fareyle oynayan oyuncu komutları görerek öğrenir. */
export function storeReducer(store: Store, action: StoreAction): Store {
  if (action.type === 'game') {
    return action.action.type === 'reset' ? initialStore() : play(store, action.action);
  }
  if (action.type === 'options') {
    return append(store, [
      event({ key: 'terminal.options', tone: 'info', params: { options: action.options.join('  ') } }),
    ]);
  }
  const parsed = parse(action.text, action.locale);
  if (!parsed) return store;
  if (parsed.kind === 'clear') return { ...store, lines: [] };
  const echoed = append(store, [{ kind: 'input', text: action.text }]);
  if (parsed.kind === 'help') return append(echoed, [{ kind: 'help' }]);
  if (parsed.kind === 'error') return append(echoed, [event({ key: parsed.key, tone: 'bad', params: parsed.params })]);
  return play(echoed, parsed.action);
}
