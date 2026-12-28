import { balance, chapterOf, mission, type ModuleId, type OwnedModule } from './content';
import { missingModules, moduleFor } from './rules';
import { advance, isInside, openSession, startDownload, startPass, traceOf, type Session } from './session';

/** Metin taşımaz; arayüz `key` değerini seçili dilde yazar. */
export type Param = string | number | { key: string };
export type GameEvent = { key: string; tone: 'info' | 'good' | 'bad'; params?: Record<string, Param> };

export type Report = {
  kind: 'success' | 'caught';
  credits: number;
  connectedSeconds: number;
  trace: number;
  traceByModule: Session['traceByModule'];
  traceByTime: number;
};

export type GameState = {
  credits: number;
  scanned: boolean;
  slots: number;
  tool: ModuleId[];
  paused: boolean;
  session: Session | null;
  hasObjective: boolean;
  report: Report | null;
  completed: boolean;
  /** Oyuncu testi için ölçülür: oyun saati ve hedefe uygun ilk aracın kurulduğu an. */
  clock: number;
  firstToolAt: number | null;
  attempts: number;
};

export type Action =
  | { type: 'scan' }
  | { type: 'setTool'; modules: ModuleId[] }
  | { type: 'addModule'; module: ModuleId }
  | { type: 'removeModule'; module: ModuleId }
  | { type: 'connect' }
  | { type: 'run'; module: ModuleId }
  | { type: 'list' }
  | { type: 'read'; file: string }
  | { type: 'download'; file: string }
  | { type: 'disconnect' }
  | { type: 'togglePause' }
  | { type: 'closeReport' }
  | { type: 'reset' }
  | { type: 'tick'; seconds: number };

export type Step = { state: GameState; events: GameEvent[] };

export function newGame(): GameState {
  return {
    credits: balance.startingCredits,
    scanned: false,
    slots: balance.startingSlots,
    tool: [],
    paused: false,
    session: null,
    hasObjective: false,
    report: null,
    completed: false,
    clock: 0,
    firstToolAt: null,
    attempts: 0,
  };
}

export const moduleName = (id: ModuleId): Param => ({ key: `module.${id}` });
export const layerName = (type: string): Param => ({ key: `layer.${type}` });

export function ownedTool(tool: readonly ModuleId[]): OwnedModule[] {
  return tool.flatMap((id) => mission.ownedModules.filter((m) => m.id === id));
}

const bad = (key: string, params?: GameEvent['params']): GameEvent => ({ key, tone: 'bad', params });
const info = (key: string, params?: GameEvent['params']): GameEvent => ({ key, tone: 'info', params });
const good = (key: string, params?: GameEvent['params']): GameEvent => ({ key, tone: 'good', params });

function buildTool(state: GameState, tool: ModuleId[]): Step {
  const fail = (e: GameEvent): Step => ({ state, events: [e] });
  if (state.session) return fail(bad('error.toolWhileConnected'));
  const unowned = tool.find((id) => !mission.ownedModules.some((m) => m.id === id));
  if (unowned) return fail(bad('error.notOwned', { module: moduleName(unowned) }));
  if (new Set(tool).size !== tool.length) return fail(bad('error.duplicateModule'));
  if (tool.length > state.slots) return fail(bad('error.noSlot', { slots: state.slots }));

  const ready = tool.length > 0 && missingModules(mission.layers, ownedTool(tool)).length === 0;
  return {
    state: { ...state, tool, firstToolAt: state.firstToolAt ?? (ready ? state.clock : null) },
    events: [info('event.toolChanged', { used: tool.length, slots: state.slots })],
  };
}

function finish(state: GameState, session: Session, kind: Report['kind']): GameState {
  const reward = chapterOf(mission).baseReward;
  const change =
    kind === 'success' ? reward : -Math.min(state.credits, Math.round(reward * balance.caughtPenaltyRate));
  return {
    ...state,
    credits: state.credits + change,
    session: null,
    hasObjective: false,
    completed: state.completed || kind === 'success',
    report: {
      kind,
      credits: change,
      connectedSeconds: session.elapsed,
      trace: traceOf(session),
      traceByModule: session.traceByModule,
      traceByTime: session.traceByTime,
    },
  };
}

function tick(state: GameState, seconds: number): Step {
  if (state.paused || state.report || seconds <= 0) return { state, events: [] };
  const next: GameState = { ...state, clock: state.clock + seconds };
  if (!state.session) return { state: next, events: [] };

  const { session, finished } = advance(state.session, seconds);
  next.session = session;
  const events: GameEvent[] = [];
  for (const task of finished) {
    if (task.kind === 'pass') {
      events.push(good('event.layerPassed', { module: moduleName(task.module) }));
      if (isInside(session)) events.push(good('event.inside'));
    } else if (task.file === mission.objectiveFile) {
      next.hasObjective = true;
      events.push(good('event.objective', { file: task.file }));
    } else {
      events.push(bad('event.wrongFile', { file: task.file }));
    }
  }
  if (session.caught) {
    return { state: finish(next, session, 'caught'), events: [...events, bad('event.caught')] };
  }
  return { state: next, events };
}

