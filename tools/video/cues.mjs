// Altyazı ve yazıları Python araçlarının okuyabileceği JSON'a çevirir: node cues.mjs > videolar.json
import { videos } from '../../src/story/videos.ts';
console.log(JSON.stringify(videos));
