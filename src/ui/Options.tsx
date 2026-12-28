import { useGame } from './context';

/** Dil ve ses: başlangıç ekranında ve oyunun içinde aynı düğmeler. */
export function Options({ captions = false }: { captions?: boolean }) {
  const { t, settings, change } = useGame();
  const toggles = captions ? (['sound', 'captions'] as const) : (['sound'] as const);
  return (
    <>
      <div role="group" aria-label={t('ui.language')} className="languages">
        {(['tr', 'en'] as const).map((l) => (
          <button key={l} type="button" lang={l} aria-pressed={settings.locale === l} onClick={() => change({ locale: l })}>
            {l === 'tr' ? 'Türkçe' : 'English'}
          </button>
        ))}
      </div>
      {toggles.map((name) => (
        <button key={name} type="button" aria-pressed={settings[name]} onClick={() => change({ [name]: !settings[name] })}>
          {t(`option.${name}`)}: {t(settings[name] ? 'option.on' : 'option.off')}
        </button>
      ))}
    </>
  );
}
