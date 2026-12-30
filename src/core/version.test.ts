import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gameVersion, isNewer, releases } from './version';

describe('sürüm', () => {
  it('paketin sürümü yeniliklerin ilkidir', () => {
    expect(JSON.parse(readFileSync('package.json', 'utf8')).version).toBe(gameVersion);
    const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
    expect([lock.version, lock.packages[''].version]).toEqual([gameVersion, gameVersion]);
  });
  it('yenilikler yeniden eskiye sıralı ve numaralar tekil', () => {
    const order = releases.map((r) => r.version.split('.').reduce((n, part) => n * 1000 + Number(part), 0));
    expect(order).toEqual([...new Set(order)].sort((a, b) => b - a));
    expect(releases.map((r) => r.date)).toEqual(releases.map((r) => r.date).sort().reverse());
  });
  it('numaraları sayı olarak karşılaştırır, yamayı saymaz', () => {
    expect(isNewer('0.10.0', '0.9.0')).toBe(true);
    expect(isNewer('1.0.0', '0.14.0')).toBe(true);
    expect(isNewer('0.14.9', '0.14.0')).toBe(false);
    expect(isNewer('0.13.0', '0.14.0')).toBe(false);
  });
});
