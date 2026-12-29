import { endings } from '../story/endings';
import { useGame } from './context';
import { media } from './media';

/** Final videosundan sonra: seçilen sonun ve topluluğun şehirde bıraktığı iz. */
export function Epilogue({ onDone }: { onDone: () => void }) {
  const { game, t, locale } = useGame();
  const at = locale === 'tr' ? 0 : 1;
  const kind = game.choices.sifir === 'deniz' ? 'deniz' : 'sehir';
  const ending = endings[kind];
  const minutes = Math.round(game.clock / 60);
  return (
    <main className="epilogue" style={{ backgroundImage: `url(${media(`video/final${kind}.jpg`)})` }}>
      <article>
        <h1>{ending.title[at]}</h1>
        <p>{ending.body[at]}</p>
        <p>{ending.factions[game.faction ?? 'yok'][at]}</p>
        <h2>{t('end.stats')}</h2>
        <ul>
          <li>{game.name}, {t(`mode.${game.mode}`)}</li>
          <li>{t('end.jobs', { n: game.completed.length + game.contracts })}</li>
          <li>{t('end.attempts', { n: game.attempts })}</li>
          <li>{t('end.hours', { h: Math.floor(minutes / 60), m: minutes % 60 })}</li>
          <li>{game.faction ? t('end.member', { faction: t(`faction.${game.faction}`) }) : t('end.alone')}</li>
        </ul>
        <p className="quiet">{t('end.thanks')} {t('title.fiction')}</p>
        <button type="button" className="main" autoFocus onClick={onDone}>
          {t('end.stay')}
        </button>
      </article>
    </main>
  );
}
