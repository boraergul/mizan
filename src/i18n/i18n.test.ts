import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mission } from '../core/content';
import en from './en.json';
import { translate } from './index';
import tr from './tr.json';

const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe('metinler', () => {
  it('iki dilde de aynı anahtarlar ve aynı değişkenler var', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(tr).sort());
    for (const [key, text] of Object.entries(tr)) {
      expect(holes((en as Record<string, string>)[key] ?? ''), key).toEqual(holes(text));
    }
  });
  it('kurallarda geçen her olay ve hata metni tanımlı', () => {
    const source = ['game', 'commands'].map((f) => readFileSync(`src/core/${f}.ts`, 'utf8')).join('\n');
    const used = [...source.matchAll(/'((?:event|error)\.\w+)'/g)].map((m) => m[1]!);
    expect(used.length).toBeGreaterThan(20);
    for (const key of [...used, ...mission.files.map((f) => f.text)]) expect(tr).toHaveProperty([key]);
  });
  it('modül adını seçili dile çevirir', () => {
    expect(translate('en', 'event.running', { module: { key: 'module.tunel' } })).toBe('Tunnel running…');
  });
  it('posta 80 kelimeyi aşmaz', () => {
    for (const d of [tr, en]) expect(d['mail.body'].split(/\s+/).length).toBeLessThanOrEqual(80);
  });
});
