import { appDefs, balance, cases, chapterOf, factionMissions, missions, partIds, type AppId, type FactionId, type Machine, type Mission } from './content';
import { currentMission, hopsOf, isInvited, levelOf, newGame, openMissions, orderOf, reduce, type Action, type GameState } from './game';
import { appFor, nextPart, nextVersion, tooBig } from './rules';
import type { Hop } from './proxies';
import { atPivot, isInside, siemLeft } from './session';

/** Testlerin ortak yardımcıları; oyunun kendisi kullanmaz. */

export function play(actions: Action[], from: GameState = newGame()) {
  let state = from;
  let keys: string[] = [];
  for (const a of actions) {
    const step = reduce(state, a);
    state = step.state;
    keys = step.events.map((e) => e.key);
  }
  return { state, keys };
}

/** Kasanın bütün parçaları en üst seviyede. */
export function topMachine(kasa: number): Machine {
  const { parts } = cases[kasa - 1]!;
  return { kasa, ...Object.fromEntries(Object.entries(parts).map(([id, ladder]) => [id, ladder.length])) } as Machine;
}

export const tick = (seconds: number): Action => ({ type: 'tick', seconds });
export const rich = (over: Partial<GameState> = {}): GameState => ({ ...newGame(), credits: 5000, ...over });

/** Bu hikâye görevinden önce bitmiş olması gerekenler. */
export function doneBefore(missionId: string): string[] {
  return missions.slice(0, missions.findIndex((m) => m.id === missionId)).map((m) => m.id);
}
/** İşin katmanlarını sırasıyla geçen uygulamalar. */
export const appsOf = (missionId: string): AppId[] => everyJob.find((m) => m.id === missionId)!.layers.map((l) => appFor(l.type));
export const everyJob: Mission[] = [...missions, ...factionMissions];

/**
 * Açık işi hatasız oynar; `reading` saniye dosya okumaya ayrılır. SIEM varsa bekler ya da Geciktirici'ye
 * güvenir, ara makinede doğru makineye atlar.
 */
export function perfectFrom(from: GameState, missionId: string, reading = 45, log: Action[] = []): GameState {
  let state = from;
  const go = (...actions: Action[]) => {
    log.push(...actions);
    state = play(actions, state).state;
  };
  // İş kabul edilince rota boşalır; verilen rota yeniden kurulur.
  go({ type: 'accept', mission: missionId }, ...from.route.filter(() => from.missionId !== missionId).map((proxy): Action => ({ type: 'toggleHop', proxy })), { type: 'scan' });
  const mission = openMissions(from).find((m) => m.id === missionId)!;
  if (mission.waf && state.apps.cevirici) go({ type: 'run', app: 'cevirici' }, { type: 'format', format: mission.waf });
  if (mission.bekci) go(...state.lastApps.slice(0, balance.renewals).map((app): Action => ({ type: 'renew', app })));
  go({ type: 'connect' });
  for (let i = 0; i < 160 && state.session && !isInside(state.session); i++) {
    const { session } = state;
    if (session.task) go(tick(session.task.remaining));
    else if (atPivot(session)) go(tick(15), { type: 'jump', host: mission.pivot!.target });
    else if (siemLeft(session) > 0 && !state.running.includes('geciktirici')) go(tick(siemLeft(session) + 0.01));
    else go({ type: 'run', app: appFor(session.layers[session.passed]!.type) });
  }
  if (!state.session || !currentMission(state)) return state;
  go(tick(reading), { type: 'download', file: mission.objectiveFile });
  go(tick(state.session?.task?.remaining ?? 0));
  return state;
}

export const perfect = (missionId: string, over: Partial<GameState> = {}): GameState =>
  perfectFrom(rich({ completed: doneBefore(missionId), running: [], ...over }), missionId);

const helpers: readonly AppId[] = ['susturucu', 'gozcu', 'kilif', 'oyalayici', 'geciktirici', 'dagitici', 'cifthat', 'esleyici'];

/** Açık uygulamaları istenen hâle getirir; eski zincirin belleği de boşalır. */
function setUp(from: GameState, running: readonly AppId[]): Action[] {
  return [
    ...from.route.map((proxy): Action => ({ type: 'toggleHop', proxy })),
    ...from.running.filter((id) => !running.includes(id)).map((app): Action => ({ type: 'kill', app })),
    ...running.filter((id) => !from.running.includes(id)).map((app): Action => ({ type: 'run', app })),
  ];
}

/** En uzun dayanan ve en az yavaşlatan rotalar. */
function routes(from: GameState): string[][] {
  const open = hopsOf(from).filter((h) => !h.burned);
  const by = (score: (h: Hop) => number) => [...open].sort((a, b) => score(b) - score(a)).map((h) => h.id);
  const long = by((h) => h.seconds);
  const light = by((h) => h.seconds / -Math.log(h.speed));
  const all = [4, 3, 2, 1].flatMap((n) => [long.slice(0, n), light.slice(0, n)]);
  return all.filter((route, i) => all.findIndex((r) => r.join() === route.join()) === i);
}

