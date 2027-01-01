import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { missions, proxies } from '../core/content';
import { chapters } from './chapters';
import { endings } from './endings';
import { news } from './news';
import { kindsIn } from '../core/proxies';
import { harbour, stations } from './radio';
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

it('liman telsizi 3. bölümden sonra her bölümde proxy’lerin doğru türünü okur', () => {
  const last = Math.max(...missions.map((m) => m.chapter));
  expect(Object.keys(harbour).map(Number)).toEqual(Array.from({ length: last - 2 }, (_, i) => i + 3));
  for (const [chapter, { id, text }] of Object.entries(harbour)) {
    const named = (kind: string) => proxies.filter((_, i) => kindsIn(Number(chapter))[i] === kind).map((p) => p.name);
    const [fast, strong] = [named('hizli'), named('dayanikli')];
    expect(text[0]).toContain(`Hızlı hatlar ${fast.join(' ve ')}. Dayanıklılar ${strong.join(' ve ')}. Kalan ikisi dengeli.`);
    expect(text[1]).toContain(`Fast lines: ${fast.join(' and ')}. Sturdy: ${strong.join(' and ')}. The other two are balanced.`);
    for (const l of ['tr', 'en']) expect(existsSync(`public/voice/${l}/${id}.mp3`), id).toBe(true);
  }
});

it('ilk bölümün videosu Deniz’in kim olduğunu ve aracı kimin yazdığını önceden söylemez', () => {
  const said = videos.find((v) => v.id === 'songece')!.cues.flatMap((c) => c.text).join(' ');
  expect(said).not.toMatch(/kardeş|sibling|brother|sister|Bekçi|Keeper|araç|tool/i);
});
