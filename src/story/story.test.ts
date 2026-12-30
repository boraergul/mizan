import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { missions } from '../core/content';
import { chapters } from './chapters';
import { endings } from './endings';
import { news } from './news';
import { stations } from './radio';
import { videos } from './videos';

const both = (text: readonly [string, string]) => text.every((x) => x.trim().length > 0);

it('haberler gerçek görevlere bağlıdır ve hikâye sırasıyla durur', () => {
  const order = news.map((n) => (n.after === null ? -1 : missions.findIndex((m) => m.id === n.after)));
  expect(order.slice(1).every((i) => i >= 0)).toBe(true);
  expect(order).toEqual([...order].sort((a, b) => a - b));
  for (const n of news) expect([n.source, n.title, n.body].every(both)).toBe(true);
  expect(new Set(news.map((n) => n.title[0])).size).toBe(news.length);
});

it('seçime bağlı haber, seçimin yapıldığı görevden önce çıkmaz ve gerçek bir seçeneği bekler', () => {
  const at = (id: string) => missions.findIndex((m) => m.id === id);
  for (const { after, when } of news) {
    if (!when) continue;
    expect(at(after!), when.join()).toBeGreaterThanOrEqual(at(when[0]));
    expect(missions[at(when[0])]!.choice!.map((c) => c.id)).toContain(when[1]);
  }
});

it('hikâyenin istediği her videonun altyazısı vardır; yazılar süreyi aşmaz, konuşmalar çakışmaz', () => {
  const asked = ['acilis', ...missions.flatMap((m) => m.video ?? []), 'finalsehir', 'finaldeniz'];
  expect(videos.map((v) => v.id)).toEqual(asked);
  for (const v of videos) {
    let end = 0;
    for (const c of v.cues) {
      expect(c.to, `${v.id} ${c.from}`).toBeLessThanOrEqual(v.seconds);
      expect(c.from, `${v.id} ${c.from}`).toBeGreaterThanOrEqual(end);
      expect(both(c.text)).toBe(true);
      end = c.to;
    }
  }
});

it('her bölümün iki dilde açılış ekranı ve resmi vardır', () => {
  expect(chapters).toHaveLength(Math.max(...missions.map((m) => m.chapter)));
  for (const c of chapters) {
    expect(both(c.text)).toBe(true);
    expect(videos.map((v) => v.id)).toContain(c.image);
  }
});

it('iki final de her topluluk için son söz taşır', () => {
  for (const e of Object.values(endings)) expect([e.title, e.body, ...Object.values(e.factions)].every(both)).toBe(true);
});

it.runIf(existsSync('public/video'))('her videonun görüntüsü, kapağı ve sesleri vardır', () => {
  for (const v of videos) {
    for (const file of [`video/${v.id}.webm`, `video/${v.id}.jpg`]) expect(existsSync(`public/${file}`), file).toBe(true);
    for (const c of v.cues) {
      if (c.voice) for (const l of ['tr', 'en']) expect(existsSync(`public/voice/${l}/${c.voice}.mp3`), c.voice).toBe(true);
    }
  }
});

it('radyoda her istasyonun parçası ve anonsu vardır, dosyaları yerindedir', () => {
  const tracks = stations.flatMap((s) => s.tracks);
  const idents = stations.flatMap((s) => s.idents);
  expect(new Set([...tracks, ...idents].map((x) => x.id)).size).toBe(tracks.length + idents.length);
  expect([...stations.flatMap((s) => [s.name, s.mood]), ...tracks.map((x) => x.title), ...idents.map((x) => x.text)].every(both)).toBe(true);
  for (const x of tracks) expect(existsSync(`public/sound/radio/${x.id}.mp3`), x.id).toBe(true);
  for (const x of idents) for (const l of ['tr', 'en']) expect(existsSync(`public/voice/${l}/${x.id}.mp3`), x.id).toBe(true);
});
