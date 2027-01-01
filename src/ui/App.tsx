import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type CSSProperties } from 'react';
import type { View } from '../core/commands';
import { chapterNow, chapterStarts, coverOf, currentMission, isInvited, levelOf, nextStep, openMissions, orderOf, storyOver, type Action, type Param } from '../core/game';
import { factionIds } from '../core/content';
import { saveProblem, serialize } from '../core/save';
import { soarTotal, traceOf } from '../core/session';
import { translate } from '../i18n';
import { harbour } from '../story/radio';
import { AppsView } from './AppsView';
import { Archive } from './Archive';
import { Bay } from './Bay';
import { ChapterCard } from './ChapterCard';
import { City } from './City';
import { GameContext } from './context';
import { Epilogue } from './Epilogue';
import { Harbour } from './Harbour';
import { Login } from './Login';
import { MachineView } from './MachineView';
import { MapView } from './MapView';
import { Mail } from './Mail';
import { Market } from './Market';
import { Monitor } from './Monitor';
import { Options } from './Options';
import { Player } from './Player';
import { Radio } from './Radio';
import { Report } from './Report';
import { Shell } from './Shell';
import { useSettings } from './settings';
import { useSound } from './sound';
import { clearSave, readSave, writeSave } from './storage';
import { Title } from './Title';
import { initialStore, promptOf, storeReducer } from './store';

