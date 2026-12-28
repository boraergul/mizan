import { describe, expect, it } from 'vitest';
import { complete, parse } from './commands';
import { newGame } from './game';

describe('komut okuma', () => {
  it('Türkçe harfli, harfsiz ve İngilizce yazımı kabul eder', () => {
    for (const text of ['bağlan', 'BAGLAN', 'connect']) {
      expect(parse(text, 'tr')).toEqual({ kind: 'action', action: { type: 'connect' } });
    }
    expect(parse('ÇIK', 'tr')).toEqual({ kind: 'action', action: { type: 'disconnect' } });
  });
  it('birden çok modülü okur', () => {
    expect(parse('kur tünel, kırıcı', 'tr')).toEqual({
      kind: 'action',
      action: { type: 'setTool', modules: ['tunel', 'kirici'] },
    });
  });
  it('yazım hatasında en yakın komutu ve modülü önerir', () => {
    expect(parse('balgan', 'tr')).toMatchObject({ key: 'error.didYouMean', params: { near: 'baglan' } });
    expect(parse('zzzzzz', 'tr')).toMatchObject({ key: 'error.unknownCommand' });
    expect(parse('run crackr', 'en')).toMatchObject({ key: 'error.didYouMean', params: { near: 'cracker' } });
  });
  it('eksik bilgiyi söyler, boş satırı yok sayar', () => {
    expect(parse('oku', 'tr')).toMatchObject({ key: 'error.needs.file' });
    expect(parse('   ', 'tr')).toBeNull();
  });
});

describe('sekme ile tamamlama', () => {
  it('tek adayı tamamlar, birden çoğunu listeler', () => {
    expect(complete('bag', 'tr', newGame()).text).toBe('baglan ');
    expect(complete('kur t', 'tr', newGame()).options).toEqual(['tunel', 'temizleyici']);
  });
  it('dosya adlarını içeri girmeden sızdırmaz', () => {
    expect(complete('oku ', 'tr', newGame()).options).toEqual([]);
  });
});
