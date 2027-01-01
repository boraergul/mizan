import { stations } from '../story/radio';
import { useGame } from './context';
import { RAIN } from './settings';
import { skip, stationOf, usePlaying } from './broadcast';

/** Pencere başlığındaki radyo: istasyon, çalan parça, sıradaki ve ses. */
export function Radio() {
  const { t, locale, settings, change } = useGame();
  const playing = usePlaying();
  const at = locale === 'tr' ? 0 : 1;
  const on = settings.radio && settings.sound;
  const station = stationOf(settings.station);
  const live = on && playing?.station === station ? playing : null;
  return (
    <div className="radio" role="group" aria-label={t('radio.title')}>
      <button
        type="button"
        aria-pressed={on}
        aria-label={t('radio.power')}
        title={t('radio.power')}
        onClick={() => change(on ? { radio: false } : { radio: true, sound: true })}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={on ? 'M8 5v14M16 5v14' : 'M8 5l11 7-11 7z'} />
        </svg>
      </button>
      <select aria-label={t('radio.station')} value={station.id} onChange={(e) => change({ station: e.target.value, radio: true, sound: true })}>
        {stations.map((s) => (
          <option key={s.id} value={s.id}>
            {s.frequency} {s.name[at]}
          </option>
        ))}
      </select>
      <span className="playing" title={station.mood[at]}>
        {!on ? t('option.off') : live?.ident ? t('radio.host') : live ? live.track.title[at] : station.mood[at]}
      </span>
      <button type="button" disabled={!live} aria-label={t('radio.next')} title={t('radio.next')} onClick={() => skip(true)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 5l9 7-9 7zM18 5v14" />
        </svg>
      </button>
      <input
        type="range" min={0} max={100} step={5} aria-label={t('radio.volume')} title={t('radio.volume')} disabled={!on}
        value={Math.round(settings.volume * 100)} onChange={(e) => change({ volume: Number(e.target.value) / 100 })}
      />
      <button
        type="button"
        aria-pressed={settings.sound && settings.ambience > 0}
        aria-label={t('sound.rainToggle')}
        title={t('sound.rainToggle')}
        onClick={() => change(settings.sound && settings.ambience > 0 ? { ambience: 0 } : { ambience: settings.ambience || RAIN, sound: true })}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" />
        </svg>
      </button>
    </div>
  );
}
