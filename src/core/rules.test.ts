import { describe, expect, it } from 'vitest';
import type { Layer, Machine } from './content';
import { newGame } from './game';
import { cpuSpeed, downloadDuration, nextPart, passDuration, powerAt, ramUsed } from './rules';
import { advance, openSession, startPass, traceOf } from './session';

const layers: Layer[] = [
  { type: 'duvar', level: 2, port: 443 },
  { type: 'kimlik', level: 2, port: 22 },
  { type: 'kayit', level: 2, port: 514 },
];
const open = (traceLimit = 100, speed = 1) => openSession({ layers, monitoring: 1.1, traceLimit, speed, mbps: 10 });
const machine: Machine = { anakart: 1, islemci: 1, bellek: 1, ethernet: 1 };

/** Bütün katmanları 2. sürüm uygulamalarla geçer, sonra toplam süre dolana kadar bağlı kalır. */
function play(seconds: number, silenced: boolean) {
  let s = open();
  for (const app of ['tunel', 'kirici', 'temizleyici'] as const) {
    s = startPass(s, app, 2);
    s = advance(s, s.task!.remaining, silenced).session;
  }
  return advance(s, seconds - s.elapsed, silenced).session;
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
    expect(nextPart({ ...machine, bellek: 3 }, 'bellek')).toBeNull();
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
    expect(s.caught).toBe(true);
    expect(s.elapsed).toBeCloseTo(200);
    expect(traceOf(s)).toBeCloseTo(11);
  });
});
