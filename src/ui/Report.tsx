import { useEffect, useRef } from 'react';
import { missions } from '../core/content';
import { useGame } from './context';

export function Report() {
  const { game, locale, t, act } = useGame();
  const dialog = useRef<HTMLDialogElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const { report } = game;

  useEffect(() => {
    if (!report) return dialog.current?.close();
    dialog.current?.showModal();
    main.current?.focus();
  }, [report]);

  const number = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 1 });
  const total = Object.values(report?.trace ?? {}).reduce((sum, v) => sum + v, 0);
  const parts = Object.entries(report?.trace ?? {}).map(([source, v]) => ({
    name: t(source === 'time' || source === 'download' || source === 'edr' ? `report.${source}` : `app.${source}`),
    v,
  }));

  return (
    <dialog
      ref={dialog}
      className={report?.kind === 'success' ? '' : 'caught'}
      aria-labelledby="report-title"
      onClose={() => report && act({ type: 'closeReport' })}
    >
      {report && (
        <>
          <h2 id="report-title">{t(`report.${report.kind}`)}</h2>
          <p>{t(`report.${report.kind}Text`)}</p>
          <p className="change">
            {t(report.kind === 'success' ? 'report.reward' : 'report.penalty', { credits: Math.abs(report.credits) })}
          </p>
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
          {report.levelUp && (
            <div className="level-up">
              <h3>{t('report.levelUp', { level: report.levelUp })}</h3>
              <p>{t(`level.${report.levelUp}`)}</p>
            </div>
          )}
          <details>
            <summary>{t('report.testTitle')}</summary>
            <ul>
              <li>
                {t('report.firstInside', { seconds: game.firstInsideAt === null ? '—' : Math.round(game.firstInsideAt) })}
              </li>
              <li>{t('report.connected', { seconds: Math.round(report.connectedSeconds) })}</li>
              <li>{t('report.attempts', { attempts: game.attempts })}</li>
            </ul>
          </details>
          <div className="dialog-actions">
            <button ref={main} type="button" className="main" onClick={() => act({ type: 'closeReport' })}>
              {t(report.kind === 'success' ? 'report.close' : 'report.retry')}
            </button>
            {game.completed.length === missions.length && (
              <button type="button" onClick={() => act({ type: 'reset' })}>
                {t('report.reset')}
              </button>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
