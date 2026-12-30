import { useEffect } from 'react';
import { chapters } from '../story/chapters';
import { useGame } from './context';
import { media } from './media';
import { play } from './sound';

/** Bölüm başındaki ara ekran: numara, ad ve iki cümle. Oyun arkada bekler. */
export function ChapterCard({ chapter, onDone }: { chapter: number; onDone: () => void }) {
  const { t, locale } = useGame();
  const card = chapters[chapter - 1]!;
  useEffect(() => play('chapter'), []);
  return (
    <main className="chapter-card" onKeyDown={(e) => e.key === 'Escape' && onDone()}>
      <img src={media(`video/${card.image}.jpg`)} alt="" />
      <article>
        <p className="chapter-no">{t('card.chapter', { chapter })}</p>
        <h1>{t(`chapter.${chapter}`)}</h1>
        <p>{card.text[locale === 'tr' ? 0 : 1]}</p>
        <button type="button" className="main" autoFocus onClick={onDone}>
          {t('card.start')}
        </button>
      </article>
    </main>
  );
}
