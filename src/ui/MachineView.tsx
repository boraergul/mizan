import { useEffect, useRef, useState } from 'react';
import { cases, partIds, type PartId } from '../core/content';
import { partEffect, partWhy } from '../core/effects';
import { levelOf } from '../core/game';
import { caseOf, findPart, nextPart, partAt } from '../core/rules';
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

  const place = caseOf(machine);
  /** Kasanın değeri kendi yuvalarıdır, öteki parçalarınki şimdiki kasaya göredir. */
  const value = (part: PartId, level: number): string => {
    const found = findPart(machine, part, level);
    if (!found) return t('machine.absent');
    if (part === 'kasa') return t(found.value === 1 ? 'machine.value.kasa1' : 'machine.value.kasa', { cpus: found.value, slots: found.count });
    if (part === 'islemci') return t('machine.value.islemci', { count: found.count, value: found.value });
    if (part === 'bellek') return t('machine.value.bellek', { ram: { gb: found.value }, used: found.count, slots: place.slots });
    if (part === 'anakart') return place.id === 'masaustu' ? t('machine.value.anakart', { value: found.value }) : '';
    return t('speed', { speed: { mbps: found.value } });
  };

  const effect = (part: PartId, level: number): string => {
    const found = partEffect(machine, part, level);
    return found ? t(found.key, found.params) : '';
  };

  return (
    <div className="machine">
      <div className="scene">
        {failed ? (
          <p>{t('machine.noScene')}</p>
        ) : (
          <>
            <canvas ref={canvas} role="img" aria-label={t('machine.scene', { name: place.name })} />
            <p className="quiet">{t('machine.drag')}</p>
          </>
        )}
      </div>
      <ul className="parts">
        {partIds.map((part) => {
          const open = part === chosen;
          const offer = nextPart(machine, part, levelOf(game));
          const missing = offer ? offer.price - game.credits : 0;
          const why = session
            ? t('machine.locked')
            : offer?.blockedBy === 'level'
              ? t('machine.level', { level: cases[offer.level - 1]!.level })
            : offer?.blockedBy
              ? t('machine.needsBoard')
              : missing > 0
                ? t('machine.short', { missing })
                : null;
          return (
            <li key={part} className={open ? 'open' : ''}>
              <button type="button" className="part" aria-expanded={open} onClick={() => setChosen(part)}>
                <span>{t(`part.${part}`)}</span>
                <strong>{findPart(machine, part)?.name ?? '—'}</strong>
                <span className="mono">{value(part, machine[part])}</span>
                <span className="effect">{effect(part, machine[part])}</span>
              </button>
              {open && (
                <div className="offer">
                  <p>{t(machine[part] > 0 ? partWhy(machine, part) : 'machine.about.fiber')}</p>
                  {offer ? (
                    <>
                      <p>
                        {t('machine.next')}: <strong>{partAt(machine, part, offer.level).name}</strong>, {value(part, offer.level)}
                      </p>
                      <p>{effect(part, offer.level)}</p>
                      <p>{t(partWhy(machine, part, offer.level))}</p>
                      <button
                        type="button"
                        className="main"
                        disabled={why !== null || game.paused}
                        onClick={() => act({ type: 'upgrade', part })}
                      >
                        {t(part === 'kasa' || machine[part] === 0 ? 'machine.buy' : 'machine.upgrade', { price: offer.price })}
                      </button>
                      {offer.trade > 0 && <p className="quiet">{t('machine.trade', { trade: offer.trade })}</p>}
                      {why && <p className="quiet">{why}</p>}
                    </>
                  ) : (
                    <p className="quiet">{t(part === 'fiber' && place.parts.fiber.length === 0 ? 'machine.noFiber' : 'machine.top')}</p>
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
