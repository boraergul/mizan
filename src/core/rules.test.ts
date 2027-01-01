import { describe, expect, it } from 'vitest';
import { cases, type Layer, type Machine } from './content';
import { newGame } from './game';
import { cpuSpeed, crewSpeed, downloadDuration, netMbps, newMachine, nextPart, onFiber, passDuration, powerAt, ramUsed, routeMbps, trackSeconds } from './rules';
import { advance, openSession, siemLeft, startDownload, startPass, traceOf, type Session, type Setup } from './session';
import { topMachine } from './testkit';

const layers: Layer[] = [
  { type: 'duvar', level: 2, port: 443, gates: 1 },
  { type: 'kimlik', level: 2, port: 22, gates: 1 },
  { type: 'kayit', level: 2, port: 514, gates: 1 },
];
const open = (traceLimit = 100, speed = 1, over: Partial<Setup> = {}) => openSession({ layers, monitoring: 1.1, traceLimit, speed, mbps: 10, edrSeconds: null, alarmAt: null, siemSeconds: null, soarAt: null, pivotAt: null, windowSeconds: null, failoverSeconds: null, cutAt: null, cpus: 1, fiber: false, known: [], trackSeconds: 10, ...over });
const machine: Machine = newMachine(1);

/** Bütün katmanları 2. sürüm uygulamalarla geçer, sonra toplam süre dolana kadar bağlı kalır. */
function play(seconds: number, silenced: boolean) {
  let s = open();
  for (const app of ['tunel', 'kirici', 'temizleyici'] as const) {
    s = startPass(s, app, 2);
    s = advance(s, s.task!.remaining, { silenced }).session;
  }
  return advance(s, seconds - s.elapsed, { silenced }).session;
}

describe('güç ve süre', () => {
  it('her sürüm bir öncekinin 1,6 katı güçlüdür', () => {
    expect(powerAt(1)).toBe(10);
    expect(powerAt(2)).toBeCloseTo(16);
  });
  it('denk uygulama katmanı 10 saniyede, bir sürüm geride olan 16 saniyede geçer', () => {
    expect(passDuration(layers[0]!, 2, 1)).toBeCloseTo(10);
    expect(passDuration(layers[0]!, 1, 1)).toBeCloseTo(16);
  });
  it('işlemci hızı süreyi böler', () => {
    const speed = cpuSpeed({ ...machine, islemci: 2 });
    expect(speed).toBeCloseTo(1.3);
    expect(passDuration(layers[0]!, 2, speed)).toBeCloseTo(10 / 1.3);
  });
  it('10 MB dosya 10 Mb/sn hatta 8 saniyede iner', () => {
    expect(downloadDuration(10, 10)).toBe(8);
  });
});

describe('donanım', () => {
  it('sistem ve çalışan uygulamalar belleği doldurur', () => {
    expect(ramUsed(['radyo', 'tunel'], newGame().apps)).toBe(600 + 1200 + 1000);
  });
  it('3. seviye parça eski anakarta takılmaz', () => {
    expect(nextPart(machine, 'bellek')).toMatchObject({ level: 2, blockedBy: null });
    expect(nextPart({ ...machine, bellek: 2 }, 'bellek')).toMatchObject({ level: 3, blockedBy: 'board' });
    expect(nextPart({ ...machine, bellek: 2, anakart: 2 }, 'bellek')).toMatchObject({ blockedBy: null });
    expect(nextPart({ ...machine, bellek: 4 }, 'bellek')).toBeNull();
  });
});

describe('iz', () => {
  it('2. bölümde güncel uygulamalar 180 saniyede yaklaşık 43, Susturucu ile 30 iz bırakır', () => {
    expect(Math.round(traceOf(play(180, false)))).toBe(43);
    expect(Math.round(traceOf(play(180, true)))).toBe(30);
  });
  it('sonuç, zamanın kaç parçada ilerletildiğine bağlı değildir', () => {
    const started = startPass(open(), 'tunel', 1);
    const once = advance(started, 25).session;
    let many = started;
    for (let i = 0; i < 250; i++) many = advance(many, 0.1).session;
    expect(many.passed).toBe(1);
    expect(traceOf(many)).toBeCloseTo(traceOf(once), 6);
  });
  it('sınıra ulaşınca tam o anda yakalar ve zamanı durdurur', () => {
    const s = advance(open(11), 10_000).session;
    expect(s.caught).toBe('trace');
    expect(s.elapsed).toBeCloseTo(200);
    expect(traceOf(s)).toBeCloseTo(11);
  });
});

