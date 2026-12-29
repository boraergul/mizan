import { useState } from 'react';
import { useGame } from './context';
import { SoundPanel } from './SoundPanel';

/** Dil ve ses: başlangıç ekranında ve oyunun içinde aynı düğmeler. Altyazı düğmesi yalnız başlangıçtadır. */
export function Options({ inGame = false }: { inGame?: boolean }) {
  const { t, settings, change } = useGame();
  const [panel, setPanel] = useState(false);
  return (
    <>
      <div role="group" aria-label={t('ui.language')} className="languages">
        {(['tr', 'en'] as const).map((l) => (
          <button key={l} type="button" lang={l} aria-pressed={settings.locale === l} onClick={() => change({ locale: l })}>
            {l === 'tr' ? 'Türkçe' : 'English'}
          </button>
        ))}
      </div>
      <button type="button" aria-haspopup="dialog" onClick={() => setPanel(true)}>
        {settings.sound ? t('sound.title') : `${t('option.sound')}: ${t('option.off')}`}
      </button>
      {!inGame && (
        <button type="button" aria-pressed={settings.captions} onClick={() => change({ captions: !settings.captions })}>
          {t('option.captions')}: {t(settings.captions ? 'option.on' : 'option.off')}
        </button>
      )}
      {panel && <SoundPanel inGame={inGame} onClose={() => setPanel(false)} />}
    </>
  );
}
