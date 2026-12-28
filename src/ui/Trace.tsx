import { mission } from '../core/content';
import { traceOf } from '../core/session';
import { useGame } from './context';

/** Şehir silueti: [kat, sütun]. Her pencere, iz sınırının eşit bir parçasıdır. */
const buildings: readonly [floors: number, columns: number][] = [
  [2, 3], [4, 2], [3, 4], [1, 5], [4, 3], [2, 4], [3, 3], [4, 2], [2, 5], [3, 2], [4, 4], [1, 4], [3, 3],
  [2, 3], [4, 3], [3, 2], [2, 4], [4, 2], [1, 5], [3, 4],
];
const windowCount = buildings.reduce((sum, [f, c]) => sum + f * c, 0);

export function Trace() {
  const { game, t } = useGame();
  const { session } = game;
  const limit = session?.traceLimit ?? mission.traceLimit;
  const value = session ? traceOf(session) : 0;
  const share = value / limit;
  const lit = Math.floor(share * windowCount);
  const text = t('trace.value', { value: Math.floor(value), limit });
  let index = 0;

  return (
    <section className={`trace ${share >= 0.7 ? 'danger' : ''}`} aria-label={t('trace.title')}>
      <div className="trace-text">
        <h2>{t('trace.title')}</h2>
        <p
          className="trace-value"
          role="meter"
          aria-label={t('trace.title')}
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={Math.floor(value)}
          aria-valuetext={text}
        >
          {text}
        </p>
        <p>{session ? t('trace.time', { seconds: Math.floor(session.elapsed) }) : t('trace.idle')}</p>
      </div>
      <div className="skyline" aria-hidden="true">
        {buildings.map(([floors, columns], b) => (
          <div key={b} className="building" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
            {Array.from({ length: floors * columns }, (_, w) => (
              <i key={w} className={index++ < lit ? 'lit' : ''} />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
