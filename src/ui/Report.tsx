import { useEffect, useRef } from 'react';
import type { ModuleId } from '../core/content';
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
  const parts = report
    ? [
        ...Object.entries(report.traceByModule).map(([id, v]) => ({ name: t(`module.${id as ModuleId}`), v })),
        { name: t('report.byTime'), v: report.traceByTime },
      ]
    : [];

  return (
    <dialog
      ref={dialog}
      className={report?.kind}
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
                <b style={{ width: `${(v / report.trace) * 100}%` }} />
                <span>{number(v)}</span>
              </li>
            ))}
            <li className="sum">
              <span>{t('report.total')}</span>
              <i />
              <span>{number(report.trace)}</span>
            </li>
          </ul>
          <details>
            <summary>{t('report.testTitle')}</summary>
            <ul>
              <li>
                {t('report.firstTool', { seconds: game.firstToolAt === null ? '—' : Math.round(game.firstToolAt) })}
              </li>
              <li>{t('report.connected', { seconds: Math.round(report.connectedSeconds) })}</li>
              <li>{t('report.attempts', { attempts: game.attempts })}</li>
            </ul>
          </details>
          <div className="dialog-actions">
            <button ref={main} type="button" className="main" onClick={() => act({ type: 'closeReport' })}>
              {t(report.kind === 'success' ? 'report.close' : 'report.retry')}
            </button>
            {report.kind === 'success' && (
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
