import { useState } from 'react';
import { levelOf } from '../core/game';
import { useGame } from './context';
import { Options } from './Options';
import { media } from './media';

export function Title({ onContinue, onNew }: { onContinue: (() => void) | null; onNew: () => void }) {
  const { game, t } = useGame();
  const [asking, setAsking] = useState(false);
  return (
    <main className="title">
      <div className="title-view" style={{ backgroundImage: `url(${media('video/baslik.jpg')})` }} aria-hidden="true" />
      <div className="title-text">
        <h1>{t('app.name')}</h1>
        <p className="tagline">{t('title.tagline')}</p>
        <div className="title-menu">
          {onContinue && (
            <button type="button" className="main" autoFocus onClick={onContinue}>
              {t('title.continue')}
              <small>{game.name ? t('title.save', { name: game.name, level: levelOf(game) }) : t('ui.level', { level: levelOf(game) })}</small>
            </button>
          )}
          <button
            type="button"
            className={onContinue ? '' : 'main'}
            autoFocus={!onContinue}
            onBlur={() => setAsking(false)}
            onClick={() => (onContinue && !asking ? setAsking(true) : onNew())}
          >
            {t(asking ? 'title.newSure' : 'title.new')}
          </button>
        </div>
      </div>
      <footer>
        <div className="title-options">
          <Options captions />
        </div>
        <p>{t('title.fiction')}</p>
      </footer>
    </main>
  );
}
