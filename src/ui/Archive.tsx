import { missions } from '../core/content';
import { videos } from '../story/videos';
import { useGame } from './context';
import { media } from './media';

/** İzlenen videolar yeniden oynatılır, verilen kararlar okunur. */
export function Archive({ onWatch }: { onWatch: (id: string) => void }) {
  const { game, t, locale } = useGame();
  const at = locale === 'tr' ? 0 : 1;
  const seen = (id: string) =>
    id === 'acilis' ||
    missions.some((m) => m.video === id && game.completed.includes(m.id)) ||
    id === `final${game.choices.sifir}`;
  const choices = missions.filter((m) => game.choices[m.id]);

  return (
    <div className="page split">
      <section>
        <h3>{t('archive.videos')}</h3>
        <ul className="videos">
          {videos.map((v) => (
            <li key={v.id}>
              {seen(v.id) ? (
                <button type="button" disabled={game.session !== null} aria-label={t('archive.watch', { title: v.title[at] })} onClick={() => onWatch(v.id)}>
                  <img src={media(`video/${v.id}.jpg`)} alt="" />
                  <strong>{v.title[at]}</strong>
                </button>
              ) : (
                <div className="unseen">
                  <span>{t('archive.locked')}</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>{t('archive.choices')}</h3>
        {choices.length === 0 && <p className="quiet">{t('archive.noChoices')}</p>}
        <ul className="news">
          {choices.map((m) => (
            <li key={m.id}>
              <small>{t(`mail.${m.textId}.subject`)}</small>
              <strong>{t(`choice.${m.id}.${game.choices[m.id]}`)}</strong>
              <p>{t(`choice.${m.id}.${game.choices[m.id]}.after`)}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
