import { commandWord } from '../core/commands';
import { mission } from '../core/content';
import { isInside } from '../core/session';
import { useGame } from './context';

export function Target() {
  const { game, locale, t, submit } = useGame();
  const { session } = game;
  const inside = session !== null && isInside(session);
  const blocked = game.paused || game.report !== null;

  return (
    <section className="panel" aria-labelledby="target-title">
      <h2 id="target-title">{t('target.title')}</h2>
      {!game.scanned ? (
        <p className="quiet">{t('target.unknown')}</p>
      ) : (
        <>
          <p className="mono">{mission.host}</p>
          <ol className="layers">
            {mission.layers.map((layer, i) => {
              const state = !session || i > session.passed ? '' : i < session.passed ? 'passed' : 'now';
              return (
                <li key={layer.type} className={state}>
                  <span>
                    {t(`layer.${layer.type}`)} <small>{t('target.level', { level: layer.level })}</small>
                  </span>
                  {state && <em>{t(`target.${state}`)}</em>}
                </li>
              );
            })}
          </ol>
          <p className="quiet">{t('target.limit', { limit: mission.traceLimit })}</p>
        </>
      )}
      {inside && (
        <>
          <h3>{t('files.title')}</h3>
          <ul className="files">
            {mission.files.map((file) => (
              <li key={file.name}>
                <span className="mono">{file.name}</span>
                {(['read', 'download'] as const).map((name) => (
                  <button
                    key={name}
                    type="button"
                    disabled={blocked || (name === 'download' && session.task !== null)}
                    aria-label={`${t(`files.${name}`)}: ${file.name}`}
                    onClick={() => submit(`${commandWord(name, locale)} ${file.name}`)}
                  >
                    {t(`files.${name}`)}
                  </button>
                ))}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
