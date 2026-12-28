import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { Locale } from '../core/commands';
import { nextStep, type Action, type Param } from '../core/game';
import { translate } from '../i18n';
import { GameContext } from './context';
import { Mail } from './Mail';
import { Report } from './Report';
import { initialStore, storeReducer } from './store';
import { Target } from './Target';
import { Terminal } from './Terminal';
import { Trace } from './Trace';
import { Workshop } from './Workshop';

const TICK_MS = 100;

export function App() {
  const [store, dispatch] = useReducer(storeReducer, undefined, initialStore);
  const [locale, setLocale] = useState<Locale>('tr');
  const { game } = store;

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

  return (
    <GameContext.Provider value={context}>
      <header className="top">
        <h1>{t('app.name')}</h1>
        <p className="credits">
          {t('app.credits')} <strong data-testid="credits">{game.credits} ₵</strong>
        </p>
        <div className="top-actions">
          <div role="group" aria-label={t('app.language')} className="languages">
            {(['tr', 'en'] as const).map((l) => (
              <button key={l} type="button" lang={l} aria-pressed={locale === l} onClick={() => setLocale(l)}>
                {l === 'tr' ? 'Türkçe' : 'English'}
              </button>
            ))}
          </div>
          <button type="button" className="pause" onClick={() => act({ type: 'togglePause' })}>
            {t(game.paused ? 'app.resume' : 'app.pause')}
          </button>
        </div>
      </header>
      <Trace />
      <main className="desk">
        <div className="column">
          <Mail />
          <Target />
        </div>
        <div className="column centre">
          <p className="next" role="status">
            <span>{t('next.label')}</span>
            <strong>{t(game.paused ? 'app.paused' : `next.${nextStep(game)}`)}</strong>
          </p>
          <Terminal lines={store.lines} onOptions={(options) => dispatch({ type: 'options', options })} />
        </div>
        <Workshop />
      </main>
      <Report />
    </GameContext.Provider>
  );
}
