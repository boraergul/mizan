import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { appWord, commands, commandWord, complete, formatWord, partWord } from '../core/commands';
import { appDef, appDefs, formats, type AppDef } from '../core/content';
import { currentMission, knownApps, type GameEvent } from '../core/game';
import { atPivot, isInside, type Task } from '../core/session';
import { useGame } from './context';
import { play } from './sound';
import { promptOf, type Line } from './store';

const BAR = 28;

function Row({ event }: { event: GameEvent }) {
  const { game, locale, t, submit } = useGame();
  const cells = t(event.key, event.params).split('|');
  const file = event.key === 'event.row.file' ? String(event.params?.file) : null;
  const front = game.session !== null && atPivot(game.session);
  const usable = file && game.session && (front || isInside(game.session)) && !game.paused;
  return (
    <p className={`row ${event.tone}`}>
      {cells.map((cell, i) => (
        <span key={i}>{cell} </span>
      ))}
      {usable && (
        <span className="row-actions">
          {(front ? (['read'] as const) : (['read', 'download'] as const)).map((name) => {
            const command = `${commandWord(name, locale)} ${file}`;
            return (
              <button key={name} type="button" aria-label={command} onClick={() => submit(command)}>
                {commandWord(name, locale)}
              </button>
            );
          })}
        </span>
      )}
    </p>
  );
}

function Entry({ line }: { line: Line }) {
  const { locale, t } = useGame();
  if (line.kind === 'input') {
    return (
      <p className="typed">
        <span>{line.prompt}</span> {line.text}
      </p>
    );
  }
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
  if (line.event.key.startsWith('event.row.')) return <Row event={line.event} />;
  return <p className={line.event.tone}>{t(line.event.key, line.event.params)}</p>;
}

/** Çalışan iş, gerçek bir kabuktaki gibi metinden bir çubukla ilerler. */
function Progress({ task }: { task: Task }) {
  const { t } = useGame();
  const done = 1 - task.remaining / task.total;
  const filled = Math.round(done * BAR);
  const name = task.kind === 'pass' ? t(`app.${task.app}`) : task.file;
  return (
    <p className="working" role="progressbar" aria-label={name} aria-valuenow={Math.round(done * 100)}>
      <span>{name}</span> [<b>{'█'.repeat(filled)}</b>
      <i>{'░'.repeat(BAR - filled)}</i>] {String(Math.round(done * 100)).padStart(3)}%{'  '}
      {t('shell.seconds', { seconds: Math.ceil(task.remaining) })}
    </p>
  );
}

export function Shell({ lines, onOptions }: { lines: Line[]; onOptions: (options: string[]) => void }) {
  const { game, locale, t, submit } = useGame();
  const [text, setText] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(0);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const { session } = game;
  const task = session?.task ?? null;

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [lines, task === null]);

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

  const word = (name: Parameters<typeof commandWord>[0]) => commandWord(name, locale);
  const mission = currentMission(game);
  const quick: string[] = [];
  if (!session) {
    if (!game.missionId) quick.push(word('mail'), `${word('upgrade')} ${partWord('bellek', locale)}`);
    else {
      quick.push(word('scan'), word('connect'));
      if (game.scanned) quick.push(...knownApps(game, mission).map((id) => `${word('renew')} ${appWord(id, locale)}`));
    }
    quick.push(word('processes'), word('machine'));
  } else if (!isInside(session)) {
    if (atPivot(session)) {
      quick.push(word('list'), ...(mission?.pivot?.hosts ?? []).map((h) => `${word('jump')} ${h}`));
    } else {
      // Sıra sabittir ve kalan katmanlara bakmaz: düğmeler sıradaki uygulamayı ele vermez. 1. bölüm yardım eder.
      const types = session.layers.slice(session.passed).map((l) => l.type);
      const fits = (a: AppDef) => a.passes.length > 0 && (mission?.chapter !== 1 || a.passes.some((p) => types.includes(p)));
      quick.push(...appDefs.filter((a) => game.apps[a.id] > 0 && fits(a)).map((a) => appWord(a.id, locale)));
      if (mission?.waf && game.running.includes('cevirici')) quick.push(...formats.map((f) => `${word('format')} ${formatWord(f, locale)}`));
      quick.push(...game.running.filter((id) => appDef(id).passes.length === 0).map((id) => `${word('kill')} ${appWord(id, locale)}`));
    }
    quick.push(word('disconnect'));
  } else {
    quick.push(word('list'), word('disconnect'));
  }
  if (game.hints.length > 0) quick.push(word('hint'));
  quick.push(word('help'));

  return (
    <div className="shell" onClick={() => !getSelection()?.toString() && input.current?.focus({ preventScroll: true })}>
      <div className="log" ref={log} role="log" tabIndex={0} aria-label={t('shell.output')}>
        {lines.map((line) => (
          <Entry key={line.id} line={line} />
        ))}
        {task && <Progress task={task} />}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <span aria-hidden="true">{promptOf(game)}</span>
        <input
          ref={input}
          value={text}
          onChange={(e) => {
            play('key');
            setText(e.target.value);
          }}
          onKeyDown={onKeyDown}
          aria-label={t('shell.input')}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          autoFocus
        />
      </form>
      <div className="quick" role="group" aria-label={t('shell.quick')}>
        {quick.map((command) => (
          <button
            key={command}
            type="button"
            disabled={game.paused || game.report !== null}
            onClick={() => submit(command)}
          >
            {command}
          </button>
        ))}
      </div>
    </div>
  );
}
