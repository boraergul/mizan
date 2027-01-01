import {
  appDef,
  appDefs,
  balance,
  cases,
  chapterData,
  chapterOf,
  factionMissions,
  formats,
  missions,
  orders,
  type AppId,
  type Apps,
  type FactionId,
  type Format,
  type Machine,
  type Mission,
  type Mode,
  type PartId,
} from './content';
import { contract } from './contracts';
import { hintsFor } from './hints';
import {
  appFor,
  appRam,
  caseOf,
  cpuCount,
  cpuGhz,
  cpuSpeed,
  findPart,
  leastRam,
  newMachine,
  nextPart,
  nextVersion,
  onFiber,
  partAt,
  ramTotal,
  ramUsed,
  tooBig,
  routeMbps,
  routeRam,
  trackSeconds,
} from './rules';
import { hopsIn, reached, slots, type Hop, type Network, type ProxyKind } from './proxies';
import {
  addTrace, advance, atPivot, isInside, openSession, siemLeft, soarTotal, startDownload, startPass, windowTotal, type Cover, type Session,
} from './session';

/** Metin taşımaz; arayüz `key` değerini seçili dilde yazar. `gb` MB olarak verilen bir miktar, `mbps` hat hızıdır. */
export type Param = string | number | { key: string } | { gb: number } | { mbps: number };
export type GameEvent = { key: string; tone: 'info' | 'good' | 'bad'; params?: Record<string, Param> };

export type Report = {
  kind: 'success' | 'trace' | 'track' | 'soar';
  credits: number;
  /** Pazardaki aracın bu işten sonra getirdiği para. */
  sale: number;
  connectedSeconds: number;
  trace: Session['trace'];
  /** Bu işle yeni bir seviyeye geçildiyse o seviye. */
  levelUp: number | null;
  /** Bu işle kurulan uygulamalar. */
  gained: AppId[];
  hints: GameEvent[];
  /** Takibin ulaştığı proxy'ler. */
  notes: GameEvent[];
};

/** Pazardaki araç: `power` yayınlanan sürümün toplam gücü, `value` 1'den başlayıp her satışta düşer. */
export type Listing = { name: string; version: number; power: number; value: number; earned: number };

