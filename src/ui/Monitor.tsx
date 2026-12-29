import { Fragment, useEffect, useRef, useState } from 'react';
import { appWord, commandWord, formatWord } from '../core/commands';
import { appDefs, balance, formats, type Format } from '../core/content';
import { copiesRam, currentMission, knownApps } from '../core/game';
import { appRam, cpuCount, cpuGhz, netMbps, onFiber, ramTotal, ramUsed, routeRam } from '../core/rules';
import { atPivot, failoverLeft, isInside, siemLeft, windowLeft } from '../core/session';
import { useGame } from './context';

const SAMPLES = 48;

/** Son yarım dakikanın çizgisi; `value` 0 ile 1 arasındadır. */
function Spark({ value }: { value: number }) {
  const [points, setPoints] = useState<number[]>(() => Array(SAMPLES).fill(0));
  const latest = useRef(value);
  latest.current = value;
  useEffect(() => {
    const timer = setInterval(() => setPoints((p) => [...p.slice(1), latest.current]), 500);
    return () => clearInterval(timer);
  }, []);
  const line = points.map((p, i) => `${(i / (SAMPLES - 1)) * 100},${30 - p * 27}`).join(' ');
  return (
    <svg className="spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={`0,32 ${line} 100,32`} />
      <polyline points={line} />
    </svg>
  );
}