const TICK_MS = 100;
const views: readonly { id: View; icon: string }[] = [
  { id: 'shell', icon: 'M3 5h18v14H3zM7 9l3 3-3 3M12 15h5' },
  { id: 'mail', icon: 'M3 6h18v12H3zM3 7l9 6 9-6' },
  { id: 'map', icon: 'M5 18a2 2 0 1 0 .01 0M19 4a2 2 0 1 0 .01 0M12 11a2 2 0 1 0 .01 0M6.5 18.5l4-4.5M13.5 11.5l4.2-4' },
  { id: 'machine', icon: 'M7 7h10v10H7zM10 10h4v4h-4zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4' },
  { id: 'apps', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13v7M13 16.5h7' },
  { id: 'market', icon: 'M4 9l2-5h12l2 5M4 9h16v2a2.6 2.6 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0A2.6 2.6 0 0 1 4 11zM6 14v6h12v-6' },
  { id: 'city', icon: 'M3 20h18M5 20V9h5v11M10 20V4h5v16M15 20v-9h4v9M12 7h1M12 11h1M7 12h1M7 16h1' },
  { id: 'archive', icon: 'M3 5h18v4H3zM5 9v11h14V9M9 13h6' },
];

/** Oyun başlangıç ekranında açılır; yeni oyun önce açılış videosunu, sonra giriş ekranını gösterir. */
type Phase = 'title' | 'intro' | 'login' | 'game';

export function App() {
  const [store, dispatch] = useReducer(storeReducer, undefined, () => initialStore());
  const [settings, change] = useSettings();
  const [phase, setPhase] = useState<Phase>('title');
  const [person, setPerson] = useState<string | null>(null);
  const [replay, setReplay] = useState<string | null>(null);
  const { locale } = settings;
  const { game, view } = store;
  const started = game.name !== '' || game.completed.length > 0;
  const epilogue = phase === 'game' && game.scene === 'son' && !game.report && !game.asking;
  const video = phase === 'intro' ? 'acilis' : phase !== 'game' ? null : (replay ?? (game.report || game.asking || epilogue ? null : game.scene));
  // Bölüm açılışı, önceki bölümün raporu ve videosu kapanınca bir kez görünür.
  const [opened, setOpened] = useState(0);
  const chapter = chapterNow(game);
  const card = phase === 'game' && !video && !epilogue && !game.report && !game.asking && chapter > opened;
  // Liman telsizinin okuduğu bölüm; kart kapanınca başlar, araya giren her ekran onu susturur.
  const [harbourAt, setHarbour] = useState<number | null>(null);
  const talking = harbourAt !== null && phase === 'game' && !video && !card && !game.session;
  useSound(video ? 'video' : phase === 'intro' ? 'video' : phase, game, settings, talking);
  useEffect(() => {
    if (!talking) setHarbour(null);
  }, [talking]);

  const t = useCallback((key: string, params?: Record<string, Param>) => translate(locale, key, params), [locale]);
  const submit = useCallback((text: string) => dispatch({ type: 'submit', text, locale }), [locale]);
  const act = useCallback((action: Action) => dispatch({ type: 'game', action }), []);
  const showPerson = useCallback((id: string) => {
    setPerson(id);
    dispatch({ type: 'view', view: 'archive' });
  }, []);
  const context = useMemo(() => ({ game, locale, settings, change, t, submit, act, showPerson }), [game, settings, t, submit, act, showPerson]);

  const live = phase === 'game' && !video && !card;
  useEffect(() => {
    if (!live) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      act({ type: 'tick', seconds: (now - last) / 1000 });
      last = now;
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [act, live]);

  // Sekme gizlenince oyuncu görmeden iz birikmesin.
  const running = useRef(false);
  running.current = live && !game.paused && !game.report && !epilogue;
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
    // Başlangıç ekranında bekleyen kayıt, oyuncu yeni oyun demeden değişmez.
    if (phase !== 'game') return;
    // Başka sekmede daha yeni bir sürüm oynanmışsa kaydı ezilmez; başlangıç ekranı ne yapılacağını söyler.
    if (saveProblem(readSave()) === 'newer') setPhase('title');
    else writeSave(serialize(latest.current));
  }, [
    phase, game.name, game.credits, game.machine, game.apps, game.running, game.route, game.completed, game.contracts, game.attempts,
    game.choices, game.asking, game.faction, game.scene, game.format, game.listing, game.delivered,
  ]);

  const { session } = game;
  const limit = session?.traceLimit ?? currentMission(game)?.traceLimit ?? 0;
  const trace = session ? traceOf(session) : 0;
  const share = session ? trace / limit : 0;
  const traceText = limit ? t('trace.value', { value: Math.floor(trace), limit }) : '0';
  const watching = game.running.includes('gozcu');
  const tracked = watching ? (session?.tracked ?? null) : null;
  const newMail = openMissions(game).some((m) => m.kind !== 'contract' && !game.completed.includes(m.id) && m.id !== game.missionId);
  const order = orderOf(game);
  const badges: Partial<Record<View, string>> = {
    ...(newMail && { mail: 'view.newMail' }),
    ...(!game.faction && factionIds.some((f) => isInvited(game, f)) && { city: 'view.invited' }),
    ...(order?.needs.every((n) => game.apps[n.app] >= n.version) && { market: 'view.order' }),
  };

  return (
    <GameContext.Provider value={context}>
      {phase === 'title' && (
        <Title
          onContinue={started ? () => setPhase('login') : null}
          onNew={() => {
            clearSave();
            act({ type: 'reset' });
            setPhase('intro');
          }}
        />
      )}
      {phase === 'login' && <Login
          onEnter={() => {
            // Dönen oyuncu açılışı yeniden görmez; bölüm sonunun videosu yarım kaldıysa ardından görür.
            const pending = chapterStarts(game) && !storyOver(game) && game.scene !== null;
            setOpened(game.name === '' || pending ? chapter - 1 : chapter);
            setPhase('game');
          }}
        />}
      {video && (
        <Player
          key={video}
          id={video}
          onDone={() => {
            if (phase === 'intro') setPhase('login');
            else if (replay) setReplay(null);
            else act({ type: 'sceneDone' });
          }}
        />
      )}
      {epilogue && <Epilogue onDone={() => act({ type: 'sceneDone' })} />}
      {card && <ChapterCard key={chapter} chapter={chapter} onDone={() => {
        setOpened(chapter);
        if (harbour[chapter]) setHarbour(chapter);
      }} />}
      {phase === 'game' && !video && !epilogue && !card && (
      <>
      <City share={share} connected={session !== null} />
      <div className={`screen ${session ? 'online' : ''} ${share >= 0.7 || tracked !== null ? 'danger' : share >= 0.4 ? 'warm' : ''}`}>
        <header className="top">
          <h1>{t('app.name')}</h1>
          <p>{t('ui.level', { level: levelOf(game) })}</p>
          <p className="chapter">{t('ui.chapter', { chapter, name: t(`chapter.${chapter}`) })}</p>
          <p className="credits">
            {t('ui.credits')} <strong data-testid="credits">{game.credits.toLocaleString(locale)} ₵</strong>
          </p>
          <div className="top-actions">
            <Options inGame />
            <button type="button" disabled={game.session !== null} onClick={() => setPhase('title')}>
              {t('title.menu')}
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
            <div className="bar" style={{ '--share': `${Math.min(100, share * 100)}%` } as CSSProperties} aria-hidden="true" />
            <p>{session ? t('trace.time', { seconds: Math.floor(session.elapsed) }) : t('trace.idle')}</p>
          </section>
          {session && session.soar !== null && (
            <section className="trace track" aria-label="SOAR">
              <h2>SOAR</h2>
              <p className="trace-value" data-testid="soar">
                {t('track.left', { seconds: Math.max(0, Math.ceil(soarTotal(coverOf(game)) - session.soar)) })}
              </p>
              <p>{t('next.soar')}</p>
            </section>
          )}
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
          {talking && <Harbour key={harbourAt} chapter={harbourAt} onDone={() => setHarbour(null)} />}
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
              {badges[id] && <i className="badge" role="img" aria-label={t(badges[id])} />}
            </button>
          ))}
        </nav>

        <main className="window">
          <div className="titlebar">
            <h2>{view === 'shell' ? promptOf(game).split(':')[0] : t(`view.${view}`)}</h2>
            <Radio />
          </div>
          {view === 'shell' && (
            <Shell lines={store.lines} onOptions={(options) => dispatch({ type: 'options', options })} />
          )}
          {view === 'mail' && <Mail />}
          {view === 'map' && <MapView />}
          {view === 'machine' && <MachineView />}
          {view === 'apps' && <AppsView />}
          {view === 'market' && <Market />}
          {view === 'city' && <Bay />}
          {view === 'archive' && <Archive person={person} onPerson={setPerson} onWatch={setReplay} />}
        </main>
        <Monitor />
      </div>
      <Report />
      </>
      )}
    </GameContext.Provider>
  );
}