/** Eldeki donanımla işi bitiren ilk hazırlığı bulur ve oynar. */
function attempt(from: GameState, mission: Mission): { state: GameState; log: Action[] } | null {
  const owned = helpers.filter((id) => from.apps[id] > 0);
  const sets = [owned, ...owned.map((id) => owned.filter((x) => x !== id)), owned.slice(0, 2), owned.slice(0, 1), []];
  for (const running of sets) {
    for (const route of from.apps.zincir && mission.alarmAt ? [...routes(from), []] : [[]]) {
      const log = setUp(from, running);
      const ready = { ...play(log, from).state, route };
      // Kıl payı geçilen iş sayılmaz: 5 saniye fazla okuyan da çıkabilmeli.
      if (!perfectFrom(ready, mission.id, 50).hasObjective) continue;
      const state = perfectFrom(ready, mission.id, 45, log);
      log.push({ type: 'disconnect' });
      return { state: play([{ type: 'disconnect' }], state).state, log };
    }
  }
  return null;
}

/**
 * Hikâyeyi baştan sona oynar: her işe yetinceye kadar en ucuz yükseltmeyi alır, parası yetmezse sözleşme
 * yapar. `caught` her işte ödenen yakalanma cezası sayısıdır. `faction` verilirse ona yakın seçimleri yapar,
 * davet gelince katılır, özel görevleri ve siparişleri de tamamlar, aracını pazarda satar.
 */
export function career({ caught = 0, faction = null, ending = 'sehir' }: { caught?: number; faction?: FactionId | null; ending?: string } = {}) {
  let s = newGame();
  const log: Action[] = [];
  const sideJobs: number[] = [];
  const go = (...actions: Action[]) => {
    log.push(...actions);
    s = play(actions, s).state;
  };
  const adopt = (won: { state: GameState; log: Action[] }) => {
    log.push(...won.log);
    s = won.state;
  };
  const closeUp = (mission: Mission) => {
    if (s.asking) {
      const own = mission.choice!.find((c) => c.faction === faction && faction) ?? mission.choice!.find((c) => c.id === ending) ?? mission.choice![0]!;
      go({ type: 'choose', option: own.id });
    }
    go({ type: 'closeReport' });
    while (s.scene) go({ type: 'sceneDone' });
  };
  const win = (mission: Mission): number => {
    let count = 0;
    let won = attempt(s, mission);
    while (!won) {
      // Yeni kasa açıldıysa eskisine yalnızca ucuz parça alınır.
      const newCase = nextPart(s.machine, 'kasa', levelOf(s));
      const worth = newCase?.blockedBy === null ? newCase.price / 2 : Infinity;
      const offers = [
        ...partIds.flatMap((part) => {
          const o = nextPart(s.machine, part, levelOf(s));
          return o && (part === 'kasa' || o.price <= worth) && !o.blockedBy ? [{ price: o.price, buy: { type: 'upgrade', part } as const }] : [];
        }),
        ...appDefs.flatMap((a) => {
          const o = nextVersion(s.apps, a.id);
          return o && !a.faction && a.level <= levelOf(s) && a.id !== 'dedektor' && !tooBig(s.machine, s.apps, a.id, o.level) ? [{ price: o.price, buy: { type: 'develop', app: a.id } as const }] : [];
        }),
      ].sort((x, y) => x.price - y.price);
      const next = offers[0];
      if (!next) throw new Error(`${mission.id} her şeyle bile geçilemiyor`);
      while (s.credits < next.price) {
        // Sözleşme henüz zor geliyorsa biten bir işi yeniden oynar.
        const jobs = openMissions(s).filter((m) => m.kind === 'contract' || s.completed.includes(m.id)).reverse();
        let extra: { job: Mission; won: NonNullable<ReturnType<typeof attempt>> } | null = null;
        for (const job of jobs) {
          const done = attempt(s, job);
          if (done) {
            extra = { job, won: done };
            break;
          }
        }
        if (!extra) throw new Error(`${mission.id} öncesi ek iş kalmadı`);
        adopt(extra.won);
        closeUp(extra.job);
        count++;
      }
      go(next.buy);
      won = attempt(s, mission);
    }
    adopt(won);
    closeUp(mission);
    return count;
  };
  for (const mission of missions) {
    s = { ...s, credits: s.credits - Math.min(s.credits, caught * Math.round(chapterOf(mission).baseReward * balance.caughtPenaltyRate)) };
    if (faction) {
      if (!s.faction && isInvited(s, faction)) go({ type: 'join', faction });
      for (const own of openMissions(s).filter((m) => m.kind === 'faction' && !s.completed.includes(m.id))) win(own);
      if (orderOf(s)?.needs.every((n) => s.apps[n.app] >= n.version)) go({ type: 'deliver' });
      if (play([{ type: 'release', name: 'Fener' }], s).keys[0] === 'event.released') go({ type: 'release', name: s.listing ? '' : 'Fener' });
    }
    sideJobs.push(win(mission));
  }
  return { state: s, log, sideJobs };
}
