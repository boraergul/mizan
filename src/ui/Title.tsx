import { useState } from 'react';
import { levelOf } from '../core/game';
import { saveProblem } from '../core/save';
import { gameVersion } from '../core/version';
import { useGame } from './context';
import { Options } from './Options';
import { media } from './media';
import { Releases } from './Releases';
import { readSave } from './storage';

export function Title({ onContinue, onNew }: { onContinue: (() => void) | null; onNew: () => void }) {
  const { game, t } = useGame();
  const [asking, setAsking] = useState(false);
  const [notes, setNotes] = useState(false);
  const [problem] = useState(() => saveProblem(readSave()));
  const resumable = problem ? null : onContinue;
  const saved = problem !== null || onContinue !== null;
  return (
    <main className="title">
      <div className="title-view" style={{ backgroundImage: `url(${media('city/sicak.webp')})` }} aria-hidden="true" />
      <div className="title-text">
        <h1>{t('app.name')}</h1>
        <p className="tagline">{t('title.tagline')}</p>
        {problem && (
          <p className="save-problem" role="alert">
            {t(`save.${problem}`, { version: gameVersion })}
          </p>
        )}
        <div className="title-menu">
          {problem === 'newer' && (
            <button type="button" className="main" autoFocus onClick={() => location.reload()}>
              {t('save.reload')}
            </button>
          )}
          {resumable && (
            <button type="button" className="main" autoFocus onClick={resumable}>
              {t('title.continue')}
              <small>{game.name ? t('title.save', { name: game.name, level: levelOf(game) }) : t('ui.level', { level: levelOf(game) })}</small>
            </button>
          )}
          <button
            type="button"
            className={saved ? '' : 'main'}
            autoFocus={!saved}
            onBlur={() => setAsking(false)}
            onClick={() => (saved && !asking ? setAsking(true) : onNew())}
          >
            {t(asking ? 'title.newSure' : 'title.new')}
          </button>
        </div>
      </div>
      <footer>
        <div className="title-options">
          <Options />
          <button type="button" aria-haspopup="dialog" onClick={() => setNotes(true)}>
            {t('version.label', { version: gameVersion })}
          </button>
        </div>
        <p>{t('title.fiction')}</p>
      </footer>
      {notes && <Releases onClose={() => setNotes(false)} />}
    </main>
  );
}
