import { useEffect, useRef, useState } from 'react';
import { appDefs, missions } from '../core/content';
import { hasText } from '../i18n';
import { useGame } from './context';

/** Görev raporu ve hikâye seçimi. Seçim bekliyorsa pencere seçim yapılmadan kapanmaz. */
export function Report() {
  const { game, locale, t, act } = useGame();
  const dialog = useRef<HTMLDialogElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const { report, asking } = game;
  const [answered, setAnswered] = useState<string | null>(null);
  const open = report !== null || asking !== null || answered !== null;

  useEffect(() => {
    if (!open) return dialog.current?.close();
    if (!dialog.current?.open) dialog.current?.showModal();
    main.current?.focus();
  }, [open, asking]);

  const number = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 1 });
  const total = Object.values(report?.trace ?? {}).reduce((sum, v) => sum + v, 0);
  const parts = Object.entries(report?.trace ?? {}).map(([source, v]) => ({
    name: t(appDefs.some((a) => a.id === source) ? `app.${source}` : `report.${source}`),
    v,
  }));
  const close = () => {
    if (asking) return;
    setAnswered(null);
    if (report) act({ type: 'closeReport' });
  };
  const question = missions.find((m) => m.id === asking);
  const success = report?.kind === 'success';

  return (
    <dialog
      ref={dialog}
      className={!report || success ? '' : 'caught'}
      aria-labelledby="report-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      // Tarayıcı ikinci Escape'te pencereyi sormadan kapatır; seçim bekliyorsa yeniden açılır.
      onClose={() => (asking ? dialog.current?.showModal() : open && close())}
    >
      {open && (
        <>
          <h2 id="report-title">{t(report ? `report.${report.kind}` : 'choice.title')}</h2>
          {report && !answered && (
            <>
              <p>{t(`report.${report.kind}Text`)}</p>
              <p className="change">{t(success ? 'report.reward' : 'report.penalty', { credits: Math.abs(report.credits) })}</p>
              {report.sale > 0 && <p>{t('report.sale', { name: game.listing?.name ?? '', credits: report.sale })}</p>}
              {report.gained.map((id) => (
                <p key={id}>{t('report.gained', { app: t(`app.${id}`), version: `${game.apps[id]}.0` })}</p>
              ))}
            </>
          )}
          {report && !question && !answered && (
            <>
              <h3>{t('report.traceTitle')}</h3>
              <ul className="breakdown">
                {parts.map(({ name, v }) => (
                  <li key={name}>
                    <span>{name}</span>
                    <b style={{ width: `${(v / total) * 100}%` }} />
                    <span>{number(v)}</span>
                  </li>
                ))}
                <li className="sum">
                  <span>{t('report.total')}</span>
                  <i />
                  <span>{number(total)}</span>
                </li>
              </ul>
            </>
          )}
          {report && !answered && report.notes.map((n) => <p key={n.key + JSON.stringify(n.params)}>{t(n.key, n.params)}</p>)}
          {report && report.hints.length > 0 && (
            <div className="hints">
              <h3>{t('hint.title')}</h3>
              <ul>
                {report.hints.map((h) => (
                  <li key={h.key}>{t(h.key, h.params)}</li>
                ))}
              </ul>
              {game.fails < 3 && <p className="quiet">{t('hint.more')}</p>}
            </div>
          )}
          {question && (
            <div className="choice">
              <h3>{t(`choice.${question.id}`)}</h3>
              {question.choice!.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    setAnswered(`choice.${question.id}.${o.id}`);
                    act({ type: 'choose', option: o.id });
                  }}
                >
                  {t(`choice.${question.id}.${o.id}`)}
                  {o.faction && <small>{t('choice.gives', { faction: t(`faction.${o.faction}`) })}</small>}
                </button>
              ))}
              <p className="quiet">{t('choice.once')}</p>
            </div>
          )}
          {answered && (
            <>
              <p className="answer">{t(`${answered}.after`)}</p>
            </>
          )}
          {report?.levelUp && !question && (
            <div className="level-up">
              <h3>{t('report.levelUp', { level: report.levelUp })}</h3>
              <p>{t(hasText(`level.${report.levelUp}`) ? `level.${report.levelUp}` : 'level.more')}</p>
            </div>
          )}
          {!question && (
            <div className="dialog-actions">
              <button ref={main} type="button" className="main" onClick={close}>
                {t(answered ? 'choice.done' : success ? 'report.close' : 'report.retry')}
              </button>
            </div>
          )}
        </>
      )}
    </dialog>
  );
}
