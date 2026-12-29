import { describe, expect, it } from 'vitest';
import type { Layer, Machine } from './content';
import { newGame } from './game';
import { cpuSpeed, downloadDuration, nextPart, passDuration, powerAt, ramUsed, routeMbps, trackSeconds } from './rules';
import { advance, openSession, startPass, traceOf, type Setup } from './session';

const layers: Layer[] = [
  { type: 'duvar', level: 2, port: 443 },
  { type: 'kimlik', level: 2, port: 22 },
  { type: 'kayit', level: 2, port: 514 },
];
const open = (traceLimit = 100, speed = 1, over: Partial<Setup> = {}) => openSession({ layers, monitoring: 1.1, traceLimit, speed, mbps: 10, edrSeconds: null, alarmAt: null, siemSeconds: null, soarAt: null, pivotAt: null, known: [], trackSeconds: 10, ...over });
const machine: Machine = { anakart: 1, islemci: 1, bellek: 1, ethernet: 1 };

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
  const tracked = (route: string[]) => open(100, 1, { alarmAt: 11, trackSeconds: trackSeconds(route) });
  it('iz alarm değerine gelince başlar, süre dolunca yakalar', () => {
    const s = advance(tracked([]), 205).session;
    expect(s.tracked).toBeCloseTo(5);
    expect(s.caught).toBeNull();
    const end = advance(tracked([]), 1000).session;
    expect(end).toMatchObject({ caught: 'track' });
    expect(end.elapsed).toBeCloseTo(210);
  });
  it('her proxy süreyi uzatır ama indirmeyi yavaşlatır', () => {
    expect(trackSeconds(['akfener', 'uzunkaya'])).toBe(10 + 16 + 18);
    expect(advance(tracked(['akfener']), 1000).session.elapsed).toBeCloseTo(226);
    expect(routeMbps(machine, ['akfener', 'uzunkaya'])).toBeCloseTo(10 * 0.85 ** 2);
  });
  it('sonuç, zamanın kaç parçada ilerletildiğine bağlı değildir', () => {
    let many = tracked(['akfener']);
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
