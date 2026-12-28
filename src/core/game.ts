import {
  appDef,
  appDefs,
  balance,
  chapterOf,
  proxies,
  type AppId,
  type Apps,
  type Machine,
  type Mission,
  type PartId,
} from './content';
import { missionAt } from './contracts';
import { hintsFor } from './hints';
import {
  appFor,
  appRam,
  cpuGhz,
  cpuSpeed,
  netMbps,
  nextPart,
  nextVersion,
  partAt,
  ramTotal,
  ramUsed,
  routeMbps,
  routeRam,
  trackSeconds,
} from './rules';
import { advance, isInside, openSession, startDownload, startPass, type Session } from './session';

/** Metin taşımaz; arayüz `key` değerini seçili dilde yazar. `gb` bellek miktarıdır, MB olarak verilir. */
export type Param = string | number | { key: string } | { gb: number };
export type GameEvent = { key: string; tone: 'info' | 'good' | 'bad'; params?: Record<string, Param> };

export type Report = {
  kind: 'success' | 'trace' | 'track';
  credits: number;
  connectedSeconds: number;
  trace: Session['trace'];
  /** Bu işle yeni bir seviyeye geçildiyse o seviye. */
  levelUp: number | null;
  hints: GameEvent[];
};

export type GameState = {
  credits: number;
  machine: Machine;
  apps: Apps;
  /** Çalışan uygulamalar, açılış sırasıyla. Bağlantıdan bağımsızdır. */
  running: AppId[];
  /** Proxy zinciri, oyuncudan hedefe doğru. */
  route: string[];
  missionId: string | null;
  scanned: boolean;
  completed: string[];
  paused: boolean;
  session: Session | null;
  hasObjective: boolean;
  report: Report | null;
  /** Seçili işte kaç kez yakalanıldığı ve son açılan tüyolar. */
  fails: number;
  hints: GameEvent[];
  /** Oyuncu testi için ölçülür: oyun saati ve ilk kez içeri girilen an. */
  clock: number;
  firstInsideAt: number | null;
  attempts: number;
};

export type Action =
  | { type: 'accept'; mission: string }
  | { type: 'scan' }
  | { type: 'hint' }
  | { type: 'connect' }
  | { type: 'run'; app: AppId }
  | { type: 'kill'; app: AppId }
  | { type: 'processes' }
  | { type: 'machine' }
  | { type: 'upgrade'; part: PartId }
  | { type: 'develop'; app: AppId }
  | { type: 'toggleHop'; proxy: string }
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
    machine: { anakart: 1, islemci: 1, bellek: 1, ethernet: 1 },
    apps: Object.fromEntries(appDefs.map((a) => [a.id, a.installed ? 1 : 0])) as Apps,
    running: ['radyo'],
    route: [],
    missionId: null,
    scanned: false,
    completed: [],
    paused: false,
    session: null,
    hasObjective: false,
    report: null,
    fails: 0,
    hints: [],
    clock: 0,
    firstInsideAt: null,
    attempts: 0,
  };
}

export const appName = (id: AppId): Param => ({ key: `app.${id}` });
export const partName = (id: PartId): Param => ({ key: `part.${id}` });
export const layerName = (type: string): Param => ({ key: `layer.${type}` });

/** İşler sırayla gelir: bir sonraki posta, önceki iş bitince düşer. */
export function openMissions(state: GameState): Mission[] {
  return Array.from({ length: state.completed.length + 1 }, (_, i) => missionAt(i + 1));
}

/** Her yeni iş bir seviye açar; seviyeyle birlikte yeni bir savunma ve onu aşan uygulama gelir. */
export const levelOf = (state: GameState): number => state.completed.length + 1;

export const currentMission = (state: GameState): Mission | null =>
  openMissions(state).find((m) => m.id === state.missionId) ?? null;

export function rewardOf(state: GameState, mission: Mission): number {
  const base = chapterOf(mission).baseReward;
  return state.completed.includes(mission.id) ? Math.round(base * balance.repeatRewardRate) : base;
}

export const ramFree = (state: GameState): number => ramTotal(state.machine) - ramUsed(state.running, state.apps, state.route);

const event =
  (tone: GameEvent['tone']) =>
  (key: string, params?: GameEvent['params']): GameEvent => ({ key, tone, params });
const bad = event('bad');
const info = event('info');
const good = event('good');

export function machineEvents(state: GameState): GameEvent[] {
  const { machine } = state;
  const name = (part: PartId) => partAt(part, machine[part]).name;
  return [
    info('event.row.board', { name: name('anakart') }),
    info('event.row.cpu', { name: name('islemci'), ghz: cpuGhz(machine) }),
    info('event.row.ram', { name: name('bellek'), total: { gb: ramTotal(machine) } }),
    info('event.row.net', { name: name('ethernet'), mbps: netMbps(machine) }),
  ];
}

