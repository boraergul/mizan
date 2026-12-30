import { describe, expect, it } from 'vitest';
import { missions, type Machine } from './content';
import { fitsCopies, fitsVersion, partEffect, versionEffect } from './effects';
import { newGame } from './game';
import { cpuCount, cpuSpeed, crewSpeed, newMachine, passDuration, ramTotal } from './rules';

const machine = (kasa: number, parts: Partial<Machine> = {}): Machine => ({ ...newMachine(kasa), ...parts });
/** Uygulama katmanla aynı sürümdeyken geçme süresi. */
const pass = (m: Machine, level: number) =>
  passDuration({ type: 'kimlik', level, port: 0, gates: 1 }, level, cpuSpeed(m) * crewSpeed(cpuCount(m)));

describe('parça etkileri', () => {
  it('teklif şimdiki işlemciyle, takılı olan ilk işlemciyle karşılaştırılır', () => {
    const m = machine(1, { islemci: 2 });
    expect(partEffect(m, 'islemci')).toEqual({ key: 'machine.effect.islemci', params: { times: 1.3 } });
    expect(partEffect(m, 'islemci', 3)?.params?.times).toBeCloseTo(1.7 / 1.3);
  });
  it('fiberi olan makinede ethernet yedektir, fibersizde fiber takılı değildir', () => {
    expect(partEffect(machine(4), 'ethernet')?.key).toBe('machine.effect.yedek');
    expect(partEffect(machine(2), 'ethernet')?.params?.seconds).toBeCloseTo(6.4);
    expect(partEffect(machine(1), 'fiber')?.key).toBe('machine.effect.noFiber');
  });
  it('yeni sürüm süreyi kısaltır; tek sürümlü ve kurulu olmayan uygulamada fark yazılmaz', () => {
    const { apps } = newGame();
    const change = versionEffect(machine(1), apps, 'kirici');
    expect(change?.params).toMatchObject({ layer: 2, before: 16, after: 10 });
    expect(versionEffect(machine(1), apps, 'radyo')).toBeNull();
    expect(versionEffect(machine(1), apps, 'temizleyici')).toBeNull();
  });
});

/** Gerekçe metinlerindeki sayılar elle yazılıdır; denge değişince burası düşer ve metin de düzeltilir. */
describe('gerekçe metinlerindeki sayılar', () => {
  it('işlemciler söylenen EDR süresine yetişir', () => {
    const claims: [Machine, number, number][] = [
      [machine(1, { islemci: 2 }), 2, 8], [machine(1, { islemci: 3 }), 3, 6], [machine(1, { islemci: 4 }), 3, 5],
      [machine(2, { islemci: 2 }), 4, 5], [machine(2, { islemci: 3 }), 5, 5],
      [machine(3, { islemci: 2 }), 6, 5], [machine(3, { islemci: 3 }), 7, 5], [machine(4, { islemci: 2 }), 9, 5],
    ];
    for (const [m, level, edr] of claims) expect(pass(m, level), `${m.kasa}/${m.islemci}`).toBeLessThan(edr);
    expect(pass(machine(1, { islemci: 4 }), 4)).toBeGreaterThan(5);
    expect(pass(machine(2, { islemci: 3 }), 5)).toBeGreaterThan(4);
  });
  it('bellekler söylenen sürümlere ve kopyalara yeter', () => {
    const all = [1, 2, 3, 4].flatMap((kasa) => [1, 2, 3, ...(kasa === 1 ? [4] : [])].map((bellek) => ramTotal(machine(kasa, { bellek }))));
    expect(all.map(fitsVersion)).toEqual([2, 3, 4, 5, 5, 6, 7, 7, 8, 9, 9, 9, 9]);
    const copies = ([gb, app, version]: [number, 'kirici' | 'taklitci', number]) => fitsCopies(gb * 1000, app, version);
    expect(([[32, 'kirici', 5], [64, 'kirici', 5], [64, 'kirici', 6], [128, 'kirici', 6], [128, 'kirici', 7], [256, 'kirici', 7]] as [number, 'kirici', number][]).map(copies)).toEqual([1, 4, 1, 3, 1, 3]);
    expect(copies([512, 'kirici', 7])).toBeGreaterThanOrEqual(4);
    expect(copies([512, 'kirici', 9])).toBeLessThan(4);
    expect(copies([512, 'taklitci', 8])).toBeLessThan(8);
    expect(copies([1024, 'taklitci', 8])).toBeGreaterThanOrEqual(8);
    expect(copies([1024, 'taklitci', 9])).toBeLessThan(8);
    expect(copies([2048, 'taklitci', 9])).toBeGreaterThanOrEqual(8);
  });
  it('bölümlerin en büyük dosyaları ve kapı sayıları söylendiği gibi', () => {
    const biggest = (chapter: number) => Math.max(...missions.filter((m) => m.chapter === chapter).flatMap((m) => m.files.map((f) => f.sizeMb)));
    expect([2, 4, 5, 6, 7, 8, 9].map(biggest)).toEqual([30, 440, 1980, 14_000, 38_000, 80_000, 95_000]);
    const gates = (chapter: number) => Math.max(...missions.filter((m) => m.chapter === chapter).flatMap((m) => m.layers.map((l) => l.gates)));
    expect([3, 4, 5, 6, 7, 8].map(gates)).toEqual([1, 2, 2, 4, 4, 8]);
  });
});
