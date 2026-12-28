import { balance, type AppId, type Layer } from './content';
import { downloadDuration, passDuration } from './rules';

export type Task =
  | { kind: 'pass'; app: AppId; remaining: number; total: number }
  | { kind: 'download'; file: string; sizeMb: number; remaining: number; total: number };

export type TraceSource = AppId | 'download' | 'time' | 'edr' | 'trap';

/** Bağlantı boyunca değişmeyen değerler: hedeften, makineden ve proxy zincirinden gelir. */
export type Setup = {
  layers: Layer[];
  monitoring: number;
  traceLimit: number;
  edrSeconds: number | null;
  alarmAt: number | null;
  speed: number;
  mbps: number;
  trackSeconds: number;
};

/** Tek bir bağlantı. Zaman yalnızca `advance` ile ilerler. */
export type Session = Setup & {
  passed: number;
  elapsed: number;
  task: Task | null;
  trace: Partial<Record<TraceSource, number>>;
  /** Takip başladıysa kaç saniyedir sürüyor. */
  tracked: number | null;
  caught: 'trace' | 'track' | null;
};

/** Açık yardımcı uygulamaların etkisi. */
export type Cover = { silenced?: boolean; cloaked?: boolean };
export type Happening = { kind: 'finished' | 'killedByEdr'; task: Task } | { kind: 'alarm' };

const EPSILON = 1e-9;

export function openSession(setup: Setup): Session {
  return { ...setup, passed: 0, elapsed: 0, task: null, trace: {}, tracked: null, caught: null };
}

export function traceOf(s: Session): number {
  return Object.values(s.trace).reduce((sum, v) => sum + v, 0);
}

export function isInside(s: Session): boolean {
  return s.passed >= s.layers.length;
}

export function startPass(s: Session, app: AppId, level: number): Session {
  const layer = s.layers[s.passed];
  if (!layer) throw new Error('Geçilecek katman yok');
  const total = passDuration(layer, level, s.speed);
  return { ...s, task: { kind: 'pass', app, remaining: total, total } };
}

export function startDownload(s: Session, file: string, sizeMb: number): Session {
  const total = downloadDuration(sizeMb, s.mbps);
  return { ...s, task: { kind: 'download', file, sizeMb, remaining: total, total } };
}

/** O anda saniyede eklenen iz: geçen süreden ve çalışan işten gelen pay. */
export function traceRate(s: Session, silenced = false): { passive: number; active: number } {
  const noise = s.task ? (s.task.kind === 'pass' ? 1 : balance.downloadNoise) * (silenced ? balance.silencerNoise : 1) : 0;
  return { passive: balance.passiveTracePerSecond * s.monitoring, active: noise * s.monitoring };
}

/** EDR hedefin içinde çalışır; güvenlik duvarının önündeki Tünel'i görmez. */
function untilEdr(s: Session, cloaked: boolean): number {
  if (!s.edrSeconds || cloaked || s.task?.kind !== 'pass' || s.passed === 0) return Infinity;
  return Math.max(0, s.edrSeconds - (s.task.total - s.task.remaining));
}

/**
 * Bağlantıyı `seconds` kadar ilerletir. Süre; işin bittiği, EDR'nin müdahale ettiği, takibin
 * başladığı ve oyuncunun yakalandığı anlarda bölünür. Bu yüzden sonuç, kaç parça hâlinde
 * ilerletildiğine bağlı değildir.
 */
export function advance(start: Session, seconds: number, cover: Cover = {}): { session: Session; happened: Happening[] } {
  let s = start;
  let left = seconds;
  const happened: Happening[] = [];

  while (left > EPSILON && !s.caught) {
    const task = s.task;
    const { passive, active } = traceRate(s, cover.silenced);
    const until = (goal: number) => Math.max(0, goal - traceOf(s)) / (passive + active);
    const untilCaught = until(s.traceLimit);
    const untilAlarm = s.alarmAt !== null && s.tracked === null ? until(s.alarmAt) : Infinity;
    const untilTracked = s.tracked === null ? Infinity : s.trackSeconds - s.tracked;
    const untilKilled = untilEdr(s, cover.cloaked ?? false);
    const step = Math.min(left, task?.remaining ?? Infinity, untilCaught, untilAlarm, untilTracked, untilKilled);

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
      task: task && { ...task, remaining: task.remaining - step },
    };
    left -= step;

    if (untilCaught - step <= EPSILON) {
      s = { ...s, caught: 'trace', task: null };
    } else if (untilTracked - step <= EPSILON) {
      s = { ...s, caught: 'track', task: null };
    } else if (task && task.remaining - step <= EPSILON) {
      happened.push({ kind: 'finished', task });
      s = { ...s, task: null, passed: s.passed + (task.kind === 'pass' ? 1 : 0) };
    } else if (task && untilKilled - step <= EPSILON) {
      happened.push({ kind: 'killedByEdr', task });
      s = { ...s, task: null, trace: { ...s.trace, edr: (s.trace.edr ?? 0) + balance.edrTrace } };
    }
    if (!s.caught && untilAlarm - step <= EPSILON) {
      happened.push({ kind: 'alarm' });
      s = { ...s, tracked: 0 };
    }
  }
  return { session: s, happened };
}
