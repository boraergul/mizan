import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { appDefs, missions } from '../core/content';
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
  it('kurallarda ve verilerde geçen her metin tanımlı', () => {
    const source = ['game', 'commands'].map((f) => readFileSync(`src/core/${f}.ts`, 'utf8')).join('\n');
    const used = [...source.matchAll(/'((?:event|error)\.[\w.]+)'/g)].map((m) => m[1]!);
    expect(used.length).toBeGreaterThan(40);
    for (const a of appDefs) used.push(`app.${a.id}`, `apps.about.${a.id}`);
    for (const a of appDefs) if (a.id !== 'zincir') used.push(`event.started.${a.id}`);
    for (let level = 2; level <= missions.length; level++) used.push(`level.${level}`);
    for (const kind of ['trace', 'track']) used.push(`event.caught.${kind}`, `report.${kind}`, `report.${kind}Text`);
    for (const m of missions) {
      used.push(`event.success.${m.id}`, `event.wrongFile.${m.id}`, ...m.files.map((f) => f.text));
      used.push(`mail.${m.id}.from`, `mail.${m.id}.subject`, `mail.${m.id}.body`);
    }
    for (const key of used) expect(tr).toHaveProperty([key]);
  });
  it('adları ve sayıları seçili dilde yazar', () => {
    const params = { app: { key: 'app.tunel' }, ram: { gb: 1600 } };
    expect(translate('en', 'event.killed', params)).toBe('Tunnel closed. 1.6 GB of memory freed.');
    expect(translate('tr', 'event.killed', params)).toBe('Tünel kapandı. 1,6 GB bellek boşaldı.');
  });
  it('posta 80 kelimeyi aşmaz', () => {
    for (const d of [tr, en] as Record<string, string>[]) {
      for (const m of missions) expect(d[`mail.${m.id}.body`]!.split(/\s+/).length).toBeLessThanOrEqual(80);
    }
  });
});
