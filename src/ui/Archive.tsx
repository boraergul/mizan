import { useEffect, useRef } from 'react';
import { missions } from '../core/content';
import { jobsWith, metPeople, stageOf } from '../core/people';
import { videos } from '../story/videos';
import { useGame } from './context';
import { media } from './media';

type Props = { person: string | null; onPerson: (id: string | null) => void; onWatch: (id: string) => void };

/** Tanınan kişiler ve verilen kararlar okunur, izlenen videolar yeniden oynatılır. */
export function Archive({ person, onPerson, onWatch }: Props) {
  const { game, t, locale } = useGame();
  const at = locale === 'tr' ? 0 : 1;
  const seen = (id: string) =>
    id === 'acilis' ||
    missions.some((m) => m.video === id && game.completed.includes(m.id)) ||
    id === `final${game.choices.sifir}`;
  const open = useRef<HTMLButtonElement>(null);
  // Postadan gelen oyuncu, açılan kartı görünür ve odaklı bulur.
  useEffect(() => {
    open.current?.focus();
    open.current?.closest('li')?.scrollIntoView({ block: 'nearest' });
  }, []);
  const choices = missions.filter((m) => game.choices[m.id]);

  return (
    <div className="page split">
      <section>
        <h3>{t('people.title')}</h3>
        <ul className="people">
          {metPeople(game).map((p) => {
            const { role, text } = stageOf(game, p);
            const shown = p.id === person;
            const jobs = jobsWith(game, p);
            return (
              <li key={p.id}>
                <button ref={shown ? open : undefined} type="button" aria-expanded={shown} onClick={() => onPerson(shown ? null : p.id)}>
                  <strong>{p.name[at]}</strong>
                  <small>{role[at]}</small>
                </button>
                {shown && (
                  <div>
                    <p>{text[at]}</p>
                    {jobs.length > 0 && (
                      <>
                        <h4>{t('people.jobs')}</h4>
                        <ul>
                          {jobs.map((id) => (
                            <li key={id}>
                              {t(`mail.${id}.subject`)} <small>{t(game.completed.includes(id) ? 'mail.done' : id === game.missionId ? 'mail.active' : 'mail.new')}</small>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="quiet">{t('people.more')}</p>
      </section>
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
