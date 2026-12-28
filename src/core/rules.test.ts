import { describe, expect, it } from 'vitest';
import type { Layer, OwnedModule } from './content';
import { missingModules, passDuration, powerAt } from './rules';
import { advance, openSession, startPass, traceOf, type Session } from './session';

const threeLayers: Layer[] = [
  { type: 'kimlik', level: 2 },
  { type: 'duvar', level: 2 },
  { type: 'kayit', level: 2 },
];
const fullTool = (level: number): OwnedModule[] => [
  { id: 'kirici', level },
  { id: 'tunel', level },
  { id: 'temizleyici', level },
];

/** Bütün katmanları geçer, sonra toplam süre dolana kadar bağlı kalır. */
function play(tool: OwnedModule[], seconds: number, traceLimit = 100): Session {
  let s = openSession({ layers: threeLayers, tool, monitoring: 1.1, traceLimit });
  for (const id of ['kirici', 'tunel', 'temizleyici'] as const) {
    const started = startPass(s, id);
    if (typeof started === 'string') throw new Error(started);
    s = advance(started, started.task!.remaining).session;
  }
  return advance(s, seconds - s.elapsed).session;
}

describe('güç ve süre', () => {
  it('her seviye bir öncekinin 1,6 katı güçlüdür', () => {
    expect(powerAt(1)).toBe(10);
    expect(powerAt(2)).toBeCloseTo(16);
  });
  it('denk modül katmanı 10 saniyede, bir seviye geride olan 16 saniyede geçer', () => {
    expect(passDuration({ type: 'kimlik', level: 2 }, { id: 'kirici', level: 2 })).toBeCloseTo(10);
    expect(passDuration({ type: 'kimlik', level: 2 }, { id: 'kirici', level: 1 })).toBeCloseTo(16);
  });
  it('eksik modülleri bulur', () => {
    expect(missingModules(threeLayers, [{ id: 'kirici', level: 1 }])).toEqual(['tunel', 'temizleyici']);
  });
});

describe('iz', () => {
  it('2. bölümde güncel araç 180 saniyede yaklaşık 43 iz bırakır', () => {
    expect(Math.round(traceOf(play(fullTool(2), 180)))).toBe(43);
  });
  it('Susturucu ile yaklaşık 30 iz bırakır', () => {
    expect(Math.round(traceOf(play([...fullTool(2), { id: 'susturucu', level: 1 }], 180)))).toBe(30);
  });
  it('sonuç, zamanın kaç parçada ilerletildiğine bağlı değildir', () => {
    const open = openSession({ layers: threeLayers, tool: fullTool(1), monitoring: 1.1, traceLimit: 100 });
    const started = startPass(open, 'kirici') as Session;
    const once = advance(started, 25).session;
    let many = started;
    for (let i = 0; i < 250; i++) many = advance(many, 0.1).session;
    expect(many.passed).toBe(1);
    expect(traceOf(many)).toBeCloseTo(traceOf(once), 6);
  });
  it('sınıra ulaşınca tam o anda yakalar ve zamanı durdurur', () => {
    const open = openSession({ layers: threeLayers, tool: fullTool(1), monitoring: 1, traceLimit: 10 });
    const s = advance(open, 10_000).session;
    expect(s.caught).toBe(true);
    expect(s.elapsed).toBeCloseTo(200);
    expect(traceOf(s)).toBeCloseTo(10);
  });
});
