import { balance, type AppId, type Layer } from './content';
import { downloadDuration, passDuration } from './rules';

export type Task =
  | { kind: 'pass'; app: AppId; remaining: number; total: number }
  | { kind: 'download'; file: string; sizeMb: number; remaining: number; total: number };

export type TraceSource = AppId | 'download' | 'time';

/** Tek bir bağlantı. Zaman yalnızca `advance` ile ilerler. */
export type Session = {
  layers: Layer[];
  monitoring: number;
  traceLimit: number;
  /** Makineden gelir ve bağlantı boyunca değişmez. */
  speed: number;
  mbps: number;
  passed: number;
  elapsed: number;
  task: Task | null;
  trace: Partial<Record<TraceSource, number>>;
  caught: boolean;
};

const EPSILON = 1e-9;

export function openSession(input: Pick<Session, 'layers' | 'monitoring' | 'traceLimit' | 'speed' | 'mbps'>): Session {
  return { ...input, passed: 0, elapsed: 0, task: null, trace: {}, caught: false };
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
export function traceRate(s: Session, silenced: boolean): { passive: number; active: number } {
  const noise = s.task ? (s.task.kind === 'pass' ? 1 : balance.downloadNoise) * (silenced ? balance.silencerNoise : 1) : 0;
  return { passive: balance.passiveTracePerSecond * s.monitoring, active: noise * s.monitoring };
}

/**
 * Bağlantıyı `seconds` kadar ilerletir. Süre, işin bittiği ve izin dolduğu anlarda
 * bölünür; bu yüzden sonuç, kaç parça hâlinde ilerletildiğine bağlı değildir.
 */
export function advance(start: Session, seconds: number, silenced = false): { session: Session; finished: Task[] } {
  let s = start;
  let left = seconds;
  const finished: Task[] = [];

  while (left > EPSILON && !s.caught) {
    const task = s.task;
    const { passive, active } = traceRate(s, silenced);
    const untilCaught = Math.max(0, s.traceLimit - traceOf(s)) / (passive + active);
    const step = Math.min(left, task?.remaining ?? Infinity, untilCaught);

    const trace = { ...s.trace, time: (s.trace.time ?? 0) + passive * step };
    if (task) {
      const source = task.kind === 'pass' ? task.app : 'download';
      trace[source] = (trace[source] ?? 0) + active * step;
    }
    s = { ...s, trace, elapsed: s.elapsed + step, task: task && { ...task, remaining: task.remaining - step } };
    left -= step;

    if (untilCaught - step <= EPSILON) {
      s = { ...s, caught: true, task: null };
    } else if (task && task.remaining - step <= EPSILON) {
      finished.push(task);
      s = { ...s, task: null, passed: s.passed + (task.kind === 'pass' ? 1 : 0) };
    }
  }
  return { session: s, finished };
}
