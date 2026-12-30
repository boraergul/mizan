import { useEffect, useRef } from 'react';
import { releases } from '../core/version';
import { useGame } from './context';

/** Yenilikler: her sürümün numarası, tarihi ve oyuncuya görünen değişiklikleri. */
export function Releases({ onClose }: { onClose: () => void }) {
  const { t, locale } = useGame();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const at = locale === 'tr' ? 0 : 1;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' });

  // Odak alttaki düğmeye giderse uzun liste sondan açılır.
  useEffect(() => {
    dialog.current?.showModal();
    title.current?.focus();
  }, []);

  return (
    <dialog ref={dialog} className="releases" aria-labelledby="releases-title" onClose={onClose}>
      <h2 id="releases-title" ref={title} tabIndex={-1}>{t('version.title')}</h2>
      {releases.map((r) => (
        <section key={r.version}>
          <h3>
            {r.version} <small>{day.format(new Date(r.date))}</small>
          </h3>
          <ul>
            {r.notes.map((note) => (
              <li key={note[0]}>{note[at]}</li>
            ))}
          </ul>
        </section>
      ))}
      <div className="dialog-actions">
        <button type="button" className="main" onClick={() => dialog.current?.close()}>
          {t('version.close')}
        </button>
      </div>
    </dialog>
  );
}
