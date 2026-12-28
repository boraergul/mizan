import { appDef, balance, type AppId, type Mission } from './content';
import type { GameEvent, GameState } from './game';
import { appFor, nextPart, nextVersion } from './rules';
import { traceOf, type Session } from './session';

/**
 * Yakalanan oyuncuya nedenini ve çaresini söyler; en önemlisi başta gelir.
 * Aynı işte her yakalanmada bir tüyo daha açılır, üçüncüde çözüm yolu da eklenir.
 */
export function hintsFor(state: GameState, session: Session, mission: Mission, level: number, fails: number): GameEvent[] {
  const found: GameEvent[] = [];
  const add = (key: string, params?: GameEvent['params']) => found.push({ key: `hint.${key}`, tone: 'info', params });
  const name = (id: AppId) => ({ key: `app.${id}` });
  const has = (id: AppId) => state.apps[id] > 0;
  const on = (id: AppId) => state.running.includes(id);
  /** Uygulama yazılmadıysa yazmasını, kapalıysa açmasını söyler. */
  const use = (id: AppId, why: string) => {
    if (level < appDef(id).level || on(id)) return;
    add(why, { app: name(id), how: { key: has(id) ? 'hint.how.run' : 'hint.how.write' } });
  };
  const total = traceOf(session);
  const { trace } = session;
  const active = total - (trace.time ?? 0) - (trace.trap ?? 0) - (trace.edr ?? 0);

  if (session.caught === 'track') {
    if (!has('zincir')) add('chainWrite');
    else if (state.route.length < 3) add('chainLonger', { count: state.route.length });
    use('gozcu', 'watcher');
  }
  if (trace.trap) {
    add('trap', { file: mission.trapFile ?? '' });
    use('dedektor', 'detector');
  }
  if (trace.edr) use('kilif', 'cloak');
  if (active > total * 0.4) {
    use('susturucu', 'silencer');
    for (const layer of mission.layers) {
      const app = appFor(layer.type);
      if (has(app) && state.apps[app] < layer.level && nextVersion(state.apps, app)) {
        add('version', { app: name(app), level: layer.level });
        break;
      }
    }
  }
  if ((trace.time ?? 0) > total * 0.3) add('time');
  if ((trace.download ?? 0) > (balance.downloadNoise * session.monitoring * 30)) add('download');
  if (active > total * 0.4 && nextPart(state.machine, 'islemci')) add('cpu');
  if (session.passed < session.layers.length) add('prepare');
  if (found.length === 0) add('time');

  const shown = found.slice(0, fails);
  if (fails >= 3) {
    shown.push({
      key: mission.layers.length > 2 ? 'hint.path3' : 'hint.path2',
      tone: 'info',
      params: {
        ...Object.fromEntries(mission.layers.map((l, i) => [`app${i + 1}`, name(appFor(l.type))])),
        file: mission.clueFile,
      },
    });
  }
  return shown;
}
