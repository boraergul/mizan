import { mission } from '../core/content';
import { layerName, moduleName } from '../core/game';
import { layerPassedBy } from '../core/rules';
import { useGame } from './context';

export function Workshop() {
  const { game, t, act } = useGame();
  const { tool, slots } = game;
  const locked = game.session !== null || game.paused || game.report !== null;
  const count = { used: tool.length, slots };
  const script = [
    t('script.header', count),
    ...(tool.length ? tool.map((id) => t(`script.${id}`)) : [t('script.empty')]),
  ];

  return (
    <section className="panel workshop" aria-labelledby="workshop-title">
      <h2 id="workshop-title">{t('workshop.title')}</h2>
      <p className="quiet">{game.session ? t('workshop.locked') : t('workshop.slots', count)}</p>
      <ul className="slots">
        {Array.from({ length: slots }, (_, i) => {
          const id = tool[i];
          return (
            <li key={i}>
              {id ? (
                <button
                  type="button"
                  className="slot full"
                  disabled={locked}
                  aria-label={t('workshop.remove', { module: moduleName(id) })}
                  onClick={() => act({ type: 'removeModule', module: id })}
                >
                  {t(`module.${id}`)}
                  <span aria-hidden="true">×</span>
                </button>
              ) : (
                <span className="slot">{t('workshop.empty')}</span>
              )}
            </li>
          );
        })}
      </ul>

      <h3>{t('workshop.modules')}</h3>
      <ul className="modules">
        {mission.ownedModules.map((m) => {
          const layer = layerPassedBy(m.id);
          return (
            <li key={m.id}>
              <button
                type="button"
                disabled={locked || tool.includes(m.id)}
                aria-label={t('workshop.add', { module: moduleName(m.id) })}
                aria-describedby={`module-${m.id}`}
                onClick={() => act({ type: 'addModule', module: m.id })}
              >
                <strong>
                  {t(`module.${m.id}`)} <small>{t('workshop.level', { level: m.level })}</small>
                </strong>
                <span id={`module-${m.id}`}>{layer && t('workshop.passes', { layer: layerName(layer) })}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <h3>{t('workshop.script')}</h3>
      <pre className="script">{script.join('\n')}</pre>
    </section>
  );
}