export function reduce(state: GameState, action: Action): Step {
  const fail = (key: string, params?: GameEvent['params']): Step => ({ state, events: [bad(key, params)] });

  switch (action.type) {
    case 'tick':
      return tick(state, action.seconds);
    case 'reset':
      return { state: newGame(), events: [] };
    case 'closeReport':
      return { state: { ...state, report: null }, events: [] };
    case 'togglePause':
      return {
        state: { ...state, paused: !state.paused },
        events: [info(state.paused ? 'event.resumed' : 'event.paused')],
      };
  }

  if (state.report) return fail('error.closeReport');
  if (state.paused) return fail('error.paused');

  switch (action.type) {
    case 'scan':
      return {
        state: { ...state, scanned: true },
        events: [
          info('event.scanned', { host: mission.host, address: mission.address }),
          ...mission.layers.map((l, i) =>
            info('event.scannedLayer', { index: i + 1, layer: layerName(l.type), level: l.level }),
          ),
        ],
      };
    case 'setTool':
      return buildTool(state, action.modules);
    case 'addModule':
      return buildTool(state, [...state.tool, action.module]);
    case 'removeModule':
      return buildTool(state, state.tool.filter((id) => id !== action.module));
    case 'connect': {
      if (state.session) return fail('error.alreadyConnected');
      if (state.completed) return fail('error.completed');
      if (!state.scanned) return fail('error.scanFirst');
      if (state.tool.length === 0) return fail('error.emptyTool');
      const session = openSession({
        layers: mission.layers,
        tool: ownedTool(state.tool),
        monitoring: chapterOf(mission).monitoring,
        traceLimit: Math.min(mission.traceLimit, balance.traceMax),
      });
      return {
        state: { ...state, session, hasObjective: false, attempts: state.attempts + 1 },
        events: [good('event.connected', { host: mission.host })],
      };
    }
  }

  const session = state.session;
  if (!session) return fail('error.notConnected');

  switch (action.type) {
    case 'run': {
      const started = startPass(session, action.module);
      if (typeof started !== 'string') {
        return {
          state: { ...state, session: started },
          events: [info('event.running', { module: moduleName(action.module) })],
        };
      }
      const layer = session.layers[session.passed];
      if (!layer || started === 'busy' || started === 'alreadyInside') return fail(`error.${started}`);
      const needed = moduleFor(layer.type);
      // Eksik modül her zaman adıyla söylenir; oyuncu neden takıldığını tahmin etmez.
      const inTool = session.tool.some((m) => m.id === needed);
      return fail(inTool ? 'error.wrongModule' : 'error.missingModule', {
        layer: layerName(layer.type),
        module: moduleName(needed),
      });
    }
    case 'disconnect':
      if (state.hasObjective) {
        return { state: finish(state, session, 'success'), events: [good('event.success')] };
      }
      return { state: { ...state, session: null }, events: [info('event.disconnected')] };
  }

  if (!isInside(session)) return fail('error.notInside');

  switch (action.type) {
    case 'list':
      return { state, events: mission.files.map((f) => info('event.file', { file: f.name })) };
    case 'read': {
      const file = mission.files.find((f) => f.name === action.file);
      if (!file) return fail('error.noFile', { file: action.file });
      return { state, events: [info('event.reading', { file: file.name }), info(file.text)] };
    }
    case 'download':
      if (!mission.files.some((f) => f.name === action.file)) return fail('error.noFile', { file: action.file });
      if (session.task) return fail('error.busy');
      return {
        state: { ...state, session: startDownload(session, action.file) },
        events: [info('event.downloading', { file: action.file })],
      };
  }
}

export type NextStep = 'scan' | 'build' | 'connect' | 'wait' | 'pass' | 'rebuild' | 'search' | 'leave' | 'done';

/** Ekrandaki "sıradaki iş" satırı. Çözümü değil, yapılacak işin türünü söyler. */
export function nextStep(state: GameState): NextStep {
  if (state.completed) return 'done';
  const s = state.session;
  if (!s) {
    if (!state.scanned) return 'scan';
    return missingModules(mission.layers, ownedTool(state.tool)).length > 0 ? 'build' : 'connect';
  }
  if (s.task) return 'wait';
  if (!isInside(s)) return missingModules(s.layers.slice(s.passed), s.tool).length > 0 ? 'rebuild' : 'pass';
  return state.hasObjective ? 'leave' : 'search';
}