export type GameState = {
  /** Son başarılı işte kullanılan şehir proxy'leri; bu iş boyunca yarı süre dayanır. */
  tired: string[];
  /** Takibin yaktığı şehir proxy'si; bir iş bitene kadar kapalıdır. */
  burned: string | null;
  /** Pazardan alınan proxy'ler ve türleri. */
  bought: Network['bought'];
  /** Oyuncunun kod adı; boşsa henüz giriş yapılmamıştır. */
  name: string;
  mode: Mode;
  credits: number;
  machine: Machine;
  apps: Apps;
  /** Çalışan uygulamalar, açılış sırasıyla. Bağlantıdan bağımsızdır. */
  running: AppId[];
  /** Proxy zinciri, oyuncudan hedefe doğru. */
  route: string[];
  missionId: string | null;
  scanned: boolean;
  /** Biten hikâye ve topluluk görevleri, bitiş sırasıyla. */
  completed: string[];
  /** Biten sözleşme sayısı; `after` hikâyeden sonrakileri sayar. */
  contracts: number;
  after: number;
  /** Görev kimliği → seçilen yanıt. */
  choices: Record<string, string>;
  /** Raporda yanıt bekleyen görev. */
  asking: string | null;
  faction: FactionId | null;
  /** Oynayacak video; oynarken oyun durur. */
  scene: string | null;
  /** Çevirici'nin seçili biçimi. */
  format: Format;
  /** Son başarılı işte kullanılan geçiş uygulamaları ve bu iş için imzası yenilenenler. */
  lastApps: AppId[];
  renewed: AppId[];
  listing: Listing | null;
  /** Siparişi teslim edilen bölümler. */
  delivered: number[];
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
  | { type: 'buyProxy'; kind: ProxyKind }
  | { type: 'list' }
  | { type: 'read'; file: string }
  | { type: 'download'; file: string }
  | { type: 'disconnect' }
  | { type: 'togglePause' }
  | { type: 'closeReport' }
  | { type: 'reset' }
  | { type: 'begin'; name: string; mode: Mode }
  | { type: 'sceneDone' }
  | { type: 'choose'; option: string }
  | { type: 'join'; faction: FactionId }
  | { type: 'renew'; app: AppId }
  | { type: 'format'; format: Format }
  | { type: 'jump'; host: string }
  | { type: 'release'; name: string }
  | { type: 'deliver' }
  | { type: 'tick'; seconds: number };

export type Step = { state: GameState; events: GameEvent[] };

export function newGame(): GameState {
  return {
    name: '',
    mode: 'operator',
    credits: balance.startingCredits,
    machine: newMachine(1),
    apps: Object.fromEntries(appDefs.map((a) => [a.id, a.installed ? 1 : 0])) as Apps,
    running: ['radyo'],
    route: [],
    tired: [],
    burned: null,
    bought: {},
    missionId: null,
    scanned: false,
    completed: [],
    contracts: 0,
    after: 0,
    choices: {},
    asking: null,
    faction: null,
    scene: null,
    format: 'duz',
    lastApps: [],
    renewed: [],
    listing: null,
    delivered: [],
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
export const formatName = (id: Format): Param => ({ key: `format.${id}` });

export const storyDone = (state: GameState): number => state.completed.filter((id) => missions.some((m) => m.id === id)).length;
export const storyOver = (state: GameState): boolean => storyDone(state) >= missions.length;

/** Her hikâye işi bir seviye açar; hikâye bitince sözleşmeler açar. */
export const levelOf = (state: GameState): number => storyDone(state) + state.after + 1;

/** Oyuncunun bulunduğu bölüm: sıradaki hikâye işinin bölümü. */
export const chapterNow = (state: GameState): number => (missions[storyDone(state)] ?? missions[missions.length - 1]!).chapter;

/** Bölümün ilk işi henüz bitmedi mi? Topluluk yalnızca burada değiştirilir. */
export const chapterStarts = (state: GameState): boolean => {
  const next = missions[storyDone(state)];
  return !next || missions.find((m) => m.chapter === next.chapter) === next;
};

const CONTRACTS_FROM = 3;

/** Kabul edilebilen işler: biten hikâye işleri, sıradaki, topluluğun görevleri ve bir sözleşme. */
export function openMissions(state: GameState): Mission[] {
  const open = missions.slice(0, storyDone(state) + 1);
  const chapter = chapterNow(state);
  // Özel görev, istediği uygulamalar yazılabilir olmadan gelmez.
  const ready = (m: Mission) => m.layers.every((l) => appDef(appFor(l.type)).level <= levelOf(state));
  const own = factionMissions.filter((m) => m.faction === state.faction && m.chapter <= chapter && ready(m));
  open.push(...own.filter((_, i) => i === 0 || state.completed.includes(own[i - 1]!.id)));
  if (levelOf(state) >= CONTRACTS_FROM) open.push(contract(state.contracts + 1, chapter, storyOver(state)));
  return open;
}

export const currentMission = (state: GameState): Mission | null =>
  openMissions(state).find((m) => m.id === state.missionId) ?? null;

export function rewardOf(state: GameState, mission: Mission): number {
  const base = chapterOf(mission).baseReward;
  if (state.completed.includes(mission.id)) return Math.round(base * balance.repeatRewardRate);
  if (mission.kind === 'faction') return Math.round(base * balance.factionRewardRate);
  return mission.kind === 'contract' && !storyOver(state) ? Math.round(base * balance.contractRewardRate) : base;
}

/** Topluluğa yakınlık: ona puan veren seçimlerin sayısı. */
export const affinity = (state: GameState, faction: FactionId): number =>
  Object.entries(state.choices).filter(([id, option]) => missions.find((m) => m.id === id)?.choice?.some((c) => c.id === option && c.faction === faction)).length;

/** Sessiz Hat 3. bölümde ortaya çıkar. */
export const factionChapter = (faction: FactionId): number => Math.min(...factionMissions.filter((m) => m.faction === faction).map((m) => m.chapter));
export const isInvited = (state: GameState, faction: FactionId): boolean =>
  affinity(state, faction) >= balance.inviteAt && chapterNow(state) >= factionChapter(faction);

/** Aracın gücü: kurulu bütün uygulamaların sürümlerinin toplamı. */
export const toolPower = (state: GameState): number => appDefs.reduce((sum, a) => sum + (a.id === 'radyo' ? 0 : state.apps[a.id]), 0);
export const saleOf = (state: GameState): number =>
  state.listing ? Math.round(chapterData(chapterNow(state)).baseReward * balance.saleRate * state.listing.value) : 0;
export const MARKET_CHAPTER = 2;
export const orderOf = (state: GameState) => orders.find((o) => o.chapter === chapterNow(state) && !state.delivered.includes(o.chapter)) ?? null;
export const orderReward = (chapter: number): number => Math.round(chapterData(chapter).baseReward * balance.orderRate);

/** Yanlış kararların izi; Hikâye zorluğunda yarısı yazılır. */
export const penaltyOf = (state: GameState, trace: number): number => trace * (state.mode === 'hikaye' ? balance.storyPenalty : 1);

/** Bekçi'nin bu işte tanıyacağı uygulamalar. */
export const knownApps = (state: GameState, mission: Mission | null): AppId[] =>
  mission?.bekci ? state.lastApps.filter((id) => !state.renewed.includes(id)) : [];

export const coverOf = (state: GameState): Cover => ({
  silenced: state.running.includes('susturucu'),
  cloaked: state.running.includes('kilif'),
  whispering: state.running.includes('fisilti'),
  stalling: state.running.includes('oyalayici'),
  synced: state.running.includes('esleyici'),
  doubled: state.running.includes('cifthat'),
});

/** Seviyeyle bedava gelen uygulamaları kurar. */
export function withGifts(state: GameState): GameState {
  const level = levelOf(state);
  const due = appDefs.filter((a) => a.gift && a.level <= level && state.apps[a.id] === 0);
  return due.length ? { ...state, apps: { ...state.apps, ...Object.fromEntries(due.map((a) => [a.id, a.gift!])) } } : state;
}

/** Paralel işlerin ek kopyalarının belleği; ilk kopya zaten çalışan uygulamalardadır. */
export function copiesRam(state: GameState): number {
  const task = state.session?.task;
  return task?.kind === 'pass' ? (task.gates - 1) * appRam(task.app, state.apps[task.app]) : 0;
}
export const ramFree = (state: GameState): number => ramTotal(state.machine) - ramUsed(state.running, state.apps, state.route) - copiesRam(state);

const event =
  (tone: GameEvent['tone']) =>
  (key: string, params?: GameEvent['params']): GameEvent => ({ key, tone, params });
const bad = event('bad');
const info = event('info');
const good = event('good');

export function machineEvents(state: GameState): GameEvent[] {
  const { machine } = state;
  const name = (part: PartId) => partAt(machine, part).name;
  const fiber = findPart(machine, 'fiber');
  return [
    info('event.row.case', { name: name('kasa') }),
    info('event.row.board', { name: name('anakart') }),
    info('event.row.cpu', { name: name('islemci'), count: cpuCount(machine), ghz: cpuGhz(machine) }),
    info('event.row.ram', { name: name('bellek'), total: { gb: ramTotal(machine) } }),
    info('event.row.net', { name: name('ethernet'), speed: { mbps: partAt(machine, 'ethernet').value } }),
    ...(fiber ? [info('event.row.fiber', { name: fiber.name, speed: { mbps: fiber.value } })] : []),
  ];
}

/** Haritadaki bütün proxy'ler ve zincirdekiler, oyuncudan hedefe doğru. */
export const hopsOf = (state: GameState): Hop[] => hopsIn(chapterNow(state), state);
export const routeOf = (state: GameState): Hop[] => state.route.flatMap((id) => hopsOf(state).find((h) => h.id === id) ?? []);
export const proxyPrice = (state: GameState, kind: ProxyKind): number =>
  Math.round(chapterData(chapterNow(state)).baseReward * balance.proxyKinds[kind].price);

/**
 * Takip zincirde yürüdüyse iz bırakır: hedefe en yakın şehir proxy'si bir iş boyunca kapanır, ulaşılan
 * satın alınmış proxy'ler kaybolur. Aynı anda tek şehir proxy'si kapalıdır; yoksa yakalanan oyuncu yolsuz kalırdı.
 */
function burnt(state: GameState): { city: Hop | undefined; own: Hop[] } {
  const hit = reached(routeOf(state), state.session?.tracked ?? null);
  return { city: hit.find((h) => !h.bought), own: hit.filter((h) => h.bought) };
}
function burn(state: GameState): GameState {
  const { city, own } = burnt(state);
  if (!city && own.length === 0) return state;
  const gone = [...own, ...(city ? [city] : [])].map((h) => h.id);
  return {
    ...state,
    burned: city?.id ?? state.burned,
    bought: Object.fromEntries(Object.entries(state.bought).filter(([id]) => !gone.includes(id))),
    route: state.route.filter((id) => !gone.includes(id)),
  };
}
function burnNotes(state: GameState): GameEvent[] {
  const { city, own } = burnt(state);
  return [...(city ? [bad('proxy.burned', { proxy: city.name })] : []), ...own.map((h) => bad('proxy.lost', { proxy: h.name }))];
}

/** Pazardan proxy almanın engeli; yoksa null. */
export function buyProblem(state: GameState, kind: ProxyKind): GameEvent | null {
  if (chapterNow(state) < MARKET_CHAPTER) return bad('market.locked');
  if (state.session) return bad('error.whileConnected');
  if (state.apps.zincir === 0) return bad('error.notInstalled', { app: appName('zincir') });
  if (slots.every((s) => state.bought[s.id])) return bad('error.proxyFull', { max: slots.length });
  const price = proxyPrice(state, kind);
  return price > state.credits ? bad('error.credits', { price, credits: state.credits }) : null;
}

/** Hedefe bağlı uygulamalar kapanır; Susturucu ve Radyo çalışmayı sürdürür. */
function closeSession(from: GameState): GameState {
  const state = burn(from);
  return { ...state, session: null, hasObjective: false, running: state.running.filter((id) => appDef(id).passes.length === 0) };
}

function finish(state: GameState, session: Session, mission: Mission, kind: Report['kind']): GameState {
  const won = kind === 'success';
  const first = !state.completed.includes(mission.id);
  const reward = rewardOf(state, mission);
  const penalty = first ? Math.round(reward * balance.caughtPenaltyRate) : 0;
  const change = won ? reward : -Math.min(state.credits, penalty);
  const fails = won ? 0 : state.fails + 1;
  const hints = won ? [] : hintsFor(state, session, mission, levelOf(state), fails);
  const over = storyOver(state);
  const sells = won && first && (mission.kind === 'story' || (over && mission.kind === 'contract'));
  const sale = sells ? saleOf(state) : 0;
  let next: GameState = { ...closeSession(state), credits: state.credits + change + sale, fails, hints };
  if (won) {
    const used = routeOf(state).filter((h) => !h.bought).map((h) => h.id);
    next = { ...next, missionId: null, scanned: false, renewed: [], tired: used, burned: burnt(state).city?.id ?? null };
    if (mission.kind === 'contract') next = { ...next, contracts: state.contracts + 1, after: state.after + (over ? 1 : 0) };
    else if (first) next.completed = [...state.completed, mission.id];
    if (mission.kind === 'story') next.lastApps = session.used;
    if (sale && state.listing) {
      next.listing = { ...state.listing, value: state.listing.value * balance.saleDecay, earned: state.listing.earned + sale };
    }
    if (first && mission.choice) next.asking = mission.id;
    if (first && mission.video) next.scene = mission.video;
    // Topluluğun ikinci görevi kendi uygulamasını verir; sürümü bölümle aynıdır.
    const module = appDefs.find((a) => a.faction && a.faction === mission.faction);
    if (first && module && factionMissions.filter((m) => m.faction === mission.faction)[1]?.id === mission.id) {
      next.apps = { ...next.apps, [module.id]: Math.min(chapterNow(state), module.versions.length) };
    }
    next = withGifts(next);
  }
  return {
    ...next,
    report: {
      kind,
      credits: change,
      sale,
      connectedSeconds: session.elapsed,
      trace: session.trace,
      levelUp: levelOf(next) > levelOf(state) ? levelOf(next) : null,
      gained: appDefs.filter((a) => next.apps[a.id] > state.apps[a.id]).map((a) => a.id),
      hints,
      notes: burnNotes(state),
    },
  };
}

function leave(state: GameState, session: Session, mission: Mission): Step {
  if (!state.hasObjective) return { state: closeSession(state), events: [info('event.disconnected'), ...burnNotes(state)] };
  const next = finish(state, session, mission, 'success');
  const events = [good(`event.success.${mission.textId}`, mission.params)];
  if (next.report?.levelUp) events.push(info('event.newMail'));
  return { state: next, events };
}

function tick(state: GameState, seconds: number): Step {
  if (state.paused || state.report || state.scene || seconds <= 0) return { state, events: [] };
  const next: GameState = { ...state, clock: state.clock + seconds };
  const mission = currentMission(state);
  if (!state.session || !mission) return { state: next, events: [] };

  const cover = coverOf(state);
  const { session, happened } = advance(state.session, seconds, cover);
  next.session = session;
  const events: GameEvent[] = [];
  for (const h of happened) {
    if (h.kind === 'alarm') {
      // Takibi yalnızca Gözcü görür; açık değilse oyuncu ancak yakalanınca öğrenir.
      if (state.running.includes('gozcu')) events.push(bad('event.alarm', { seconds: session.trackSeconds }));
      continue;
    }
    if (h.kind === 'soar') {
      events.push(bad('event.soar', { seconds: soarTotal(cover) }));
      continue;
    }
    if (h.kind === 'regrouped') {
      events.push(bad('event.regrouped', { seconds: windowTotal(session, cover) }));
      continue;
    }
    if (h.kind === 'reopened') {
      events.push(bad('event.reopened', { seconds: session.failoverSeconds ?? 0, layer: layerName(session.layers[session.passed]!.type) }));
      continue;
    }
    if (h.kind === 'cut') {
      events.push(h.held ? good('event.cutHeld') : bad('event.cut'));
      continue;
    }
    const { task } = h;
    if (h.kind === 'killedByEdr') {
      if (task.kind !== 'pass') continue;
      if (!appDef(task.app).stays) next.running = next.running.filter((id) => id !== task.app);
      events.push(bad('event.edr', { app: appName(task.app), seconds: session.edrSeconds ?? 0 }));
      continue;
    }
    if (task.kind === 'pass') {
      const { stays } = appDef(task.app);
      if (!stays) next.running = next.running.filter((id) => id !== task.app);
      if (session.gatesDone > 0) {
        events.push(good('event.gates', { done: session.gatesDone, total: session.layers[session.passed]!.gates, seconds: windowTotal(session, cover) }));
        continue;
      }
      events.push(good(stays ? 'event.passedStays' : 'event.passedClosed', { app: appName(task.app) }));
      if (isInside(session)) {
        next.firstInsideAt ??= next.clock;
        events.push(good('event.inside', { host: mission.host }));
      } else if (atPivot(session)) {
        next.firstInsideAt ??= next.clock;
        events.push(good('event.pivot', { hosts: mission.pivot!.hosts.join(', ') }));
      }
    } else if (task.file === mission.objectiveFile) {
      next.hasObjective = true;
      events.push(good('event.objective', { file: task.file }));
    } else {
      events.push(bad(`event.wrongFile.${mission.textId}`, { ...mission.params, file: task.file }));
      const missed = session.missed + 1;
      // İlk bölüm öğretir: ceza bir sonraki bölümde başlar.
      if (mission.chapter === 1) {
        events.push(info('event.wrongFileFree'));
        next.session = { ...session, missed };
        continue;
      }
      const trace = penaltyOf(state, balance.wrongFileTrace * missed);
      events.push(bad('event.wrongFile', { trace, next: penaltyOf(state, balance.wrongFileTrace * (missed + 1)) }));
      next.session = addTrace({ ...session, missed }, 'wrongFile', trace);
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

  const { passes } = appDef(app);
  const open = state.running.includes(app);
  let { session } = state;
  const layer = session?.layers[session.passed];
  // İkili açık kaldığı için sıradaki katmanda yeniden işe koşulabilir.
  const again = open && session !== null && !session.task && layer !== undefined && passes.includes(layer.type);
  if (open && !again) return fail('error.alreadyRunning', { app: appName(app) });
  const events: GameEvent[] = [];

  if (passes.length > 0) {
    if (!session) return fail('error.needsTarget', { app: appName(app) });
    if (session.task) return fail('error.busy');
    if (!layer) return fail('error.alreadyInside');
    if (atPivot(session)) return fail('error.jumpFirst');
    if (!passes.includes(layer.type)) {
      // Doğru uygulama yalnızca 1. bölümde adıyla söylenir; sonra katmanı okumayan iz bırakır.
      if (currentMission(state)?.chapter === 1) return fail('error.wrongApp', { layer: layerName(layer.type), app: appName(appFor(layer.type)) });
      const trace = penaltyOf(state, balance.wrongAppTrace);
      return {
        state: { ...state, session: addTrace(session, 'wrongApp', trace) },
        events: [bad('event.wrongApp', { app: appName(app), layer: layerName(layer.type), trace })],
      };
    }
  }
  const needs = appRam(app, level);
  if (!again && needs > ramFree(state)) {
    return fail('error.noRam', { app: appName(app), needs: { gb: needs }, free: { gb: ramFree(state) } });
  }
  let gates = 1;
  if (passes.length > 0 && session && layer) {
    const waf = currentMission(state)?.waf ?? null;
    const format = state.running.includes('cevirici') ? state.format : 'duz';
    if (waf && layer.type === 'kimlik' && format !== waf) {
      return {
        state: { ...state, session: addTrace(session, 'waf', balance.wafTrace) },
        events: [bad('event.waf', { app: appName(app), format: formatName(format), trace: balance.wafTrace })],
      };
    }
    if (siemLeft(session) > 0 && !state.running.includes('geciktirici')) {
      session = addTrace(session, 'siem', balance.siemTrace);
      events.push(bad('event.siem', { seconds: session.siemSeconds ?? 0, trace: balance.siemTrace }));
    }
    // Dağıtıcı, kapıları işlemcilere paylaştırır; her kapı uygulamanın ayrı bir kopyasını ister.
    const left = layer.gates - session.gatesDone;
    if (left > 1 && state.running.includes('dagitici')) {
      const wanted = Math.min(left, session.cpus);
      const fits = 1 + Math.floor((ramFree(state) - (again ? 0 : needs)) / Math.max(1, needs));
      gates = Math.max(1, Math.min(wanted, fits));
      if (gates < wanted) events.push(bad('event.fewCopies', { app: appName(app), count: gates, wanted, needs: { gb: needs } }));
    }
    session = startPass(session, app, level, gates);
  }
  return {
    state: { ...state, running: again ? state.running : [...state.running, app], session },
    events: [...events, info(`event.started.${app}`, { ram: { gb: needs * gates } }), ...(gates > 1 ? [info('event.crew', { count: gates })] : [])],
  };
}

/** Uygulamanın yeni sürümü neden yazılamaz; yazılabiliyorsa null. */
export function developProblem(state: GameState, app: AppId): GameEvent | null {
  if (state.session) return bad('error.whileConnected');
  const offer = nextVersion(state.apps, app);
  if (!offer) return bad('error.topVersion', { app: appName(app) });
  const { level, faction } = appDef(app);
  if (faction && state.apps[app] === 0) return bad('error.factionApp', { app: appName(app), faction: { key: `faction.${faction}` } });
  if (levelOf(state) < level) return bad('error.level', { app: appName(app), level });
  if (tooBig(state.machine, state.apps, app, offer.level)) {
    return bad('error.tooBig', { app: appName(app), version: `${offer.level}.0`, needs: { gb: leastRam({ ...state.apps, [app]: offer.level }) }, total: { gb: ramTotal(state.machine) } });
  }
  return offer.price > state.credits ? bad('error.credits', { price: offer.price, credits: state.credits }) : null;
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
  const { stays, passes } = appDef(app);
  if (stays && passes.length > 0 && session && mission) {
    const left = leave(state, session, mission);
    return { state: left.state, events: [closed, ...left.events] };
  }
  const cancels = session?.task?.kind === 'pass' && session.task.app === app;
  return {
    state: {
      ...state,
      running: state.running.filter((id) => id !== app),
      session: session && cancels ? { ...session, task: null, idle: 0 } : session,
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
    case 'begin':
      return { state: { ...state, name: action.name.trim().slice(0, 16) || 'sen', mode: action.mode }, events: [] };
    case 'closeReport':
      if (state.asking) return fail('error.choose');
      return { state: { ...state, report: null }, events: [] };
    case 'sceneDone':
      // Final videosunun ardından son sözler gelir.
      return { state: { ...state, scene: state.scene?.startsWith('final') ? 'son' : null }, events: [] };
    case 'choose': {
      const mission = missions.find((m) => m.id === state.asking);
      const option = mission?.choice?.find((c) => c.id === action.option);
      if (!mission || !option) return { state, events: [] };
      const chosen: GameState = { ...state, asking: null, choices: { ...state.choices, [mission.id]: option.id } };
      if (!option.faction) return { state: { ...chosen, scene: `final${option.id}` }, events: [] };
      const invited = !isInvited(state, option.faction) && isInvited(chosen, option.faction);
      return { state: chosen, events: invited ? [good('event.invited', { faction: { key: `faction.${option.faction}` } })] : [] };
    }
    case 'togglePause':
      return {
        state: { ...state, paused: !state.paused },
        events: [info(state.paused ? 'event.resumed' : 'event.paused')],
      };
  }

  if (state.scene) return { state, events: [] };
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
          ...state.running.map((id) => row(appName(id), appRam(id, state.apps[id]) + (session?.task?.kind === 'pass' && session.task.app === id ? copiesRam(state) : 0))),
          ...(state.route.length ? [row(appName('zincir'), routeRam(state.route, state.apps))] : []),
          info('event.row.free', { free: { gb: ramFree(state) }, total: { gb: ramTotal(state.machine) } }),
        ],
      };
    }
    case 'format':
      if (state.apps.cevirici === 0) return fail('error.notInstalled', { app: appName('cevirici') });
      return { state: { ...state, format: action.format }, events: [info('event.format', { format: formatName(action.format) })] };
    case 'join': {
      if (session) return fail('error.whileConnected');
      if (!isInvited(state, action.faction)) return fail('error.notInvited');
      if (state.faction === action.faction) return { state, events: [] };
      if (state.faction && !chapterStarts(state)) return fail('error.switchLater');
      return { state: { ...state, faction: action.faction, missionId: null, scanned: false }, events: [good('event.joined', { faction: { key: `faction.${action.faction}` } })] };
    }
    case 'release': {
      if (chapterNow(state) < MARKET_CHAPTER) return fail('error.marketClosed');
      const power = toolPower(state);
      if (state.listing && power <= state.listing.power) return fail('error.sameTool');
      const name = action.name.trim().slice(0, 20) || state.listing?.name || 'Kehribar';
      const version = (state.listing?.version ?? 0) + 1;
      return {
        state: { ...state, listing: { name, version, power, value: 1, earned: state.listing?.earned ?? 0 } },
        events: [good('event.released', { name, version: `${version}.0` })],
      };
    }
    case 'deliver': {
      const order = orderOf(state);
      if (!order || order.needs.some((n) => state.apps[n.app] < n.version)) return fail('error.orderNotReady');
      const reward = orderReward(order.chapter);
      return {
        state: { ...state, credits: state.credits + reward, delivered: [...state.delivered, order.chapter] },
        events: [good('event.delivered', { reward })],
      };
    }
    case 'upgrade': {
      if (session) return fail('error.whileConnected');
      const offer = nextPart(state.machine, action.part, levelOf(state));
      if (!offer) return fail(action.part === 'fiber' && caseOf(state.machine).parts.fiber.length === 0 ? 'error.noFiber' : 'error.topPart', { part: partName(action.part) });
      if (offer.blockedBy === 'level') return fail('error.caseLevel', { name: partAt(state.machine, 'kasa', offer.level).name, level: cases[offer.level - 1]!.level });
      if (offer.blockedBy) return fail('error.boardTooOld', { part: partName(action.part) });
      if (offer.price > state.credits) return fail('error.credits', { price: offer.price, credits: state.credits });
      return {
        state: {
          ...state,
          credits: state.credits - offer.price,
          machine: action.part === 'kasa' ? newMachine(offer.level) : { ...state.machine, [action.part]: offer.level },
        },
        events: [
          good(action.part === 'kasa' ? 'event.newCase' : 'event.upgraded', {
            part: partName(action.part), name: partAt(state.machine, action.part, offer.level).name, price: offer.price, trade: offer.trade,
          }),
        ],
      };
    }
    case 'develop': {
      const problem = developProblem(state, action.app);
      if (problem) return { state, events: [problem] };
      const offer = nextVersion(state.apps, action.app)!;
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
      const proxy = hopsOf(state).find((p) => p.id === action.proxy);
      if (!proxy) return fail('error.noProxy', { proxy: action.proxy });
      if (session) return fail('error.routeWhileConnected');
      if (state.apps.zincir === 0) return fail('error.notInstalled', { app: appName('zincir') });
      if (proxy.burned) return fail('error.proxyBurned', { proxy: proxy.name });
      const on = state.route.includes(proxy.id);
      const route = on ? state.route.filter((id) => id !== proxy.id) : [...state.route, proxy.id];
      if (route.length > balance.maxHops) return fail('error.tooManyHops', { max: balance.maxHops });
      const needs = appRam('zincir', state.apps.zincir);
      if (!on && needs > ramFree(state)) {
        return fail('error.noRam', { app: appName('zincir'), needs: { gb: needs }, free: { gb: ramFree(state) } });
      }
      return {
        state: { ...state, route },
        events: [info(on ? 'event.hopRemoved' : 'event.hopAdded', { proxy: proxy.name, seconds: trackSeconds(routeOf({ ...state, route })) })],
      };
    }
    case 'buyProxy': {
      const problem = buyProblem(state, action.kind);
      if (problem) return { state, events: [problem] };
      const { id } = slots.find((s) => !state.bought[s.id])!;
      const price = proxyPrice(state, action.kind);
      return {
        state: { ...state, credits: state.credits - price, bought: { ...state.bought, [id]: action.kind } },
        events: [good('event.proxyBought', { proxy: { key: `proxy.${id}` }, price })],
      };
    }
    case 'accept': {
      if (session) return fail('error.alreadyConnected');
      const mission = openMissions(state).find((m) => m.id === action.mission);
      if (!mission) return fail('error.noMission');
      const again = state.missionId === mission.id;
      return {
        // Her yeni iş yeni bir rota ister.
        state: { ...state, missionId: mission.id, scanned: false, fails: 0, hints: [], renewed: [], ...(again ? {} : { route: [] }) },
        events: [good('event.accepted', { host: mission.host }), ...(!again && state.route.length ? [info('event.routeCleared')] : [])],
      };
    }
  }

  const mission = currentMission(state);
  if (!mission) return fail('error.noMission');

  switch (action.type) {
    case 'renew': {
      if (session) return fail('error.whileConnected');
      if (!mission.bekci || !state.lastApps.includes(action.app)) return fail('error.notKnown', { app: appName(action.app) });
      if (state.renewed.includes(action.app)) return { state, events: [] };
      if (state.renewed.length >= balance.renewals) return fail('error.noRenewals', { max: balance.renewals });
      const renewed = [...state.renewed, action.app];
      return { state: { ...state, renewed }, events: [good('event.renewed', { app: appName(action.app), left: balance.renewals - renewed.length })] };
    }
    case 'hint':
      return { state, events: state.hints.length ? state.hints : [info('event.noHint')] };
    case 'scan':
      return {
        state: { ...state, scanned: true },
        events: [
          info('event.scanned', { host: mission.host, address: mission.address }),
          info('event.row.scanHead'),
          ...mission.layers.map((l) =>
            info(l.gates > 1 ? 'event.row.scanGates' : 'event.row.scan', { port: l.port, layer: layerName(l.type), level: l.level, ...(l.gates > 1 && { gates: l.gates }) }),
          ),
          ...(mission.edrSeconds ? [bad('event.row.edr', { seconds: mission.edrSeconds })] : []),
          ...(mission.alarmAt ? [bad('event.row.track', { alarm: mission.alarmAt })] : []),
          ...(mission.waf ? formats.filter((f) => f !== mission.waf).map((f) => bad('event.row.waf', { format: formatName(f) })) : []),
          ...(mission.siemSeconds ? [bad('event.row.siem', { seconds: mission.siemSeconds })] : []),
          ...(mission.soarAt ? [bad('event.row.soar', { limit: mission.soarAt })] : []),
          ...(mission.windowSeconds ? [bad('event.row.cluster', { seconds: mission.windowSeconds })] : []),
          ...(mission.failoverSeconds ? [bad('event.row.failover', { seconds: mission.failoverSeconds })] : []),
          ...(mission.cutAt ? [bad('event.row.cutter', { limit: mission.cutAt })] : []),
          ...(mission.pivot ? [info('event.row.pivot', { at: mission.pivot.at })] : []),
          ...knownApps(state, mission).map((id) => bad('event.row.bekci', { app: appName(id) })),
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
            monitoring: chapterOf(mission).monitoring * balance.modes[state.mode],
            traceLimit: Math.min(mission.traceLimit, balance.traceMax),
            edrSeconds: mission.edrSeconds,
            alarmAt: mission.alarmAt,
            siemSeconds: mission.siemSeconds,
            soarAt: mission.soarAt,
            pivotAt: mission.pivot?.at ?? null,
            known: knownApps(state, mission),
            trackSeconds: trackSeconds(routeOf(state)),
            windowSeconds: mission.windowSeconds,
            failoverSeconds: mission.failoverSeconds,
            cutAt: mission.cutAt,
            speed: cpuSpeed(state.machine),
            cpus: cpuCount(state.machine),
            fiber: onFiber(state.machine),
            mbps: routeMbps(state.machine, routeOf(state)),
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
  const front = atPivot(session) ? mission.pivot : null;
  if (action.type === 'jump') {
    if (!front) return fail('error.noJump');
    if (!front.hosts.includes(action.host)) return fail('error.noHost', { host: action.host, hosts: front.hosts.join(', ') });
    if (action.host !== front.target) {
      return {
        state: { ...state, session: addTrace(session, 'hop', balance.hopTrace) },
        events: [bad('event.wrongHost', { host: action.host, trace: balance.hopTrace })],
      };
    }
    const next = session.layers[session.passed]!;
    return { state: { ...state, session: { ...session, hopped: true, idle: 0 } }, events: [good('event.jumped', { host: action.host, layer: layerName(next.type) })] };
  }
  if (!isInside(session) && !front) return fail('error.notInside');
  const files = front?.files ?? mission.files;

  switch (action.type) {
    case 'list':
      return {
        state,
        events: files.map((f) =>
          f.name === mission.trapFile && state.running.includes('dedektor')
            ? bad('event.row.trap', { file: f.name })
            : info('event.row.file', { file: f.name, size: { gb: f.sizeMb } }),
        ),
      };
    case 'read': {
      const file = files.find((f) => f.name === action.file);
      if (!file) return fail('error.noFile', { file: action.file });
      if (file.name === mission.trapFile) return spring(state, session, file.name);
      return { state, events: [info(file.text, file.params)] };
    }
    case 'download': {
      const file = files.find((f) => f.name === action.file);
      if (!file) return fail('error.noFile', { file: action.file });
      if (front) return fail('error.frontOnly');
      if (session.task) return fail('error.busy');
      if (file.name === mission.trapFile) return spring(state, session, file.name);
      return {
        state: { ...state, session: startDownload(session, file.name, file.sizeMb) },
        events: [info('event.downloading', { file: file.name, speed: { mbps: session.mbps } })],
      };
    }
  }
}

export type NextStep =
  | 'mail' | 'scan' | 'connect' | 'wait' | 'pass' | 'memory' | 'search' | 'leave'
  | 'develop' | 'missing' | 'tracked' | 'jump' | 'siem' | 'soar' | 'encode' | 'renew' | 'gates' | 'route';

/** Ekrandaki "sıradaki iş" satırı. Çözümü değil, yapılacak işin türünü söyler. */
export function nextStep(state: GameState): NextStep {
  const { session: s } = state;
  if (!state.missionId) return 'mail';
  if (!s) {
    if (!state.scanned) return 'scan';
    const lacks = currentMission(state)?.layers.some((l) => state.apps[appFor(l.type)] === 0);
    if (lacks) return 'develop';
    const mission = currentMission(state);
    if (mission?.waf && (!state.running.includes('cevirici') || state.format !== mission.waf)) return 'encode';
    if (mission?.alarmAt && state.apps.zincir > 0 && state.route.length === 0) return 'route';
    return knownApps(state, mission).length > 0 && state.renewed.length < balance.renewals ? 'renew' : 'connect';
  }
  if (s.soar !== null && !state.hasObjective) return 'soar';
  if (s.tracked !== null && state.running.includes('gozcu')) return state.hasObjective ? 'leave' : 'tracked';
  if (s.task) return 'wait';
  if (atPivot(s)) return 'jump';
  if (siemLeft(s) > 0 && !isInside(s) && !state.running.includes('geciktirici')) return 'siem';
  const layer = s.layers[s.passed];
  if (layer) {
    const app = state.running.find((id) => appDef(id).passes.includes(layer.type)) ?? appFor(layer.type);
    if (state.running.includes(app)) return s.gatesDone > 0 ? 'gates' : 'pass';
    if (state.apps[app] === 0) return 'missing';
    if (appRam(app, state.apps[app]) > ramFree(state)) return 'memory';
    return s.gatesDone > 0 ? 'gates' : 'pass';
  }
  return state.hasObjective ? 'leave' : 'search';
}