describe('EDR', () => {
  /** İlk katman geçilmiş, Kırıcı içeride 1. seviye katmana karşı çalışıyor. */
  const inside = (speed = 1) => {
    const s = { ...open(100, speed, { edrSeconds: 8 }), passed: 1, layers: layers.map((l) => ({ ...l, level: 1 })) };
    return startPass(s, 'kirici', 1);
  };
  it('8 saniyeden uzun çalışanı kapatır ve iz ekler', () => {
    const { session, happened } = advance(inside(), 9);
    expect(happened).toMatchObject([{ kind: 'killedByEdr', task: { app: 'kirici' } }]);
    expect(session).toMatchObject({ passed: 1, task: null, trace: { edr: 5 } });
  });
  it('Kılıf ya da hızlı işlemci yakalanmayı önler', () => {
    expect(advance(inside(), 11, { cloaked: true }).session.passed).toBe(2);
    expect(advance(inside(1.3), 11).session.passed).toBe(2);
  });
  it('güvenlik duvarının önündeki Tünel yakalanmaz', () => {
    const s = startPass(open(100, 1, { edrSeconds: 8 }), 'tunel', 1);
    expect(advance(s, 17).session.passed).toBe(1);
  });
});

describe('takip', () => {
  const tracked = (route: { seconds: number }[]) => open(100, 1, { alarmAt: 11, trackSeconds: trackSeconds(route) });
  it('iz alarm değerine gelince başlar, süre dolunca yakalar', () => {
    const s = advance(tracked([]), 205).session;
    expect(s.tracked).toBeCloseTo(5);
    expect(s.caught).toBeNull();
    const end = advance(tracked([]), 1000).session;
    expect(end).toMatchObject({ caught: 'track' });
    expect(end.elapsed).toBeCloseTo(210);
  });
  it('her proxy süreyi uzatır ama indirmeyi yavaşlatır', () => {
    expect(trackSeconds([{ seconds: 16 }, { seconds: 18 }])).toBe(10 + 16 + 18);
    expect(advance(tracked([{ seconds: 16 }]), 1000).session.elapsed).toBeCloseTo(226);
    expect(routeMbps(machine, [{ speed: 0.85 }, { speed: 0.85 }])).toBeCloseTo(10 * 0.85 ** 2);
  });
  it('sonuç, zamanın kaç parçada ilerletildiğine bağlı değildir', () => {
    let many = tracked([{ seconds: 16 }]);
    for (let i = 0; i < 2300; i++) many = advance(many, 0.1).session;
    expect(many.caught).toBe('track');
    expect(many.elapsed).toBeCloseTo(226, 4);
  });
});

describe('SOAR, Fısıltı ve Bekçi', () => {
  it('SOAR iz eşiğinde geri sayar, süre dolunca keser; Oyalayıcı uzatır', () => {
    const s = open(100, 1, { soarAt: 11 });
    expect(advance(s, 1000).session).toMatchObject({ caught: 'soar' });
    expect(advance(s, 1000).session.elapsed).toBeCloseTo(215);
    expect(advance(s, 1000, { stalling: true }).session.elapsed).toBeCloseTo(245);
    expect(advance(s, 201).happened).toEqual([{ kind: 'soar' }]);
  });
  it('Fısıltı geçen sürenin izini yarıya indirir', () => {
    expect(traceOf(advance(open(), 100, { whispering: true }).session)).toBeCloseTo(traceOf(advance(open(), 100).session) / 2);
  });
  it('tanınan uygulama 1,5 kat, Sessiz Kırıcı 0,6 kat iz bırakır', () => {
    const run = (app: 'kirici' | 'sessizkirici', known: ('kirici' | 'sessizkirici')[] = []) =>
      advance(startPass({ ...open(100, 1, { known }), passed: 1 }, app, 2), 5).session.trace[app]!;
    expect(run('kirici', ['kirici'])).toBeCloseTo(run('kirici') * 1.5);
    expect(run('sessizkirici')).toBeCloseTo(run('kirici') * 0.6);
  });
});

