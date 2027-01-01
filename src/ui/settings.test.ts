import { describe, expect, it } from 'vitest';
import { levels, readSettings } from './settings';

const rain = (saved: object | null) => readSettings(saved && JSON.stringify(saved)).ambience;

describe('yağmur ayarı', () => {
  it('yeni oyuncuda ve varsayılana dönünce kapalıdır', () => {
    expect(rain(null)).toBe(0);
    expect(levels.ambience).toBe(0);
  });
  it('eskiden %100’de duran yağmur bir kez kapatılır, seçilmiş düzey korunur', () => {
    expect(rain({ ambience: 1 })).toBe(0);
    expect(rain({ ambience: 0.35 })).toBe(0.35);
  });
  it('yeni sürümde bilerek %100 yapılan yağmur kapatılmaz', () => {
    const settings = readSettings(JSON.stringify({ ambience: 1 }));
    expect(rain({ ...settings, ambience: 1 })).toBe(1);
  });
});
