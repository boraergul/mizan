import { appDef, balance, type AppId, type Layer } from './content';
import { crewNoise, crewSpeed, downloadDuration, passDuration } from './rules';

export type Task =
  | { kind: 'pass'; app: AppId; /** Aynı anda geçilen kapı sayısı. */ gates: number; remaining: number; total: number }
  | { kind: 'download'; file: string; sizeMb: number; remaining: number; total: number };

export type TraceSource = AppId | 'download' | 'time' | 'edr' | 'trap' | 'siem' | 'waf' | 'hop' | 'wrongApp' | 'wrongFile';

/** Bağlantı boyunca değişmeyen değerler: hedeften, makineden ve proxy zincirinden gelir. */
export type Setup = {
  layers: Layer[];
  monitoring: number;
  traceLimit: number;
  edrSeconds: number | null;
  alarmAt: number | null;
  siemSeconds: number | null;
  soarAt: number | null;
  /** Bu katmandan sonra ara makinede durulur. */
  pivotAt: number | null;
  /** Bekçi'nin tanıdığı uygulamalar. */
  known: AppId[];
  windowSeconds: number | null;
  failoverSeconds: number | null;
  cutAt: number | null;
  /** Tek işlemcinin hızı ve işlemci sayısı. */
  speed: number;
  cpus: number;
  mbps: number;
  /** Fiberden iner; daha hızlı ama daha gürültülüdür. */
  fiber: boolean;
  trackSeconds: number;
};

/** Tek bir bağlantı. Zaman yalnızca `advance` ile ilerler. */
export type Session = Setup & {
  passed: number;
  /** Sıradaki katmanın geçilen kapıları ve ilkinin geçilmesinden beri geçen süre. */
  gatesDone: number;
  gateAge: number;
  /** İki katman arasında boş geçen süre; yedek düğüm buna bakar. */
  idle: number;
  /** Hat kesici devreye girdi. */
  cut: boolean;
  /** Süre dolduğu için kapanan kapılar ve katmanlar; tüyolar için sayılır. */
  regrouped: number;
  reopened: number;
  /** İndirilen yanlış dosya sayısı; her biri öncekinden çok iz bırakır. */
  missed: number;
  /** Ara makineden doğru makineye atlandı. */
  hopped: boolean;
  elapsed: number;
  /** Son katmanın geçildiği an; SIEM buna bakar. */
  lastPass: number | null;
  task: Task | null;
  trace: Partial<Record<TraceSource, number>>;
  /** Takip başladıysa kaç saniyedir sürüyor. */
  tracked: number | null;
  /** SOAR'ın geri sayımı başladıysa kaç saniyedir sürüyor. */
  soar: number | null;
  /** Bu bağlantıda çalışan geçiş uygulamaları. */
  used: AppId[];
  caught: 'trace' | 'track' | 'soar' | null;
};

/** Açık yardımcı uygulamaların etkisi. */
export type Cover = { silenced?: boolean; cloaked?: boolean; whispering?: boolean; stalling?: boolean; synced?: boolean; doubled?: boolean };
export type Happening = { kind: 'finished' | 'killedByEdr'; task: Task } | { kind: 'alarm' } | { kind: 'soar' }
  | { kind: 'regrouped' } | { kind: 'reopened' } | { kind: 'cut'; held: boolean };

const EPSILON = 1e-9;

export function openSession(setup: Setup): Session {
  return {
    ...setup, passed: 0, gatesDone: 0, gateAge: 0, idle: 0, cut: false, regrouped: 0, reopened: 0, missed: 0, hopped: false, elapsed: 0, lastPass: null, task: null, trace: {}, tracked: null, soar: null, used: [], caught: null,
  };
}

export function traceOf(s: Session): number {
  return Object.values(s.trace).reduce((sum, v) => sum + v, 0);
}

export const isInside = (s: Session): boolean => s.passed >= s.layers.length;
/** Ara makinede: dosyaları okunur, sonraki katmanlar için içerideki makineye atlamak gerekir. */
export const atPivot = (s: Session): boolean => s.pivotAt === s.passed && !s.hopped;

