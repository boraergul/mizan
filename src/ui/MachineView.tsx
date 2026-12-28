import { useEffect, useRef, useState } from 'react';
import { partIds, type PartId } from '../core/content';
import type { Param } from '../core/game';
import { nextPart, partAt } from '../core/rules';
import { useGame } from './context';
import { createScene, type Scene } from './scene';

export function MachineView() {
  const { game, t, act } = useGame();
  const { machine, session } = game;
  const [chosen, setChosen] = useState<PartId>('islemci');
  const [failed, setFailed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);

  useEffect(() => {
    try {
      scene.current = createScene(canvas.current!, setChosen);
    } catch {
      setFailed(true);
    }
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  useEffect(() => scene.current?.setMachine(machine), [machine]);
  useEffect(() => scene.current?.select(chosen), [chosen]);
  const load = session?.task?.kind ?? null;
  useEffect(() => scene.current?.setLoad(load), [load]);

  const value = (part: PartId, level: number): string => {
    const v = partAt(part, level).value;
    const shown: Param = part === 'bellek' ? { gb: v } : v;
    return part === 'bellek' ? t('ram', { ram: shown }) : t(`machine.value.${part}`, { value: shown });
  };

  return (
    <div className="machine">
      <div className="scene">
        {failed ? (
          <p>{t('machine.noScene')}</p>
        ) : (
          <>
            <canvas ref={canvas} role="img" aria-label={t('machine.scene')} />
            <p className="quiet">{t('machine.drag')}</p>
          </>
        )}
      </div>
      <ul className="parts">
        {partIds.map((part) => {
          const open = part === chosen;
          const offer = nextPart(machine, part);
          const missing = offer ? offer.price - game.credits : 0;
          const why = session
            ? t('machine.locked')
            : offer?.blockedBy
              ? t('machine.needsBoard')
              : missing > 0
                ? t('machine.short', { missing })
                : null;
          return (
            <li key={part} className={open ? 'open' : ''}>
              <button type="button" className="part" aria-expanded={open} onClick={() => setChosen(part)}>
                <span>{t(`part.${part}`)}</span>
                <strong>{partAt(part, machine[part]).name}</strong>
                <span className="mono">{value(part, machine[part])}</span>
              </button>
              {open && (
                <div className="offer">
                  <p>{t(`machine.about.${part}`)}</p>
                  {offer ? (
                    <>
                      <p>
                        {t('machine.next')}: <strong>{partAt(part, offer.level).name}</strong>, {value(part, offer.level)}
                      </p>
                      <button
                        type="button"
                        className="main"
                        disabled={why !== null || game.paused}
                        onClick={() => act({ type: 'upgrade', part })}
                      >
                        {t('machine.upgrade', { price: offer.price })}
                      </button>
                      {why && <p className="quiet">{why}</p>}
                    </>
                  ) : (
                    <p className="quiet">{t('machine.top')}</p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
