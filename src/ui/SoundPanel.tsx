import { useEffect, useRef } from 'react';
import { stations } from '../story/radio';
import { pick, skip, usePlaying } from './broadcast';
import { useGame } from './context';
import { channels, levels } from './settings';
import { play } from './sound';

/** Ses ayarları: her kanalın kendi düzeyi ve radyoda parça seçimi. Bağlantı sürerken açılırsa oyun duraklar. */
export function SoundPanel({ inGame, onClose }: { inGame: boolean; onClose: () => void }) {
  const { game, t, locale, settings, change, act } = useGame();
  const dialog = useRef<HTMLDialogElement>(null);
  const playing = usePlaying();
  const at = locale === 'tr' ? 0 : 1;
  const on = settings.radio && settings.sound;
  const pauses = useRef(inGame && game.session !== null && !game.paused);

  useEffect(() => {
    dialog.current?.showModal();
    if (!pauses.current) return;
    act({ type: 'togglePause' });
    return () => act({ type: 'togglePause' });
  }, []);

  return (
    <dialog ref={dialog} className="sound-panel" aria-labelledby="sound-title" onClose={onClose}>
      <h2 id="sound-title">{t('sound.title')}</h2>
      <button type="button" aria-pressed={settings.sound} onClick={() => change({ sound: !settings.sound })}>
        {t('sound.all')}: {t(settings.sound ? 'option.on' : 'option.off')}
      </button>
      <div className="levels">
        {channels.map((c) => (
          <label key={c}>
            <span>{t(`sound.${c}`)}</span>
            <input
              type="range" aria-label={t(`sound.${c}`)} min={0} max={100} step={5} disabled={!settings.sound} value={Math.round(settings[c] * 100)}
              onChange={(e) => change({ [c]: Number(e.target.value) / 100 })}
              onPointerUp={() => (c === 'effects' || c === 'master') && play('pass')}
            />
            <output>%{Math.round(settings[c] * 100)}</output>
          </label>
        ))}
      </div>
      <h3>{t('sound.tracks')}</h3>
      {inGame ? (
        <>
          <div className="stations">
            {stations.map((s) => (
              <section key={s.id} aria-label={s.name[at]}>
                <h4>
                  {s.frequency} {s.name[at]}
                </h4>
                {s.tracks.map((track, i) => (
                  <button
                    key={track.id}
                    type="button"
                    aria-pressed={on && playing?.track === track && !playing.ident}
                    onClick={() => {
                      pick(s, i);
                      change({ station: s.id, radio: true, sound: true });
                    }}
                  >
                    {track.title[at]}
                  </button>
                ))}
              </section>
            ))}
          </div>
          <div className="dialog-actions">
            <button type="button" aria-pressed={on} onClick={() => change(on ? { radio: false } : { radio: true, sound: true })}>
              {t('radio.title')}: {t(on ? 'option.on' : 'option.off')}
            </button>
            <button type="button" disabled={!on || !playing} onClick={() => skip(true)}>
              {t('radio.next')}
            </button>
          </div>
        </>
      ) : (
        <p className="quiet">{t('sound.radioLater')}</p>
      )}
      <div className="dialog-actions">
        <button type="button" className="main" autoFocus onClick={() => dialog.current?.close()}>
          {t('sound.done')}
        </button>
        <button type="button" onClick={() => change({ ...levels, sound: true })}>
          {t('sound.reset')}
        </button>
      </div>
    </dialog>
  );
}
