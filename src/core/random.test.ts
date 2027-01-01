import { expect, it } from 'vitest';
import { appDefs, balance, factionIds, formats, missions, partIds, proxies } from './content';
import { currentMission, newGame, nextStep, openMissions, ramFree, reduce, type Action, type GameState } from './game';
import { proxyKinds, slots } from './proxies';
import { restore, serialize } from './save';
import { traceOf } from './session';
import { doneBefore, rich } from './testkit';

/** Rastgele basan oyuncu: hangi sırayla ne yaparsa yapsın oyun bozulmaz, para ve bellek eksiye düşmez. */
it.each([1, 2, 3, 4, 5, 6])('rastgele 20.000 eylem oyunu bozmaz (%i)', (seed) => {
  let r = seed * 7919;
  const rnd = (n: number) => (r = (r * 48271) % 2147483647) % n;
  const pick = <T,>(list: readonly T[]): T => list[rnd(list.length)]!;
  const start = pick(missions).id;
  let s: GameState = seed === 1 ? newGame() : rich({ completed: doneBefore(start), credits: 20000, name: 'x' });
  const apps = appDefs.map((a) => a.id);
  const names = () => [...(currentMission(s)?.files ?? []), ...(currentMission(s)?.pivot?.files ?? [])].map((f) => f.name);
  for (let i = 0; i < 20000; i++) {
    const m = currentMission(s);
    const options: (() => Action)[] = [
      () => ({ type: 'accept', mission: pick(openMissions(s)).id }),
      () => ({ type: 'scan' }), () => ({ type: 'connect' }), () => ({ type: 'list' }), () => ({ type: 'hint' }),
      () => ({ type: 'run', app: pick(apps) }), () => ({ type: 'run', app: pick(apps) }), () => ({ type: 'run', app: pick(apps) }),
      () => ({ type: 'kill', app: pick(apps) }), () => ({ type: 'develop', app: pick(apps) }), () => ({ type: 'renew', app: pick(apps) }),
      () => ({ type: 'upgrade', part: pick(partIds) }), () => ({ type: 'toggleHop', proxy: pick([...proxies, ...slots]).id }), () => ({ type: 'buyProxy', kind: pick(proxyKinds) }),
      () => ({ type: 'read', file: pick([...names(), 'yok.txt']) }), () => ({ type: 'download', file: pick([...names(), 'yok.txt']) }),
      () => ({ type: 'format', format: pick(formats) }), () => ({ type: 'jump', host: pick([...(m?.pivot?.hosts ?? []), 'yok']) }),
      () => ({ type: 'join', faction: pick(factionIds) }), () => ({ type: 'release', name: 'A' }), () => ({ type: 'deliver' }),
      () => ({ type: 'tick', seconds: rnd(8) }), () => ({ type: 'tick', seconds: rnd(8) }), () => ({ type: 'tick', seconds: rnd(40) }),
      () => ({ type: 'closeReport' }), () => ({ type: 'sceneDone' }), () => ({ type: 'togglePause' }), () => ({ type: 'togglePause' }),
      () => ({ type: 'choose', option: missions.find((x) => x.id === s.asking)?.choice?.[rnd(2)]?.id ?? 'yok' }),
      ...(rnd(12) === 0 ? [(): Action => ({ type: 'disconnect' })] : []),
    ];
    s = reduce(s, pick(options)()).state;
    if (s.credits < 0 || ramFree(s) < 0 || !Number.isFinite(s.clock)) throw new Error(`${i}: para ${s.credits}, bellek ${ramFree(s)}`);
    if (s.session && traceOf(s.session) >= balance.traceMax + 60) throw new Error(`${i}: iz ${traceOf(s.session)}`);
    nextStep(s);
    if (i % 500 === 0) expect(restore(serialize(s)), `${i}`).not.toBeNull();
  }
  // Oyuncu ne yapmış olursa olsun sıradaki işi alabilir.
  if (s.paused) s = reduce(s, { type: 'togglePause' }).state;
  if (s.session) s = reduce(s, { type: 'disconnect' }).state;
  if (s.asking) s = reduce(s, { type: 'choose', option: missions.find((x) => x.id === s.asking)!.choice![0]!.id }).state;
  s = reduce(s, { type: 'closeReport' }).state;
  while (s.scene) s = reduce(s, { type: 'sceneDone' }).state;
  const next = openMissions(s).at(-1)!;
  expect(reduce(s, { type: 'accept', mission: next.id }).state.missionId).toBe(next.id);
});