/** Hedefe bağlı uygulamalar kapanır; Susturucu ve Radyo çalışmayı sürdürür. */
function closeSession(state: GameState): GameState {
  return { ...state, session: null, hasObjective: false, running: state.running.filter((id) => !appDef(id).passes) };
}

function finish(state: GameState, session: Session, mission: Mission, kind: Report['kind']): GameState {
  const first = !state.completed.includes(mission.id);
  const penalty = first ? Math.round(chapterOf(mission).baseReward * balance.caughtPenaltyRate) : 0;
  const change = kind === 'success' ? rewardOf(state, mission) : -Math.min(state.credits, penalty);
  const fails = kind === 'success' ? 0 : state.fails + 1;
  const hints = kind === 'success' ? [] : hintsFor(state, session, mission, levelOf(state), fails);
  const next: GameState = {
    ...closeSession(state),
    credits: state.credits + change,
    fails,
    hints,
    ...(kind === 'success' && {
      missionId: null,
      scanned: false,
      completed: first ? [...state.completed, mission.id] : state.completed,
    }),
  };
  return {
    ...next,
    report: {
      kind,
      credits: change,
      connectedSeconds: session.elapsed,
      trace: session.trace,
      levelUp: levelOf(next) > levelOf(state) ? levelOf(next) : null,
      hints,
    },
  };
}

function leave(state: GameState, session: Session, mission: Mission): Step {
  if (!state.hasObjective) return { state: closeSession(state), events: [info('event.disconnected')] };
  const next = finish(state, session, mission, 'success');
  const events = [good(`event.success.${mission.textId}`, mission.params)];
  if (next.report?.levelUp) events.push(info('event.newMail'));
  return { state: next, events };
}

function tick(state: GameState, seconds: number): Step {
  if (state.paused || state.report || seconds <= 0) return { state, events: [] };
  const next: GameState = { ...state, clock: state.clock + seconds };
  const mission = currentMission(state);
  if (!state.session || !mission) return { state: next, events: [] };

  const { session, happened } = advance(state.session, seconds, {
    silenced: state.running.includes('susturucu'),
    cloaked: state.running.includes('kilif'),
  });
  next.session = session;
  const events: GameEvent[] = [];
  for (const h of happened) {
    if (h.kind === 'alarm') {
      // Takibi yalnızca Gözcü görür; açık değilse oyuncu ancak yakalanınca öğrenir.
      if (state.running.includes('gozcu')) events.push(bad('event.alarm', { seconds: session.trackSeconds }));
      continue;
    }
    const { task } = h;
    if (h.kind === 'killedByEdr') {
      if (task.kind !== 'pass') continue;
      next.running = next.running.filter((id) => id !== task.app);
      events.push(bad('event.edr', { app: appName(task.app), seconds: session.edrSeconds ?? 0 }));
      continue;
    }
    if (task.kind === 'pass') {
      const { stays } = appDef(task.app);
      if (!stays) next.running = next.running.filter((id) => id !== task.app);
      events.push(good(stays ? 'event.passedStays' : 'event.passedClosed', { app: appName(task.app) }));
      if (isInside(session)) {
        next.firstInsideAt ??= next.clock;
        events.push(good('event.inside', { host: mission.host }));
      }
    } else if (task.file === mission.objectiveFile) {
      next.hasObjective = true;
      events.push(good('event.objective', { file: task.file }));
    } else {
      events.push(bad(`event.wrongFile.${mission.textId}`, { ...mission.params, file: task.file }));
    }
  }
  if (session.caught) {
    return { state: finish(next, session, mission, session.caught), events: [...events, bad(`event.caught.${session.caught}`)] };
  }
  return { state: next, events };
}

function run(state: GameState, app: AppId): Step {
  const fail = (key: string, params?: GameEvent['params']): Step => ({ state, events: [bad(key, params)] });
  const level = state.apps[app];
  if (app === 'zincir') return fail('error.useMap');
  if (level === 0) return fail('error.notInstalled', { app: appName(app) });
  if (state.running.includes(app)) return fail('error.alreadyRunning', { app: appName(app) });

  const { passes } = appDef(app);
  const { session } = state;
  if (passes) {
    if (!session) return fail('error.needsTarget', { app: appName(app) });
    if (session.task) return fail('error.busy');
    const layer = session.layers[session.passed];
    if (!layer) return fail('error.alreadyInside');
    if (layer.type !== passes) {
      // Doğru uygulama her zaman adıyla söylenir; oyuncu neden takıldığını tahmin etmez.
      return fail('error.wrongApp', { layer: layerName(layer.type), app: appName(appFor(layer.type)) });
    }
  }
  const needs = appRam(app, level);
  if (needs > ramFree(state)) {
    return fail('error.noRam', { app: appName(app), needs: { gb: needs }, free: { gb: ramFree(state) } });
  }
  return {
    state: {
      ...state,
      running: [...state.running, app],
      session: passes && session ? startPass(session, app, level) : session,
    },
    events: [info(`event.started.${app}`, { ram: { gb: needs } })],
  };
}