describe('küme', () => {
  const cluster = [{ ...layers[0]!, gates: 4 }, layers[1]!];
  const start = (over: Partial<Setup> = {}) => open(100, 1, { layers: cluster, cpus: 4, windowSeconds: 12, ...over });
  const run = (s: Session, gates: number) => advance(startPass(s, 'tunel', 2, gates), 10).session;
  it('kapılar birlikte geçilir, işlemciler aralarında bölüşülür', () => {
    expect(run(start(), 4)).toMatchObject({ passed: 1, gatesDone: 0 });
    expect(startPass(start(), 'tunel', 2, 1).task!.remaining).toBeCloseTo(10 / crewSpeed(4));
    expect(startPass(start(), 'tunel', 2, 2).task!.remaining).toBeCloseTo(10 / crewSpeed(2));
  });
  it('süre dolunca geçilen kapılar kapanır; Eşleyici süreyi iki katına çıkarır', () => {
    const half = run(start(), 2);
    expect(half.gatesDone).toBe(half.passed ? 0 : 2);
    const late = advance(half, 13);
    expect(late.happened).toEqual([{ kind: 'regrouped' }]);
    expect(late.session).toMatchObject({ passed: 0, gatesDone: 0, regrouped: 1 });
    expect(advance(half, 13, { synced: true }).session.gatesDone).toBe(2);
  });
  it('aynı katmanın kapıları arasında SIEM beklenmez', () => {
    expect(siemLeft(run(start({ siemSeconds: 12 }), 2))).toBe(0);
    expect(siemLeft(run(start({ siemSeconds: 12 }), 4))).toBeGreaterThan(0);
  });
  it('birden çok iş tek işten daha gürültülüdür ama tek tek geçmekten sessizdir', () => {
    const one = traceOf(run(start({ cpus: 1 }), 1));
    const four = traceOf(run(start(), 4));
    expect(four).toBeGreaterThan(one);
    expect(four).toBeLessThan(one * 4);
  });
});

describe('yedek düğüm ve hat kesici', () => {
  const passed = (over: Partial<Setup> = {}) => {
    const s = startPass(open(100, 1, { failoverSeconds: 25, ...over }), 'tunel', 2);
    return advance(s, s.task!.remaining).session;
  };
  it('boş durunca son katman kapanır, iş çalışırken sayaç durur', () => {
    expect(advance(passed(), 24).session.passed).toBe(1);
    const late = advance(passed(), 26);
    expect(late.happened).toEqual([{ kind: 'reopened' }]);
    expect(late.session).toMatchObject({ passed: 0, reopened: 1 });
    const busy = startPass(advance(passed(), 24).session, 'kirici', 1);
    expect(advance(busy, 17).session.passed).toBe(2);
  });
  it('içeride ve ara makinede kapanmaz', () => {
    expect(advance(passed({ layers: layers.slice(0, 1) }), 500).session.passed).toBe(1);
    expect(advance(passed({ pivotAt: 1 }), 500).session.passed).toBe(1);
  });
  it('iz eşiğinde indirme on kat yavaşlar, Çift Hat önler', () => {
    const inside = startDownload(open(100, 1, { layers: [], cutAt: 11 }), 'x', 1000);
    const slow = advance(inside, 150);
    expect(slow.happened).toEqual([{ kind: 'cut', held: false }]);
    expect(slow.session.mbps).toBeCloseTo(1);
    expect(advance(inside, 150, { doubled: true }).session).toMatchObject({ cut: false, mbps: 10 });
  });
  it('sonuç, zamanın kaç parçada ilerletildiğine bağlı değildir', () => {
    const s = passed({ cutAt: 12 });
    let many = s;
    for (let i = 0; i < 3000; i++) many = advance(many, 0.1).session;
    const once = advance(s, 300).session;
    expect(many).toMatchObject({ passed: once.passed, cut: once.cut, reopened: once.reopened });
    expect(traceOf(many)).toBeCloseTo(traceOf(once), 4);
  });
});

describe('kasalar', () => {
  it('seviyesi gelince satılır, eskisi fiyatın en çok yarısını öder', () => {
    expect(nextPart(machine, 'kasa', 18)).toMatchObject({ level: 2, blockedBy: 'level' });
    expect(nextPart(machine, 'kasa', 19)).toMatchObject({ price: cases[1]!.price, trade: 0, blockedBy: null });
    expect(nextPart(topMachine(1), 'kasa', 19)!.trade).toBe(cases[1]!.price / 2);
    expect(nextPart(newMachine(4), 'kasa')).toBeNull();
  });
  it('masaüstünde fiber yuvası yoktur, iş istasyonunda sonradan takılır', () => {
    expect(nextPart(machine, 'fiber')).toBeNull();
    const station = newMachine(2);
    expect([station.fiber, onFiber(station)]).toEqual([0, false]);
    expect([netMbps({ ...station, fiber: 1 }), onFiber({ ...station, fiber: 1 })]).toEqual([10_000, true]);
  });
});
