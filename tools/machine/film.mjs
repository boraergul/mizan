// Yeni bölümlerin videoları: node tools/machine/film.mjs public/video merkez [--kare 12.5]
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [out, film, flag, at] = process.argv.slice(2);
const FPS = 24;
/** Müzik ve uğultu. `kes`: bu anda her ses birden susar. */
const sound = { merkez: { music: 'tema', hum: [5, 1] }, omurga: { music: 'gerilim', hum: [0, 0.6] }, ayna: { music: 'gerilim', hum: [0, 1.3], cut: 15 } }[film];

const work = mkdtempSync(join(tmpdir(), 'film-'));
execFileSync('node_modules/.bin/rolldown', ['tools/machine/film.ts', '--file', join(work, 'film.js'), '--format', 'iife']);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e));
await page.setContent('<body style="margin:0"></body>');
await page.addScriptTag({ content: readFileSync(join(work, 'film.js'), 'utf8') });
await page.evaluate(() => window.start());
const seconds = await page.evaluate((id) => window.length[id], film);
const grab = async (t) => Buffer.from((await page.evaluate(([id, when]) => window.frame(id, when), [film, t])).split(',')[1], 'base64');

if (flag === '--kare') {
  for (const t of at.split(',')) writeFileSync(join(out, `${film}-${t}.jpg`), await grab(Number(t)));
} else {
  const { music, hum: [begin, level], cut } = sound;
  const end = cut ?? seconds;
  const tail = cut ? `,volume=0:enable='gte(t,${cut})'` : `,afade=t=out:st=${seconds - 2}:d=2`;
  const look = 'format=gbrp,split[a][b];[b]gblur=sigma=14,curves=all=0/0 0.45/0.05 1/0.9[g];[a][g]blend=all_mode=screen,vignette=PI/5,noise=alls=5:allf=t,format=yuv420p';
  const encoder = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', `${FPS}`, '-i', '-', '-stream_loop', '-1', '-i', `public/sound/${music}.mp3`,
    '-f', 'lavfi', '-i', `aevalsrc='0.10*sin(2*PI*58*t)+0.06*sin(2*PI*116*t+sin(t))+0.03*sin(2*PI*232*t)':s=48000:d=${seconds}`,
    '-filter_complex', `[0:v]${look},fade=t=in:st=0:d=1,fade=t=out:st=${seconds - 1.2}:d=1.2[v];[1:a]aresample=48000,volume=0.8${tail}[m];[2:a]volume=${level},afade=t=in:st=${begin}:d=2.5,volume=0:enable='gte(t,${end})'[h];[m][h]amix=inputs=2:normalize=0,atrim=0:${seconds}[s]`,
    '-map', '[v]', '-map', '[s]', '-c:v', 'libvpx-vp9', '-crf', '36', '-b:v', '0', '-row-mt', '1', '-threads', '2', '-deadline', 'good', '-cpu-used', '4', '-c:a', 'libopus', '-b:a', '96k', '-t', `${seconds}`, join(out, `${film}.webm`)], { stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = new Promise((done) => encoder.on('close', done));
  for (let n = 0; n < seconds * FPS; n++) if (!encoder.stdin.write(await grab(n / FPS))) await new Promise((r) => encoder.stdin.once('drain', r));
  encoder.stdin.end();
  if (await closed) process.exitCode = 1;
  writeFileSync(join(out, `${film}.jpg`), await grab(film === 'ayna' ? 6 : film === 'omurga' ? 17 : 15));
}
await browser.close();