export const addTrace = (s: Session, source: TraceSource, amount: number): Session => ({
  ...s,
  trace: { ...s.trace, [source]: (s.trace[source] ?? 0) + amount },
});

/** SIEM'in son geçişi unutmasına kalan süre; 0 ise yeni geçiş güvenlidir. */
/** SIEM iki ayrı katmanı birleştirir; aynı katmanın kapıları arasında beklemek gerekmez. */
export const siemLeft = (s: Session): number =>
  s.siemSeconds === null || s.lastPass === null || s.gatesDone > 0 ? 0 : Math.max(0, s.siemSeconds - (s.elapsed - s.lastPass));

export const soarTotal = (cover: Cover): number => (cover.stalling ? balance.stallSeconds : balance.soarSeconds);

export const windowTotal = (s: Session, cover: Cover): number => (s.windowSeconds ?? Infinity) * (cover.synced ? balance.syncStretch : 1);
/** Geçilen kapıların yeniden kapanmasına kalan süre. */
export const windowLeft = (s: Session, cover: Cover): number => (s.gatesDone > 0 ? Math.max(0, windowTotal(s, cover) - s.gateAge) : Infinity);
/** Son katmanın yeniden kapanmasına kalan süre; iş çalışırken ve ara makinede sayaç durur. */
export const failoverLeft = (s: Session): number =>
  s.failoverSeconds === null || s.task || s.passed === 0 || isInside(s) || atPivot(s) ? Infinity : Math.max(0, s.failoverSeconds - s.idle);

/** `gates` kapı birlikte geçilirken işlemciler aralarında bölüşülür. */
export function startPass(s: Session, app: AppId, level: number, gates = 1): Session {
  const layer = s.layers[s.passed];
  if (!layer) throw new Error('Geçilecek katman yok');
  const total = passDuration(layer, level - appDef(app).behind, s.speed * crewSpeed(Math.max(1, s.cpus / gates)));
  return { ...s, idle: 0, used: s.used.includes(app) ? s.used : [...s.used, app], task: { kind: 'pass', app, gates, remaining: total, total } };
}

export function startDownload(s: Session, file: string, sizeMb: number): Session {
  const total = downloadDuration(sizeMb, s.mbps);
  return { ...s, task: { kind: 'download', file, sizeMb, remaining: total, total } };
}

/** O anda saniyede eklenen iz: geçen süreden ve çalışan işten gelen pay. */
export function traceRate(s: Session, cover: Cover = {}): { passive: number; active: number } {
  let noise = 0;
  if (s.task?.kind === 'pass') noise = appDef(s.task.app).noise * crewNoise(s.task.gates) * (s.known.includes(s.task.app) ? balance.bekciNoise : 1);
  else if (s.task) noise = s.fiber && !s.cut ? balance.fiberNoise : balance.downloadNoise;
  if (cover.silenced) noise *= balance.silencerNoise;
  return {
    passive: balance.passiveTracePerSecond * s.monitoring * (cover.whispering ? balance.whisper : 1),
    active: noise * s.monitoring,
  };
}

/** EDR hedefin içinde çalışır; güvenlik duvarının önündeki Tünel'i görmez. */
function untilEdr(s: Session, cloaked: boolean): number {
  if (!s.edrSeconds || cloaked || s.task?.kind !== 'pass' || s.passed === 0) return Infinity;
  return Math.max(0, s.edrSeconds - (s.task.total - s.task.remaining));
}

/**
 * Bağlantıyı `seconds` kadar ilerletir. Süre; işin bittiği, EDR'nin müdahale ettiği, takibin ya da
 * SOAR'ın başladığı ve oyuncunun yakalandığı anlarda bölünür. Bu yüzden sonuç, kaç parça hâlinde
 * ilerletildiğine bağlı değildir.
 */
