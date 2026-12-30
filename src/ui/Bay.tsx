import { balance, factionIds, appDefs } from '../core/content';
import { affinity, chapterNow, chapterStarts, factionChapter, isInvited } from '../core/game';
import { news } from '../story/news';
import { useGame } from './context';

/** Körfez: şehrin haberleri ve topluluklar. */
export function Bay() {
  const { game, t, act, locale } = useGame();
  const at = locale === 'tr' ? 0 : 1;
  const shown = news
    .filter((n) => (n.after === null || game.completed.includes(n.after)) && (!n.when || game.choices[n.when[0]] === n.when[1]))
    .reverse();

  return (
    <div className="page split">
      <section>
        <h3>{t('bay.news')}</h3>
        <ul className="news">
          {shown.map((n) => (
            <li key={n.title[0]}>
              <small>{n.source[at]}</small>
              <strong>{n.title[at]}</strong>
              <p>{n.body[at]}</p>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>{t('bay.groups')}</h3>
        <p className="quiet">{t('bay.about')}</p>
        <ul className="groups">
          {factionIds.map((id) => {
            if (chapterNow(game) < factionChapter(id) && affinity(game, id) === 0) {
              return (
                <li key={id}>
                  <strong>{t('bay.unknown')}</strong>
                  <p className="quiet">{t('bay.unknownText')}</p>
                </li>
              );
            }
            const member = game.faction === id;
            const invited = isInvited(game, id);
            const later = !member && game.faction !== null && !chapterStarts(game);
            const app = appDefs.find((a) => a.faction === id)!;
            return (
              <li key={id} className={member ? 'member' : ''}>
                <strong>{t(`faction.${id}`)}</strong>
                <p>{t(`faction.about.${id}`)}</p>
                <p className="quiet">
                  {t('bay.affinity', { n: Math.min(affinity(game, id), balance.inviteAt), of: balance.inviteAt })}. {t('bay.gives', { app: t(`app.${app.id}`) })}
                </p>
                {member ? (
                  <em>{t('bay.member')}</em>
                ) : (
                  invited && (
                    <>
                      <button type="button" className="main" disabled={later || game.session !== null || game.paused} onClick={() => act({ type: 'join', faction: id })}>
                        {t(game.faction ? 'bay.switch' : 'bay.join')}
                      </button>
                      {later && <small>{t('bay.later')}</small>}
                    </>
                  )
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
