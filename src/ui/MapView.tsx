import { appDef, balance, proxies } from '../core/content';
import { currentMission, levelOf } from '../core/game';
import { appRam, routeMbps, routeRam, trackSeconds } from '../core/rules';
import { useGame } from './context';

type Point = { x: number; y: number };
const home: Point = { x: 9, y: 46 };

/** Kurgusal Körfez kıyısı: kuzey, güney ve ortadaki ada. */
const land = [
  'M0 0H100V26C95 30 92 23 86 25S77 9 70 11 60 6 55 14 47 33 40 33 30 40 24 34 17 24 11 27 4 20 0 23Z',
  'M0 40C5 37 8 39 13 41S19 51 15 57 21 64 27 63 33 71 41 71 49 83 57 80 62 71 69 71 74 77 81 77 91 82 100 73V100H0Z',
  'M44 52C47 47 54 48 56 52S55 61 50 61 42 57 44 52Z',
  'M71 41C75 36 83 38 88 43S91 63 85 67 75 66 74 58 68 46 71 41Z',
];

/** İki nokta arasında hafif kavisli hat; `share` hattın ne kadarının çizileceğini söyler. */
function arc(a: Point, b: Point, share = 1): string {
  const between = (p: Point, q: Point): Point => ({ x: p.x + (q.x - p.x) * share, y: p.y + (q.y - p.y) * share });
  const bend = Math.abs(b.x - a.x) * 0.12;
  const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - bend };
  const control = between(a, middle);
  const end = between(control, between(middle, b));
  return `M${a.x} ${a.y}Q${control.x} ${control.y} ${end.x} ${end.y}`;
}

export function MapView() {
  const { game, t, act } = useGame();
  const { session, route, apps } = game;
  const mission = currentMission(game);
  const hops = route.flatMap((id) => proxies.filter((p) => p.id === id));
  const stops: Point[] = [home, ...hops, ...(mission ? [mission.map] : [])];
  const seen = session?.tracked != null && game.running.includes('gozcu') ? session.tracked : null;

  // Takip hedeften geriye doğru yürür; her durağı o proxy'nin süresinde aşar.
  let spent = seen ?? 0;
  const pursuit = [...stops.slice(0, -1)].reverse().map((to, i) => {
    const seconds = [...hops].reverse()[i]?.seconds ?? balance.homeTrackSeconds;
    const share = Math.min(1, Math.max(0, spent / seconds));
    spent -= seconds;
    return arc(stops[stops.length - 1 - i]!, to, share);
  });

  const locked = session !== null || apps.zincir === 0 || game.paused || game.report !== null;
  const hint = apps.zincir ? 'map.hint' : levelOf(game) >= appDef('zincir').level ? 'map.write' : 'map.locked';

  return (
    <div className="map">
      <div className="chart">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={t('map.label')}>
          {[14, 9, 4].map((w) => (
            <g key={w} className={`depth d${w}`} style={{ strokeWidth: w * 3 }}>
              {land.map((d) => (
                <path key={d} d={d} />
              ))}
            </g>
          ))}
          <g className="land">
            {land.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
          <g className={`route ${session ? 'live' : ''}`}>
            {stops.slice(1).map((to, i) => (
              <path key={i} d={arc(stops[i]!, to)} />
            ))}
          </g>
          {seen !== null && (
            <g className="pursuit">
              {pursuit.map((path, i) => (
                <path key={i} d={path} />
              ))}
            </g>
          )}
        </svg>
        <span className="place home" style={{ left: `${home.x}%`, top: `${home.y}%` }}>
          {t('map.home')}
        </span>
        {proxies.map((p) => {
          const at = route.indexOf(p.id);
          return (
            <button
              key={p.id}
              type="button"
              className="place"
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              aria-pressed={at >= 0}
              aria-label={t(at >= 0 ? 'map.remove' : 'map.add', { proxy: p.name })}
              disabled={locked}
              onClick={() => act({ type: 'toggleHop', proxy: p.id })}
            >
              {at >= 0 && <b>{at + 1}</b>}
              {p.name} <small>{t('map.seconds', { seconds: p.seconds })}</small>
            </button>
          );
        })}
        {mission && (
          <span className="place target" style={{ left: `${mission.map.x}%`, top: `${mission.map.y}%` }}>
            {mission.host.split('.')[0]}
          </span>
        )}
      </div>
      <div className="map-foot">
        <p>{t(session ? 'error.routeWhileConnected' : hint)}</p>
        <p className="mono">
          <span>{t('map.length', { seconds: trackSeconds(route) })}</span>
          <span>{t('map.speed', { speed: { mbps: routeMbps(game.machine, route) } })}</span>
          <span>
            {route.length
              ? t('map.ram', { ram: { gb: routeRam(route, apps) } })
              : t('apps.perHop', { ram: { gb: appRam('zincir', 1) } })}
          </span>
        </p>
      </div>
    </div>
  );
}
