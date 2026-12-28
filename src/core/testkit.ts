import { missionAt } from './contracts';
import { newGame, reduce, type Action, type GameState } from './game';
import { appFor } from './rules';

/** Testlerin ortak yardımcıları; oyunun kendisi kullanmaz. */

export function play(actions: Action[], from: GameState = newGame()) {
  let state = from;
  let keys: string[] = [];
  for (const a of actions) {
    const step = reduce(state, a);
    state = step.state;
    keys = step.events.map((e) => e.key);
  }
  return { state, keys };
}

export const tick = (seconds: number): Action => ({ type: 'tick', seconds });
export const rich = (over: Partial<GameState> = {}): GameState => ({ ...newGame(), credits: 5000, ...over });

export function doneBefore(missionId: string): string[] {
  const done: string[] = [];
  for (let level = 1; missionAt(level).id !== missionId; level++) done.push(missionAt(level).id);
  return done;
}

/** İşi hatasız oynar; 45 saniye dosya okumaya ayrılır. */
export function perfect(missionId: string, over: Partial<GameState> = {}): GameState {
  const from = rich({ completed: doneBefore(missionId), running: [], ...over });
  let { state } = play([{ type: 'accept', mission: missionId }, { type: 'scan' }, { type: 'connect' }], from);
  const wait = () => (state = play([tick(state.session?.task?.remaining ?? 0)], state).state);
  const mission = missionAt(from.completed.length + 1);
  for (const layer of mission.layers) {
    state = play([{ type: 'run', app: appFor(layer.type) }], state).state;
    wait();
  }
  state = play([tick(45), { type: 'download', file: mission.objectiveFile }], state).state;
  wait();
  return state;
}