export function advance(start: Session, seconds: number, cover: Cover = {}): { session: Session; happened: Happening[] } {
  let s = start;
  let left = seconds;
  const happened: Happening[] = [];

  while (left > EPSILON && !s.caught) {
    const task = s.task;
    const { passive, active } = traceRate(s, cover);
    const until = (goal: number) => Math.max(0, goal - traceOf(s)) / (passive + active);
    const untilCaught = until(s.traceLimit);
    const untilAlarm = s.alarmAt !== null && s.tracked === null ? until(s.alarmAt) : Infinity;
    const untilTracked = s.tracked === null ? Infinity : s.trackSeconds - s.tracked;
    const untilSoar = s.soarAt !== null && s.soar === null ? until(s.soarAt) : Infinity;
    const untilCut = s.soar === null ? Infinity : Math.max(0, soarTotal(cover) - s.soar);
    const untilKilled = untilEdr(s, cover.cloaked ?? false);
    const untilWindow = windowLeft(s, cover);
    const untilFailover = failoverLeft(s);
    const untilLineCut = s.cutAt !== null && !s.cut ? until(s.cutAt) : Infinity;
    const step = Math.min(untilWindow, untilFailover, untilLineCut, left, task?.remaining ?? Infinity, untilCaught, untilAlarm, untilTracked, untilSoar, untilCut, untilKilled);

    const trace = { ...s.trace, time: (s.trace.time ?? 0) + passive * step };
    if (task) {
      const source = task.kind === 'pass' ? task.app : 'download';
      trace[source] = (trace[source] ?? 0) + active * step;
    }
    s = {
      ...s,
      trace,
      elapsed: s.elapsed + step,
      tracked: s.tracked === null ? null : s.tracked + step,
      soar: s.soar === null ? null : s.soar + step,
      gateAge: s.gatesDone > 0 ? s.gateAge + step : 0,
      idle: untilFailover === Infinity ? s.idle : s.idle + step,
      task: task && { ...task, remaining: task.remaining - step },
    };
    left -= step;

    if (untilCaught - step <= EPSILON) {
      s = { ...s, caught: 'trace', task: null };
    } else if (untilTracked - step <= EPSILON) {
      s = { ...s, caught: 'track', task: null };
    } else if (untilCut - step <= EPSILON) {
      s = { ...s, caught: 'soar', task: null };
    } else if (task && task.remaining - step <= EPSILON) {
      happened.push({ kind: 'finished', task });
      s = { ...s, task: null };
      if (task.kind === 'pass') {
        const gatesDone = s.gatesDone + task.gates;
        const open = gatesDone >= s.layers[s.passed]!.gates;
        s = { ...s, lastPass: s.elapsed, idle: 0, passed: open ? s.passed + 1 : s.passed, gatesDone: open ? 0 : gatesDone };
        if (open) s = { ...s, gateAge: 0 };
      }
    } else if (task && untilKilled - step <= EPSILON) {
      happened.push({ kind: 'killedByEdr', task });
      s = addTrace({ ...s, task: null, idle: 0 }, 'edr', balance.edrTrace);
    }
    // Aynı anda biten kapı süreyi yener: yalnızca hâlâ açık bekleyen kapılar kapanır.
    if (!s.caught && s.gatesDone > 0 && windowLeft(s, cover) <= EPSILON) {
      happened.push({ kind: 'regrouped' });
      s = { ...s, gatesDone: 0, gateAge: 0, regrouped: s.regrouped + 1 };
    }
    if (!s.caught && failoverLeft(s) <= EPSILON) {
      happened.push({ kind: 'reopened' });
      s = { ...s, passed: s.passed - 1, gatesDone: 0, gateAge: 0, idle: 0, reopened: s.reopened + 1 };
    }
    if (!s.caught && untilLineCut - step <= EPSILON) {
      const held = cover.doubled ?? false;
      happened.push({ kind: 'cut', held });
      s = { ...s, cut: !held, cutAt: null };
      if (!held) {
        const slower = balance.cutSpeed;
        s = { ...s, mbps: s.mbps * slower, task: s.task?.kind === 'download' ? { ...s.task, remaining: s.task.remaining / slower, total: s.task.total / slower } : s.task };
      }
    }
    if (!s.caught && untilAlarm - step <= EPSILON) {
      happened.push({ kind: 'alarm' });
      s = { ...s, tracked: 0 };
    }
    if (!s.caught && untilSoar - step <= EPSILON) {
      happened.push({ kind: 'soar' });
      s = { ...s, soar: 0 };
    }
  }
  return { session: s, happened };
}
