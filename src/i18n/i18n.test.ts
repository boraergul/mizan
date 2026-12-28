import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { appDefs, missions } from '../core/content';
import { missionAt } from '../core/contracts';
import en from './en.json';
import { translate } from './index';
import tr from './tr.json';

const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

const jobs = Array.from({ length: 12 }, (_, i) => missionAt(i + 1));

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
    for (const m of jobs) {
      used.push(`event.success.${m.textId}`, `event.wrongFile.${m.textId}`, ...m.files.map((f) => f.text));
      used.push(`mail.${m.textId}.from`, `mail.${m.textId}.subject`, `mail.${m.textId}.body`);
    }
    const hints = readFileSync('src/core/hints.ts', 'utf8');
    used.push(...[...hints.matchAll(/(?:add\(|use\('\w+', )'(\w+)'/g)].map((m) => `hint.${m[1]}`), 'hint.path2', 'hint.path3');
    for (const key of used) expect(tr).toHaveProperty([key]);
  });
  it('adları ve sayıları seçili dilde yazar', () => {
    const params = { app: { key: 'app.tunel' }, ram: { gb: 1600 } };
    expect(translate('en', 'event.killed', params)).toBe('Tunnel closed. 1.6 GB of memory freed.');
    expect(translate('tr', 'event.killed', params)).toBe('Tünel kapandı. 1,6 GB bellek boşaldı.');
  });
  it('üretilen işlerin metinlerinde boş kalan değişken yok', () => {
    for (const m of jobs) {
      const params = { ...m.params, file: 'x', level: 1 };
      const texts = ['from', 'subject', 'body'].map((k) => translate('tr', `mail.${m.textId}.${k}`, params));
      texts.push(translate('tr', `event.wrongFile.${m.textId}`, params), translate('tr', `event.success.${m.textId}`, params));
      for (const f of m.files) if (f.name !== m.trapFile) texts.push(translate('tr', f.text, f.params));
      for (const text of texts) expect(text).not.toMatch(/\{\w+\}/);
    }
  });
  it('posta 80 kelimeyi aşmaz', () => {
    for (const d of [tr, en] as Record<string, string>[]) {
      for (const m of jobs) expect(d[`mail.${m.textId}.body`]!.split(/\s+/).length).toBeLessThanOrEqual(80);
    }
  });
});
