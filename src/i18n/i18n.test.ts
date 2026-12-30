import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { appDefs, cases, factionIds, formats, type PartId } from '../core/content';
import { contract } from '../core/contracts';
import { partWhy } from '../core/effects';
import { newMachine } from '../core/rules';
import { everyJob } from '../core/testkit';
import { texts } from '../story';
import enUi from './en.json' with { type: 'json' };
import { translate } from './index';
import trUi from './tr.json' with { type: 'json' };

const tr: Record<string, string> = { ...trUi, ...texts.tr };
const en: Record<string, string> = { ...enUi, ...texts.en };

const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

const contracts = Array.from({ length: 30 }, (_, i) => contract(i + 1, 1 + (i % 9), i > 20));
const jobs = [...everyJob, ...contracts];

describe('metinler', () => {
  it('iki dilde de aynı anahtarlar ve aynı değişkenler var', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(tr).sort());
    for (const [key, text] of Object.entries(tr)) {
      expect(holes(en[key] ?? ''), key).toEqual(holes(text));
    }
  });
  it('kurallarda ve verilerde geçen her metin tanımlı', () => {
    const source = ['game', 'commands'].map((f) => readFileSync(`src/core/${f}.ts`, 'utf8')).join('\n');
    const used = [...source.matchAll(/'((?:event|error|next)\.[\w.]+)'/g)].map((m) => m[1]!);
    expect(used.length).toBeGreaterThan(40);
    for (const a of appDefs) used.push(`app.${a.id}`, ...['about', 'short', 'why'].map((k) => `apps.${k}.${a.id}`));
    cases.forEach((place, i) => {
      used.push(`why.${place.id}`);
      for (const [part, list] of Object.entries(place.parts)) {
        list.forEach((_, n) => used.push(partWhy({ ...newMachine(i + 1), [part]: n + 1 }, part as PartId)));
      }
    });
    for (const a of appDefs) if (a.id !== 'zincir') used.push(`event.started.${a.id}`);
    for (const f of factionIds) used.push(`faction.${f}`, `faction.about.${f}`);
    for (const f of formats) used.push(`format.${f}`);
    for (const type of ['duvar', 'kimlik', 'kayit', 'sifre', 'cihaz']) used.push(`layer.${type}`);
    for (const kind of ['trace', 'track', 'soar']) used.push(`event.caught.${kind}`, `report.${kind}`, `report.${kind}Text`);
    for (const m of jobs) {
      used.push(`event.success.${m.textId}`, `event.wrongFile.${m.textId}`, ...m.files.map((f) => f.text));
      used.push(`mail.${m.textId}.from`, `mail.${m.textId}.subject`, `mail.${m.textId}.body`);
    }
    const hints = readFileSync('src/core/hints.ts', 'utf8');
    used.push(...[...hints.matchAll(/(?:add\(|use\('\w+', )'(\w+)'/g)].map((m) => `hint.${m[1]}`), 'hint.path2', 'hint.path3', 'hint.path4', 'hint.path5');
    for (const key of used) expect(tr).toHaveProperty([key]);
  });
  it('adları ve sayıları seçili dilde yazar', () => {
    const params = { app: { key: 'app.tunel' }, ram: { gb: 1600 } };
    expect(translate('en', 'event.killed', params)).toBe('Tunnel closed. 1.6 GB of memory freed.');
    expect(translate('tr', 'event.killed', params)).toBe('Tünel kapandı. 1,6 GB bellek boşaldı.');
  });
  it('üretilen işlerin metinlerinde boş kalan değişken yok', () => {
    for (const m of contracts) {
      const params = { ...m.params, file: 'x', level: 1 };
      const texts = ['from', 'subject', 'body'].map((k) => translate('tr', `mail.${m.textId}.${k}`, params));
      texts.push(translate('tr', `event.wrongFile.${m.textId}`, params), translate('tr', `event.success.${m.textId}`, params));
      for (const f of m.files) if (f.name !== m.trapFile) texts.push(translate('tr', f.text, f.params));
      for (const text of texts) expect(text).not.toMatch(/\{\w+\}/);
    }
  });
  it('hikâye metinleri iki dilde de dolu, ödeme notu dahil', () => {
    for (const m of everyJob) {
      const keys = [`mail.${m.textId}.subject`, `event.success.${m.textId}`, ...m.files.map((f) => f.text), ...(m.pivot?.files ?? []).map((f) => f.text)];
      if (m.choice) keys.push(`choice.${m.id}`, ...m.choice.flatMap((c) => [`choice.${m.id}.${c.id}`, `choice.${m.id}.${c.id}.after`]));
      for (const key of keys) for (const d of [tr, en]) expect(d[key]?.trim(), key).toBeTruthy();
    }
  });
  it('posta 80 kelimeyi aşmaz', () => {
    for (const d of [tr, en]) {
      for (const m of jobs) expect(d[`mail.${m.textId}.body`]!.split(/\s+/).length).toBeLessThanOrEqual(80);
    }
  });
});
