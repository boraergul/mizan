import { missions, factionMissions, type Mission } from './content';
import { currentMission, newGame, openMissions, reduce, type Action, type GameState } from './game';
import { appFor } from './rules';
import { atPivot, isInside, siemLeft } from './session';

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

/** Bu hikâye görevinden önce bitmiş olması gerekenler. */
export function doneBefore(missionId: string): string[] {
  return missions.slice(0, missions.findIndex((m) => m.id === missionId)).map((m) => m.id);
}
export const everyJob: Mission[] = [...missions, ...factionMissions];

/**
 * Açık işi hatasız oynar; `reading` saniye dosya okumaya ayrılır. SIEM varsa bekler ya da Geciktirici'ye
 * güvenir, ara makinede doğru makineye atlar.
 */
export function perfectFrom(from: GameState, missionId: string, reading = 45): GameState {
  let { state } = play([{ type: 'accept', mission: missionId }, { type: 'scan' }], from);
  const mission = openMissions(from).find((m) => m.id === missionId)!;
  if (mission.waf && state.apps.cevirici) state = play([{ type: 'run', app: 'cevirici' }, { type: 'format', format: mission.waf }], state).state;
  if (mission.bekci) state = play(state.lastApps.map((app): Action => ({ type: 'renew', app })), state).state;
  state = play([{ type: 'connect' }], state).state;
  for (let i = 0; i < 40 && state.session && !isInside(state.session); i++) {
    const { session } = state;
    if (session.task) state = play([tick(session.task.remaining)], state).state;
    else if (atPivot(session)) state = play([tick(15), { type: 'jump', host: mission.pivot!.target }], state).state;
    else if (siemLeft(session) > 0 && !state.running.includes('geciktirici')) state = play([tick(siemLeft(session) + 0.01)], state).state;
    else state = play([{ type: 'run', app: appFor(session.layers[session.passed]!.type) }], state).state;
  }
  if (!state.session || !currentMission(state)) return state;
  state = play([tick(reading), { type: 'download', file: mission.objectiveFile }], state).state;
  return play([tick(state.session?.task?.remaining ?? 0)], state).state;
}

export const perfect = (missionId: string, over: Partial<GameState> = {}): GameState =>
  perfectFrom(rich({ completed: doneBefore(missionId), running: [], ...over }), missionId);
