import { chapterOf, mission } from '../core/content';
import { useGame } from './context';

export function Mail() {
  const { t } = useGame();
  return (
    <section className="panel" aria-labelledby="mail-title">
      <h2 id="mail-title">{t('mail.title')}</h2>
      <p className="mail-from">{t('mail.from')}</p>
      <h3>{t('mail.subject')}</h3>
      <p className="mail-body">{t('mail.body', { reward: chapterOf(mission).baseReward })}</p>
    </section>
  );
}
