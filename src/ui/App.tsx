import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { Locale, View } from '../core/commands';
import { currentMission, levelOf, nextStep, openMissions, type Action, type Param } from '../core/game';
import { serialize } from '../core/save';
import { traceOf } from '../core/session';
import { translate } from '../i18n';
import { AppsView } from './AppsView';
import { City } from './City';
import { GameContext } from './context';
import { MachineView } from './MachineView';
import { MapView } from './MapView';
import { Mail } from './Mail';
import { Monitor } from './Monitor';
import { Report } from './Report';
import { Shell } from './Shell';
import { writeSave } from './storage';
import { initialStore, promptOf, storeReducer } from './store';

const TICK_MS = 100;
const views: readonly { id: View; icon: string }[] = [
  { id: 'shell', icon: 'M3 5h18v14H3zM7 9l3 3-3 3M12 15h5' },
  { id: 'mail', icon: 'M3 6h18v12H3zM3 7l9 6 9-6' },
  { id: 'map', icon: 'M5 18a2 2 0 1 0 .01 0M19 4a2 2 0 1 0 .01 0M12 11a2 2 0 1 0 .01 0M6.5 18.5l4-4.5M13.5 11.5l4.2-4' },
  { id: 'machine', icon: 'M7 7h10v10H7zM10 10h4v4h-4zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4' },
  { id: 'apps', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13v7M13 16.5h7' },
];

export function App() {
  const [store, dispatch] = useReducer(storeReducer, undefined, () => initialStore());
  const [locale, setLocale] = useState<Locale>('tr');
  const { game, view } = store;

  const t = useCallback((key: string, params?: Record<string, Param>) => translate(locale, key, params), [locale]);
  const submit = useCallback((text: string) => dispatch({ type: 'submit', text, locale }), [locale]);
  const act = useCallback((action: Action) => dispatch({ type: 'game', action }), []);
  const context = useMemo(() => ({ game, locale, t, submit, act }), [game, locale, t, submit, act]);

  useEffect(() => {
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      act({ type: 'tick', seconds: (now - last) / 1000 });
      last = now;
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [act]);

  // Sekme gizlenince oyuncu görmeden iz birikmesin.
  const running = useRef(false);
  running.current = !game.paused && !game.report;
  useEffect(() => {
    const onHide = () => {
      if (document.hidden && running.current) act({ type: 'togglePause' });
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [act]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t('app.name');
  }, [locale, t]);

  // Saat her an ilerler; yalnızca oyuncunun kazandıkları değişince kaydedilir.
  const latest = useRef(game);
  latest.current = game;
  useEffect(() => {
    writeSave(serialize(latest.current));
  }, [game.credits, game.machine, game.apps, game.running, game.route, game.completed, game.attempts]);

  const [asking, setAsking] = useState(false);
  const { session } = game;
  const limit = session?.traceLimit ?? currentMission(game)?.traceLimit ?? 0;
  const trace = session ? traceOf(session) : 0;
  const share = session ? trace / limit : 0;
  const traceText = limit ? t('trace.value', { value: Math.floor(trace), limit }) : '0';
  const watching = game.running.includes('gozcu');
  const tracked = watching ? (session?.tracked ?? null) : null;
  const newMail = openMissions(game).some((m) => !game.completed.includes(m.id) && m.id !== game.missionId);

  return (
    <GameContext.Provider value={context}>
      <City share={share} connected={session !== null} />
      <div className={`screen ${session ? 'online' : ''} ${share >= 0.7 || tracked !== null ? 'danger' : ''}`}>
        <header className="top">
          <h1>{t('app.name')}</h1>
          <p>{t('ui.level', { level: levelOf(game) })}</p>
          <p className="credits">
            {t('ui.credits')} <strong data-testid="credits">{game.credits} ₵</strong>
          </p>
          <div className="top-actions">
            <div role="group" aria-label={t('ui.language')} className="languages">
              {(['tr', 'en'] as const).map((l) => (
                <button key={l} type="button" lang={l} aria-pressed={locale === l} onClick={() => setLocale(l)}>
                  {l === 'tr' ? 'Türkçe' : 'English'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onBlur={() => setAsking(false)}
              onClick={() => {
                if (asking) act({ type: 'reset' });
                setAsking(!asking);
              }}
            >
              {t(asking ? 'ui.restartSure' : 'ui.restart')}
            </button>
            <button type="button" className="pause" onClick={() => act({ type: 'togglePause' })}>
              {t(game.paused ? 'ui.resume' : 'ui.pause')}
            </button>
          </div>
        </header>

        <div className="sky">
          <section className="trace" aria-label={t('trace.title')}>
            <h2>{t('trace.title')}</h2>
            <p
              className="trace-value"
              role="meter"
              aria-label={t('trace.title')}
              aria-valuemin={0}
              aria-valuemax={limit || 1}
              aria-valuenow={Math.floor(trace)}
              aria-valuetext={traceText}
            >
              {traceText}
            </p>
            <p>{session ? t('trace.time', { seconds: Math.floor(session.elapsed) }) : t('trace.idle')}</p>
          </section>
          {session && session.alarmAt !== null && (
            <section className="trace track" aria-label={t('track.title')}>
              <h2>{t('track.title')}</h2>
              <p className="trace-value" data-testid="track">
                {tracked === null
                  ? t(watching ? 'track.quiet' : 'track.blind')
                  : t('track.left', { seconds: Math.ceil(session.trackSeconds - tracked) })}
              </p>
              <p>{t('target.track', { alarm: session.alarmAt })}</p>
            </section>
          )}
          <p className="next" role="status">
            <span>{t('next.label')}</span>
            <strong>{t(game.paused ? 'ui.paused' : `next.${nextStep(game)}`)}</strong>
          </p>
        </div>

        <nav className="dock" aria-label={t('ui.views')}>
          {views.map(({ id, icon }) => (
            <button
              key={id}
              type="button"
              aria-current={view === id ? 'page' : undefined}
              onClick={() => dispatch({ type: 'view', view: id })}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={icon} />
              </svg>
              {t(`view.${id}`)}
              {id === 'mail' && newMail && <i className="badge" role="img" aria-label={t('view.newMail')} />}
            </button>
          ))}
        </nav>

        <main className="window">
          <div className="titlebar">
            <h2>{view === 'shell' ? promptOf(game).split(':')[0] : t(`view.${view}`)}</h2>
          </div>
          {view === 'shell' && (
            <Shell lines={store.lines} onOptions={(options) => dispatch({ type: 'options', options })} />
          )}
          {view === 'mail' && <Mail />}
          {view === 'map' && <MapView />}
          {view === 'machine' && <MachineView />}
          {view === 'apps' && <AppsView />}
        </main>
        <Monitor />
      </div>
      <Report />
    </GameContext.Provider>
  );
}
