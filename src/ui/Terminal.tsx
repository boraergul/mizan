import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { commands, commandWord, complete, moduleWord } from '../core/commands';
import { isInside } from '../core/session';
import { useGame } from './context';
import type { Line } from './store';

function Entry({ line }: { line: Line }) {
  const { locale, t } = useGame();
  if (line.kind === 'input') return <p className="typed">{line.text}</p>;
  if (line.kind === 'help') {
    return (
      <dl>
        {commands.map((c) => (
          <div key={c.name}>
            <dt>{c[locale]}</dt>
            <dd>{t(`help.${c.name}`)}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return <p className={line.event.tone}>{t(line.event.key, line.event.params)}</p>;
}

export function Terminal({ lines, onOptions }: { lines: Line[]; onOptions: (options: string[]) => void }) {
  const { game, locale, t, submit, act } = useGame();
  const [text, setText] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(0);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [lines]);

  const send = () => {
    if (!text.trim()) return;
    submit(text.trim());
    const next = [...history, text.trim()];
    setHistory(next);
    setCursor(next.length);
    setText('');
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.min(history.length, Math.max(0, cursor + (e.key === 'ArrowUp' ? -1 : 1)));
      setCursor(next);
      setText(history[next] ?? '');
    }
    // Boş satırda Sekme odağı taşır; klavyeyle gezen oyuncu burada takılmaz.
    if (e.key === 'Tab' && !e.shiftKey && text.trim()) {
      e.preventDefault();
      const result = complete(text, locale, game);
      setText(result.text);
      if (result.options.length > 1) onOptions(result.options);
    }
  };

  const { session } = game;
  const task = session?.task ?? null;
  const blocked = game.paused || game.report !== null;
  const button = (command: string, label: string, disabled = false) => (
    <button key={command} type="button" disabled={blocked || disabled} onClick={() => submit(command)}>
      {label}
    </button>
  );

  return (
    <section className="panel terminal" aria-labelledby="terminal-title">
      <h2 id="terminal-title">{t('terminal.title')}</h2>
      <div className="log" ref={log} role="log" tabIndex={0} aria-labelledby="terminal-title">
        {lines.map((line) => (
          <Entry key={line.id} line={line} />
        ))}
      </div>
      <div className="progress" aria-hidden={!task}>
        {task && (
          <>
            <span>
              {task.kind === 'pass'
                ? t('terminal.progress.pass', { module: { key: `module.${task.module}` } })
                : t('terminal.progress.download', { file: task.file })}
            </span>
            <progress max={task.total} value={task.total - task.remaining} aria-label={t('terminal.title')} />
          </>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <span aria-hidden="true">›</span>
        <input
          id="command"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          aria-label={t('terminal.input')}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          autoFocus
        />
      </form>
      <div className="actions">
        {game.completed && (
          <button type="button" disabled={blocked} onClick={() => act({ type: 'reset' })}>
            {t('report.reset')}
          </button>
        )}
        {!session && !game.completed && button(commandWord('scan', locale), t('action.scan'))}
        {!session && !game.completed && button(commandWord('connect', locale), t('action.connect'))}
        {session &&
          !isInside(session) &&
          game.tool.map((id) =>
            button(
              `${commandWord('run', locale)} ${moduleWord(id, locale)}`,
              t('action.run', { module: { key: `module.${id}` } }),
              task !== null,
            ),
          )}
        {session && isInside(session) && button(commandWord('list', locale), t('action.list'))}
        {session && button(commandWord('disconnect', locale), t('action.disconnect'))}
      </div>
    </section>
  );
}