export function Monitor() {
  const { game, locale, t, submit } = useGame();
  const { machine, session, running, apps } = game;
  const task = session?.task ?? null;
  const total = ramTotal(machine);
  const copies = copiesRam(game);
  const used = ramUsed(running, apps, game.route) + copies;
  const cpus = cpuCount(machine);
  const jobs = task?.kind === 'pass' ? task.gates : 1;
  const cover = { synced: running.includes('esleyici') };
  const wobble = Math.sin(game.clock * 3) * 0.02;
  const cpu = (task?.kind === 'pass' ? 0.93 : task ? 0.2 : 0.05) + running.length * 0.01 + wobble;
  const mbps = task?.kind === 'download' ? session!.mbps : session ? 0.2 : 0;
  const blocked = game.paused || game.report !== null;
  const closed = appDefs.filter((a) => apps[a.id] > 0 && !running.includes(a.id) && a.id !== 'zincir');
  const mission = currentMission(game);
  const processes = [
    { id: 'system' as const, ram: balance.systemRamMb },
    ...running.map((id) => ({ id, ram: appRam(id, apps[id]) + (task?.kind === 'pass' && task.app === id ? copies : 0) })),
    ...(game.route.length ? [{ id: 'zincir' as const, ram: routeRam(game.route, apps) }] : []),
  ];

  return (
    <aside className="monitor" aria-label={t('monitor.title')}>
      <section>
        <h3>{t('target.title')}</h3>
        {!mission ? (
          <p className="quiet">{t('target.none')}</p>
        ) : (
          <>
            <p className="mono">{mission.host}</p>
            {!game.scanned ? (
              <p className="quiet">{t('target.unknown')}</p>
            ) : (
              <ol className="layers">
                {mission.layers.map((layer, i) => {
                  const pivot = mission.pivot?.at === i;
                  const state = !session || i > session.passed ? '' : i < session.passed ? 'passed' : 'now';
                  return (
                    <Fragment key={layer.type}>
                    {pivot && (
                      <li className={session && atPivot(session) ? 'now' : 'quiet'}>
                        <span>{t('target.pivot')}</span>
                      </li>
                    )}
                    <li className={state}>
                      <span>
                        {t(`layer.${layer.type}`)} <small>{t('target.level', { level: layer.level })}</small>
                        {layer.gates > 1 && (
                          <span className="gates" role="img" aria-label={t('target.gates', { gates: layer.gates })}>
                            {Array.from({ length: layer.gates }, (_, n) => (
                              <i key={n} className={session && (state === 'passed' || (state === 'now' && n < session.gatesDone)) ? 'open' : state === 'now' && task?.kind === 'pass' && n < session!.gatesDone + task.gates ? 'busy' : ''} />
                            ))}
                          </span>
                        )}
                      </span>
                      {state && !(pivot && session && atPivot(session)) && <em>{state === 'now' && session!.gatesDone > 0 ? t('target.gatesOpen', { done: session!.gatesDone, gates: layer.gates, seconds: Math.ceil(windowLeft(session!, cover)) }) : t(`target.${state}`)}</em>}
                    </li>
                    </Fragment>
                  );
                })}
                {mission.edrSeconds !== null && (
                  <li className="watch">
                    <span>{t('target.edr', { seconds: mission.edrSeconds })}</span>
                    <em>{t('target.watching')}</em>
                  </li>
                )}
                {mission.waf && (
                  <li className="watch">
                    <span>{t('target.wafUnknown')}</span>
                    {running.includes('cevirici') && (
                      <select
                        aria-label={t('target.format')}
                        value={game.format}
                        disabled={blocked}
                        onChange={(e) => submit(`${commandWord('format', locale)} ${formatWord(e.target.value as Format, locale)}`)}
                      >
                        {formats.map((f) => (
                          <option key={f} value={f}>
                            {t(`format.${f}`)}
                          </option>
                        ))}
                      </select>
                    )}
                  </li>
                )}
                {mission.siemSeconds !== null && (
                  <li className="watch">
                    <span>{t('target.siem', { seconds: mission.siemSeconds })}</span>
                    <em>
                      {session && siemLeft(session) > 0 && !isInside(session) && !running.includes('geciktirici')
                        ? t('target.siemLeft', { seconds: Math.ceil(siemLeft(session)) })
                        : t('target.siemClear')}
                    </em>
                  </li>
                )}
                {mission.windowSeconds !== null && (
                  <li className="watch">
                    <span>{t('target.cluster', { seconds: mission.windowSeconds * (cover.synced ? balance.syncStretch : 1) })}</span>
                  </li>
                )}
                {mission.failoverSeconds !== null && (
                  <li className="watch">
                    <span>{t('target.failover', { seconds: mission.failoverSeconds })}</span>
                    <em>{session && failoverLeft(session) < Infinity ? t('target.failoverLeft', { seconds: Math.ceil(failoverLeft(session)) }) : t('target.failoverClear')}</em>
                  </li>
                )}
                {mission.cutAt !== null && (
                  <li className="watch">
                    <span>{t('target.cutter', { limit: mission.cutAt })}</span>
                    {session?.cut && <em>{t('target.cut')}</em>}
                  </li>
                )}
                {mission.soarAt !== null && (
                  <li className="watch">
                    <span>{t('target.soar', { limit: mission.soarAt })}</span>
                  </li>
                )}
                {knownApps(game, mission).map((id) => (
                  <li key={id} className="watch">
                    <span>{t('target.bekci', { app: t(`app.${id}`) })}</span>
                    {!session && game.renewed.length < balance.renewals && (
                      <button type="button" disabled={blocked} aria-label={`${t('target.renew')}: ${t(`app.${id}`)}`} onClick={() => submit(`${commandWord('renew', locale)} ${appWord(id, locale)}`)}>
                        {t('target.renew')}
                      </button>
                    )}
                  </li>
                ))}
                {mission.alarmAt !== null && (
                  <li className="watch">
                    <span>{t('target.track', { alarm: mission.alarmAt })}</span>
                    <em>{t('target.watching')}</em>
                  </li>
                )}
              </ol>
            )}
          </>
        )}
      </section>

      <section className="gauges">
        <div>
          <h3>{t('monitor.cpu')}</h3>
          <p>{t('machine.value.islemci', { count: cpus, value: cpuGhz(machine) })}</p>
          {cpus > 1 && (
            <div className="cores" aria-hidden="true">
              {Array.from({ length: cpus }, (_, n) => (
                <i key={n} className={task?.kind === 'pass' ? `busy job-${n % jobs}` : task && n === 0 ? 'busy' : ''} />
              ))}
            </div>
          )}
          <Spark value={cpu} />
        </div>
        <div>
          <h3>
            {t('monitor.net')} {onFiber(machine) && <small>{t('monitor.fiber')}</small>}
          </h3>
          <p>{t('speed', { speed: { mbps } })}</p>
          <Spark value={mbps / netMbps(machine)} />
        </div>
      </section>

      <section>
        <h3>
          {t('monitor.ram')} <small>{t('monitor.ramValue', { used: { gb: used }, total: { gb: total } })}</small>
        </h3>
        <div className="ram" aria-hidden="true">
          {processes.map((p) => (
            <i key={p.id} className={`c-${p.id}`} style={{ width: `${(p.ram / total) * 100}%` }} />
          ))}
        </div>
        <ul className="processes">
          {processes.map(({ id, ram }) => (
            <li key={id}>
              <i className={`c-${id}`} aria-hidden="true" />
              <span>{t(`app.${id}`)}</span>
              <span className="mono">{t('ram', { ram: { gb: ram } })}</span>
              {id !== 'system' && id !== 'zincir' && (
                <button
                  type="button"
                  disabled={blocked}
                  aria-label={t('monitor.kill', { app: { key: `app.${id}` } })}
                  onClick={() => submit(`${commandWord('kill', locale)} ${appWord(id, locale)}`)}
                >
                  {t('monitor.killShort')}
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>{t('monitor.installed')}</h3>
        {closed.length === 0 && <p className="quiet">{t('monitor.none')}</p>}
        <ul className="processes">
          {closed.map(({ id }) => (
            <li key={id}>
              <i aria-hidden="true" />
              <span>{t(`app.${id}`)}</span>
              <span className="mono">{t('ram', { ram: { gb: appRam(id, apps[id]) } })}</span>
              <button
                type="button"
                disabled={blocked}
                aria-label={t('monitor.run', { app: { key: `app.${id}` } })}
                onClick={() => submit(appWord(id, locale))}
              >
                {t('monitor.runShort')}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
