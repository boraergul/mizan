// Söylenecek bütün cümleleri Python aracının okuyacağı JSON'a çevirir: node lines.mjs > metinler.json
import { harbour, stations } from '../../src/story/radio.ts';
import { videos } from '../../src/story/videos.ts';

// Deniz bu kayıtlarda yanındadır; diğerlerinde el telsizinden konuşur.
const near = new Set(['bekci-1', 'bekci-2', 'bekci-3', 'bekci-4', 'deniz-1', 'deniz-2', 'kapi-1', 'teklif-1', 'teklif-2', 'teklif-3']);
const speech = videos.flatMap((v) => v.cues.filter((c) => c.voice).map((c) => ({
  id: c.voice, who: c.who, room: c.who === 'mizan' ? 'meydan' : near.has(c.voice) ? 'oda' : 'telsiz', seconds: c.to - c.from, text: c.text,
})));
const radio = stations.flatMap((s) => s.idents.map((i) => ({ id: i.id, who: s.host, room: 'studyo', seconds: 12, text: i.text })));
const port = Object.values(harbour).map((i) => ({ id: i.id, who: 'vapur', room: 'telsiz', seconds: 20, text: i.text }));
console.log(JSON.stringify([...speech, ...radio, ...port]));