/** Honeypot'a dokunuldu: dosya boştur, dokunan iz bırakır. */
function spring(state: GameState, session: Session, file: string): Step {
  const trap = (session.trace.trap ?? 0) + balance.trapTrace;
  return {
    state: { ...state, session: { ...session, trace: { ...session.trace, trap } } },
    events: [bad('event.trap', { file, trace: balance.trapTrace })],
  };
}

function kill(state: GameState, app: AppId): Step {
  if (!state.running.includes(app)) return { state, events: [bad('error.notRunning', { app: appName(app) })] };
  const closed = info('event.killed', { app: appName(app), ram: { gb: appRam(app, state.apps[app]) } });
  const { session } = state;
  const mission = currentMission(state);
  // İçeriye giden yol tünelden geçer: tünel kapanırsa bağlantı da kapanır.
  if (app === 'tunel' && session && mission) {
    const left = leave(state, session, mission);
    return { state: left.state, events: [closed, ...left.events] };
  }
  const cancels = session?.task?.kind === 'pass' && session.task.app === app;
  return {
    state: {
      ...state,
      running: state.running.filter((id) => id !== app),
      session: session && cancels ? { ...session, task: null } : session,
    },
    events: [closed],
  };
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

  const { session } = state;
  switch (action.type) {
    case 'run':
      return run(state, action.app);
    case 'kill':
      return kill(state, action.app);
    case 'machine':
      return { state, events: machineEvents(state) };
    case 'processes': {
      const row = (name: Param, mb: number) => info('event.row.process', { app: name, ram: { gb: mb } });
      return {
        state,
        events: [
          row({ key: 'app.system' }, balance.systemRamMb),
          ...state.running.map((id) => row(appName(id), appRam(id, state.apps[id]))),
          ...(state.route.length ? [row(appName('zincir'), routeRam(state.route, state.apps))] : []),
          info('event.row.free', { free: { gb: ramFree(state) }, total: { gb: ramTotal(state.machine) } }),
        ],
      };
    }
    case 'upgrade': {
      if (session) return fail('error.whileConnected');
      const offer = nextPart(state.machine, action.part);
      if (!offer) return fail('error.topPart', { part: partName(action.part) });
      if (offer.blockedBy) return fail('error.boardTooOld', { part: partName(action.part) });
      if (offer.price > state.credits) return fail('error.credits', { price: offer.price, credits: state.credits });
      return {
        state: {
          ...state,
          credits: state.credits - offer.price,
          machine: { ...state.machine, [action.part]: offer.level },
        },
        events: [
          good('event.upgraded', { part: partName(action.part), name: partAt(action.part, offer.level).name, price: offer.price }),
        ],
      };
    }
    case 'develop': {
      if (session) return fail('error.whileConnected');
      const offer = nextVersion(state.apps, action.app);
      if (!offer) return fail('error.topVersion', { app: appName(action.app) });
      const { level } = appDef(action.app);
      if (levelOf(state) < level) return fail('error.level', { app: appName(action.app), level });
      if (offer.price > state.credits) return fail('error.credits', { price: offer.price, credits: state.credits });
      return {
        state: {
          ...state,
          credits: state.credits - offer.price,
          apps: { ...state.apps, [action.app]: offer.level },
        },
        events: [good('event.developed', { app: appName(action.app), version: `${offer.level}.0`, price: offer.price })],
      };
    }
    case 'toggleHop': {
      const proxy = proxies.find((p) => p.id === action.proxy);
      if (!proxy) return fail('error.noProxy', { proxy: action.proxy });
      if (session) return fail('error.routeWhileConnected');
      if (state.apps.zincir === 0) return fail('error.notInstalled', { app: appName('zincir') });
      const on = state.route.includes(proxy.id);
      const route = on ? state.route.filter((id) => id !== proxy.id) : [...state.route, proxy.id];
      if (route.length > balance.maxHops) return fail('error.tooManyHops', { max: balance.maxHops });
      const needs = appRam('zincir', state.apps.zincir);
      if (!on && needs > ramFree(state)) {
        return fail('error.noRam', { app: appName('zincir'), needs: { gb: needs }, free: { gb: ramFree(state) } });
      }
      return {
        state: { ...state, route },
        events: [info(on ? 'event.hopRemoved' : 'event.hopAdded', { proxy: proxy.name, seconds: trackSeconds(route) })],
      };
    }
    case 'accept': {
      if (session) return fail('error.alreadyConnected');
      const mission = openMissions(state).find((m) => m.id === action.mission);
      if (!mission) return fail('error.noMission');
      return {
        state: { ...state, missionId: mission.id, scanned: false, fails: 0, hints: [] },
        events: [good('event.accepted', { host: mission.host })],
      };
    }
  }

  const mission = currentMission(state);
  if (!mission) return fail('error.noMission');

  switch (action.type) {
    case 'hint':
      return { state, events: state.hints.length ? state.hints : [info('event.noHint')] };
    case 'scan':
      return {
        state: { ...state, scanned: true },
        events: [
          info('event.scanned', { host: mission.host, address: mission.address }),
          info('event.row.scanHead'),
          ...mission.layers.map((l) =>
            info('event.row.scan', { port: l.port, layer: layerName(l.type), level: l.level }),
          ),
          ...(mission.edrSeconds ? [bad('event.row.edr', { seconds: mission.edrSeconds })] : []),
          ...(mission.alarmAt ? [bad('event.row.track', { alarm: mission.alarmAt })] : []),
        ],
      };
    case 'connect':
      if (session) return fail('error.alreadyConnected');
      if (!state.scanned) return fail('error.scanFirst');
      return {
        state: {
          ...state,
          session: openSession({
            layers: mission.layers,
            monitoring: chapterOf(mission).monitoring,
            traceLimit: Math.min(mission.traceLimit, balance.traceMax),
            edrSeconds: mission.edrSeconds,
            alarmAt: mission.alarmAt,
            trackSeconds: trackSeconds(state.route),
            speed: cpuSpeed(state.machine),
            mbps: routeMbps(state.machine, state.route),
          }),
          hasObjective: false,
          attempts: state.attempts + 1,
        },
        events: [
          info('event.connecting', { address: mission.address }),
          bad('event.connected', { layer: layerName(mission.layers[0]!.type) }),
        ],
      };
  }

  if (!session) return fail('error.notConnected');
  if (action.type === 'disconnect') return leave(state, session, mission);
  if (!isInside(session)) return fail('error.notInside');

  switch (action.type) {
    case 'list':
      return {
        state,
        events: mission.files.map((f) =>
          f.name === mission.trapFile && state.running.includes('dedektor')
            ? bad('event.row.trap', { file: f.name })
            : info('event.row.file', { file: f.name, size: f.sizeMb }),
        ),
      };
    case 'read': {
      const file = mission.files.find((f) => f.name === action.file);
      if (!file) return fail('error.noFile', { file: action.file });
      if (file.name === mission.trapFile) return spring(state, session, file.name);
      return { state, events: [info(file.text, file.params)] };
    }
    case 'download': {
      const file = mission.files.find((f) => f.name === action.file);
      if (!file) return fail('error.noFile', { file: action.file });
      if (session.task) return fail('error.busy');
      if (file.name === mission.trapFile) return spring(state, session, file.name);
      return {
        state: { ...state, session: startDownload(session, file.name, file.sizeMb) },
        events: [info('event.downloading', { file: file.name, mbps: session.mbps })],
      };
    }
  }
}

export type NextStep =
  | 'mail' | 'scan' | 'connect' | 'wait' | 'pass' | 'memory' | 'search' | 'leave'
  | 'develop' | 'missing' | 'tracked';

/** Ekrandaki "sıradaki iş" satırı. Çözümü değil, yapılacak işin türünü söyler. */
export function nextStep(state: GameState): NextStep {
  const { session: s } = state;
  if (!state.missionId) return 'mail';
  if (!s) {
    if (!state.scanned) return 'scan';
    const lacks = currentMission(state)?.layers.some((l) => state.apps[appFor(l.type)] === 0);
    return lacks ? 'develop' : 'connect';
  }
  if (s.tracked !== null && state.running.includes('gozcu')) return state.hasObjective ? 'leave' : 'tracked';
  if (s.task) return 'wait';
  const layer = s.layers[s.passed];
  if (layer) {
    const app = appFor(layer.type);
    if (state.apps[app] === 0) return 'missing';
    return appRam(app, state.apps[app]) > ramFree(state) ? 'memory' : 'pass';
  }
  return state.hasObjective ? 'leave' : 'search';
}

