import { appDef, balance, type AppId, type Mission } from './content';
import type { GameEvent, GameState } from './game';
import { appFor, cpuCount, nextPart, nextVersion } from './rules';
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
  const events = (['time', 'trap', 'edr', 'siem', 'waf', 'hop', 'wrongApp', 'wrongFile'] as const).reduce((sum, k) => sum + (trace[k] ?? 0), 0);
  const active = total - events;

  if (session.caught === 'track') {
    if (!has('zincir')) add('chainWrite');
    else if (state.route.length < 3) add('chainLonger', { count: state.route.length });
    else if (state.route.some((id) => state.tired.includes(id))) add('chainTired');
    use('gozcu', 'watcher');
  }
  if (session.caught === 'soar') {
    add('soar', { limit: session.soarAt ?? 0 });
    use('oyalayici', 'staller');
  }
  if (trace.waf && mission.waf) add('waf', { format: { key: `format.${mission.waf}` }, how: { key: has('cevirici') ? 'hint.how.run' : 'hint.how.write' } });
  if (trace.siem) add('siem', { seconds: session.siemSeconds ?? 0 });
  if (trace.hop) add('hop', { file: mission.pivot?.clueFile ?? '' });
  if (trace.wrongFile) add('wrongFile', { trace: trace.wrongFile, file: mission.clueFile });
  if (trace.wrongApp) add('wrongApp', { trace: trace.wrongApp });
  if (trace.trap) {
    add('trap', { file: mission.trapFile ?? '' });
    use('dedektor', 'detector');
  }
  if (trace.edr) use('kilif', 'cloak');
  if (session.regrouped) {
    add('regrouped', { seconds: session.windowSeconds ?? 0 });
    use('dagitici', 'spreader');
    use('esleyici', 'syncer');
    if (cpuCount(state.machine) < Math.max(...mission.layers.map((l) => l.gates))) add('crew');
  }
  if (session.reopened) add('reopened', { seconds: session.failoverSeconds ?? 0 });
  if (session.cut) use('cifthat', 'twinline');
  if (session.known.some((id) => trace[id])) add('bekci', { max: balance.renewals });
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
  const newCase = nextPart(state.machine, 'kasa', level);
  if (newCase && !newCase.blockedBy) add('case');
  if (active > total * 0.4 && nextPart(state.machine, 'islemci')) add('cpu');
  if (session.passed < session.layers.length) add('prepare');
  if (found.length === 0) add('time');

  const shown = found.slice(0, fails);
  if (fails >= 3) {
    shown.push({
      key: `hint.path${mission.layers.length}`,
      tone: 'info',
      params: {
        ...Object.fromEntries(mission.layers.map((l, i) => [`app${i + 1}`, name(appFor(l.type))])),
        file: mission.clueFile,
      },
    });
  }
  return shown;
}
