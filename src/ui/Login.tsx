import { useState } from 'react';
import type { Mode } from '../core/content';
import { useGame } from './context';
import { media } from './media';

const modes: readonly Mode[] = ['hikaye', 'operator', 'hayalet'];

/** Deniz'in eski cihazının giriş ekranı: yeni oyuncu ad ve zorluk seçer, dönen oyuncu oturumunu açar. */
export function Login({ onEnter }: { onEnter: () => void }) {
  const { game, t, act } = useGame();
  const known = game.name !== '';
  const [name, setName] = useState('');
  const [mode, setMode] = useState<Mode>(game.mode);
  return (
    <main className="login" style={{ backgroundImage: `linear-gradient(rgb(4 9 15 / 0.62), rgb(4 9 15 / 0.82)), url(${media('city/sicak.webp')})` }}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!known) act({ type: 'begin', name, mode });
          onEnter();
        }}
      >
        <header>
          <h1>{t('login.system')}</h1>
          <p>{t('login.last')}</p>
        </header>
        <h2>{known ? t('login.back', { name: game.name }) : t('login.title')}</h2>
        {known ? (
          <p className="quiet">
            {t('login.mode')}: {t(`mode.${game.mode}`)}
          </p>
        ) : (
          <>
            <label className="field">
              {t('login.name')}
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={16}
                required
                pattern=".*\S.*"
                autoFocus
                autoComplete="off"
                spellCheck={false}
              />
              <small>{t('login.nameHint')}</small>
            </label>
            <fieldset>
              <legend>{t('login.mode')}</legend>
              {modes.map((m) => (
                <label key={m} className="mode">
                  <input type="radio" name="mode" checked={mode === m} onChange={() => setMode(m)} />
                  <strong>{t(`mode.${m}`)}</strong>
                  <span>{t(`mode.about.${m}`)}</span>
                </label>
              ))}
            </fieldset>
          </>
        )}
        <button type="submit" className="main" autoFocus={known}>
          {t('login.enter')}
        </button>
      </form>
    </main>
  );
}
