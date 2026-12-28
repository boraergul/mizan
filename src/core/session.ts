import { appDef, balance, type AppId, type Layer } from './content';
import { downloadDuration, passDuration } from './rules';

export type Task =
  | { kind: 'pass'; app: AppId; remaining: number; total: number }
  | { kind: 'download'; file: string; sizeMb: number; remaining: number; total: number };

export type TraceSource = AppId | 'download' | 'time' | 'edr' | 'trap' | 'siem' | 'waf' | 'hop';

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
  speed: number;
  mbps: number;
  trackSeconds: number;
};

/** Tek bir bağlantı. Zaman yalnızca `advance` ile ilerler. */
export type Session = Setup & {
  passed: number;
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
export type Cover = { silenced?: boolean; cloaked?: boolean; whispering?: boolean; stalling?: boolean };
export type Happening = { kind: 'finished' | 'killedByEdr'; task: Task } | { kind: 'alarm' } | { kind: 'soar' };

const EPSILON = 1e-9;

export function openSession(setup: Setup): Session {
  return {
    ...setup, passed: 0, hopped: false, elapsed: 0, lastPass: null, task: null, trace: {}, tracked: null, soar: null, used: [], caught: null,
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
export const siemLeft = (s: Session): number =>
  s.siemSeconds === null || s.lastPass === null ? 0 : Math.max(0, s.siemSeconds - (s.elapsed - s.lastPass));

export const soarTotal = (cover: Cover): number => (cover.stalling ? balance.stallSeconds : balance.soarSeconds);

export function startPass(s: Session, app: AppId, level: number): Session {
  const layer = s.layers[s.passed];
  if (!layer) throw new Error('Geçilecek katman yok');
  const total = passDuration(layer, level - appDef(app).behind, s.speed);
  return { ...s, used: s.used.includes(app) ? s.used : [...s.used, app], task: { kind: 'pass', app, remaining: total, total } };
}

export function startDownload(s: Session, file: string, sizeMb: number): Session {
  const total = downloadDuration(sizeMb, s.mbps);
  return { ...s, task: { kind: 'download', file, sizeMb, remaining: total, total } };
}

/** O anda saniyede eklenen iz: geçen süreden ve çalışan işten gelen pay. */
export function traceRate(s: Session, cover: Cover = {}): { passive: number; active: number } {
  let noise = 0;
  if (s.task?.kind === 'pass') noise = appDef(s.task.app).noise * (s.known.includes(s.task.app) ? balance.bekciNoise : 1);
  else if (s.task) noise = balance.downloadNoise;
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
    const step = Math.min(left, task?.remaining ?? Infinity, untilCaught, untilAlarm, untilTracked, untilSoar, untilCut, untilKilled);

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
      s = { ...s, task: null, ...(task.kind === 'pass' && { passed: s.passed + 1, lastPass: s.elapsed }) };
    } else if (task && untilKilled - step <= EPSILON) {
      happened.push({ kind: 'killedByEdr', task });
      s = addTrace({ ...s, task: null }, 'edr', balance.edrTrace);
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
