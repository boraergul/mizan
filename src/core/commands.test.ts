import { describe, expect, it } from 'vitest';
import { commands, complete, parse } from './commands';
import { newGame } from './game';

describe('komut okuma', () => {
  it('Türkçe harfli, harfsiz, İngilizce ve Unix yazımını kabul eder', () => {
    for (const text of ['bağlan', 'BAGLAN', 'connect', 'ssh']) {
      expect(parse(text, 'tr')).toEqual({ kind: 'action', action: { type: 'connect' } });
    }
    expect(parse('ÇIK', 'tr')).toEqual({ kind: 'action', action: { type: 'disconnect' } });
  });
  it('uygulamanın adı onu çalıştırır', () => {
    const run = { kind: 'action', action: { type: 'run', app: 'kirici' } };
    for (const text of ['kırıcı', 'calistir kirici', 'cracker']) expect(parse(text, 'tr')).toEqual(run);
    expect(parse('kapat radyo', 'tr')).toEqual({ kind: 'action', action: { type: 'kill', app: 'radyo' } });
    expect(parse('yükselt işlemci', 'tr')).toEqual({ kind: 'action', action: { type: 'upgrade', part: 'islemci' } });
  });
  it('yazım hatasında en yakın komutu, uygulamayı ve parçayı önerir', () => {
    expect(parse('balgan', 'tr')).toMatchObject({ key: 'error.didYouMean', params: { near: 'baglan' } });
    expect(parse('zzzzzz', 'tr')).toMatchObject({ key: 'error.unknownCommand' });
    expect(parse('run crackr', 'en')).toMatchObject({ params: { near: 'cracker' } });
    expect(parse('yukselt belek', 'tr')).toMatchObject({ params: { near: 'bellek' } });
  });
  it('eksik bilgiyi söyler, boş satırı yok sayar', () => {
    expect(parse('cat', 'tr')).toMatchObject({ key: 'error.needs.file' });
    expect(parse('   ', 'tr')).toBeNull();
  });
  it('biçim, imza ve atlama komutlarını okur', () => {
    expect(parse('biçim parçalı', 'tr')).toEqual({ kind: 'action', action: { type: 'format', format: 'parcali' } });
    expect(parse('imza kırıcı', 'tr')).toEqual({ kind: 'action', action: { type: 'renew', app: 'kirici' } });
    expect(parse('atla ic-yazici', 'tr')).toEqual({ kind: 'action', action: { type: 'jump', host: 'ic-yazici' } });
    expect(parse('jump', 'en')).toMatchObject({ key: 'error.needs.host' });
  });
  it('aynı kelime iki komuta bağlı değildir', () => {
    const words = commands.flatMap((c) => [...new Set([c.tr, c.en, ...c.also])]);
    expect(new Set(words).size).toBe(words.length);
  });
});

describe('sekme ile tamamlama', () => {
  it('tek adayı tamamlar, birden çoğunu listeler', () => {
    expect(complete('bag', 'tr', newGame()).text).toBe('baglan ');
    expect(complete('gelistir t', 'tr', newGame()).options).toEqual(['tunel', 'temizleyici', 'taklitci']);
    expect(complete('kapat ', 'tr', newGame()).text).toBe('kapat radyo ');
  });
  it('dosya adlarını içeri girmeden sızdırmaz', () => {
    expect(complete('cat ', 'tr', newGame()).options).toEqual([]);
  });
});
