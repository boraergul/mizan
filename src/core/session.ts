import { balance, type Layer, type ModuleId, type OwnedModule } from './content';
import { layerPassedBy, moduleNoise, passDuration } from './rules';

export type Task =
  | { kind: 'pass'; module: ModuleId; remaining: number; total: number }
  | { kind: 'download'; file: string; remaining: number; total: number };

/** Tek bir bağlantı. Zaman yalnızca `advance` ile ilerler. */
export type Session = {
  layers: Layer[];
  tool: OwnedModule[];
  monitoring: number;
  traceLimit: number;
  passed: number;
  elapsed: number;
  task: Task | null;
  traceByModule: Partial<Record<ModuleId, number>>;
  traceByTime: number;
  caught: boolean;
};

export type SessionInput = Pick<Session, 'layers' | 'tool' | 'monitoring' | 'traceLimit'>;

const EPSILON = 1e-9;

export function openSession(input: SessionInput): Session {
  return { ...input, passed: 0, elapsed: 0, task: null, traceByModule: {}, traceByTime: 0, caught: false };
}

export function traceOf(s: Session): number {
  return Object.values(s.traceByModule).reduce((sum, v) => sum + v, s.traceByTime);
}

export function isInside(s: Session): boolean {
  return s.passed >= s.layers.length;
}

export type StartError = 'busy' | 'alreadyInside' | 'notInTool' | 'wrongModule';

export function startPass(s: Session, id: ModuleId): Session | StartError {
  if (s.task) return 'busy';
  const layer = s.layers[s.passed];
  if (!layer) return 'alreadyInside';
  const module = s.tool.find((m) => m.id === id);
  if (!module) return 'notInTool';
  if (layerPassedBy(id) !== layer.type) return 'wrongModule';
  const total = passDuration(layer, module);
  return { ...s, task: { kind: 'pass', module: id, remaining: total, total } };
}

export function startDownload(s: Session, file: string): Session {
  const total = balance.downloadSeconds;
  return { ...s, task: { kind: 'download', file, remaining: total, total } };
}

/**
 * Bağlantıyı `seconds` kadar ilerletir. Süre, işin bittiği ve izin dolduğu anlarda
 * bölünür; bu yüzden sonuç, kaç parça hâlinde ilerletildiğine bağlı değildir.
 */
export function advance(start: Session, seconds: number): { session: Session; finished: Task[] } {
  let s = start;
  let left = seconds;
  const finished: Task[] = [];

  while (left > EPSILON && !s.caught) {
    const task = s.task;
    const module = task?.kind === 'pass' ? s.tool.find((m) => m.id === task.module) : undefined;
    const passive = balance.passiveTracePerSecond * s.monitoring;
    const active = module ? s.monitoring * moduleNoise(module, s.tool) : 0;
    const untilCaught = Math.max(0, s.traceLimit - traceOf(s)) / (passive + active);
    const step = Math.min(left, task?.remaining ?? Infinity, untilCaught);

    s = {
      ...s,
      elapsed: s.elapsed + step,
      traceByTime: s.traceByTime + passive * step,
      traceByModule: module
        ? { ...s.traceByModule, [module.id]: (s.traceByModule[module.id] ?? 0) + active * step }
        : s.traceByModule,
      task: task ? { ...task, remaining: task.remaining - step } : null,
    };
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
