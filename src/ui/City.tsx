import { useEffect, useRef } from 'react';

type Pane = { x: number; y: number; w: number; h: number; order: number; warm: number };

/** Aynı pencere boyutu her zaman aynı şehri çizer. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const depths = [
  { color: '#17223f', top: [58, 118], width: [34, 70], pane: 2, gap: 7, lit: 0.16 },
  { color: '#0f1830', top: [92, 158], width: [46, 96], pane: 3, gap: 9, lit: 0.26 },
  { color: '#080e1e', top: [136, 196], width: [70, 140], pane: 4, gap: 12, lit: 0.34 },
] as const;

function drawCity(ctx: CanvasRenderingContext2D, w: number, h: number): { panes: Pane[]; tower: number } {
  const rnd = random(4217);
  const between = (a: number, b: number) => a + rnd() * (b - a);
  const panes: Pane[] = [];
  const tower = Math.round(w * 0.56);

  const sky = ctx.createLinearGradient(0, 0, 0, 260);
  sky.addColorStop(0, '#070b1a');
  sky.addColorStop(0.6, '#1b2747');
  sky.addColorStop(1, '#5a4a4a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(tower, 190, 10, tower, 190, w * 0.45);
  glow.addColorStop(0, 'rgb(243 174 69 / 0.38)');
  glow.addColorStop(1, 'rgb(243 174 69 / 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  depths.forEach((d, depth) => {
    // Mizan kulesi: şehrin en yüksek yapısı, arka sıranın önünde durur.
    if (depth === 1) {
      ctx.fillStyle = '#131d38';
      ctx.beginPath();
      ctx.moveTo(tower - 26, h);
      ctx.lineTo(tower - 13, 66);
      ctx.lineTo(tower + 13, 66);
      ctx.lineTo(tower + 26, h);
      ctx.fill();
      ctx.fillRect(tower - 24, 62, 48, 7);
      ctx.fillRect(tower - 1.5, 44, 3, 20);
    }
    for (let x = -20; x < w; ) {
      const width = Math.round(between(d.width[0], d.width[1]));
      const top = Math.round(between(d.top[0], d.top[1]));
      ctx.fillStyle = d.color;
      ctx.fillRect(x, top, width, h - top);
      if (rnd() < 0.4) ctx.fillRect(x + width * between(0.2, 0.7), top - between(8, 22), 2, 24);
      if (rnd() < 0.5) ctx.fillRect(x + width * 0.15, top - 7, width * between(0.2, 0.5), 8);
      ctx.fillStyle = 'rgb(255 255 255 / 0.05)';
      ctx.fillRect(x, top, width, 1);
      for (let py = top + d.gap; py < h; py += d.gap + d.pane) {
        for (let px = x + d.gap * 0.7; px < x + width - d.gap * 0.7; px += d.gap) {
          panes.push({ x: px, y: py, w: d.pane, h: d.pane + 1.5, order: rnd(), warm: rnd() < d.lit ? between(0.35, 1) : 0 });
        }
      }
      x += width + Math.round(between(-6, 10));
    }
  });
  return { panes, tower };
}

/** Arka plandaki şehir: iz arttıkça pencereler Mizan'ın soğuk ışığına döner, kulenin ışığı seni arar. */
export function City({ share, connected }: { share: number; connected: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ share, connected });
  live.current = { share, connected };

  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext('2d');
    if (!node || !ctx) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const back = document.createElement('canvas');
    const lit = document.createElement('canvas');
    let city: ReturnType<typeof drawCity> = { panes: [], tower: 0 };
    let shown = '';
    let frame = 0;
    let last = -Infinity;
    let beam = 0;

    const paintWindows = () => {
      const c = lit.getContext('2d')!;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(back, 0, 0);
      c.scale(node.width / innerWidth, node.width / innerWidth);
      for (const p of city.panes) {
        const cold = p.order < live.current.share;
        if (!cold && !p.warm) continue;
        c.fillStyle = cold ? '#e8f3ff' : `rgb(243 174 69 / ${p.warm})`;
        c.fillRect(p.x, p.y, p.w, p.h);
      }
    };

    const resize = () => {
      const ratio = Math.min(devicePixelRatio, 2);
      for (const c of [node, back, lit]) {
        c.width = innerWidth * ratio;
        c.height = innerHeight * ratio;
      }
      const c = back.getContext('2d')!;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      city = drawCity(c, innerWidth, innerHeight);
      shown = '';
      last = -Infinity;
    };

    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (time - last < 33) return;
      last = time;
      const key = String(Math.floor(live.current.share * 200));
      if (key === shown && still) return;
      if (key !== shown) paintWindows();
      shown = key;

      const ratio = node.width / innerWidth;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(lit, 0, 0);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const seconds = still ? 0 : time / 1000;
      const { tower } = city;

      beam += ((live.current.connected ? 1 : 0.25) - beam) * (still ? 1 : 0.05);
      const danger = live.current.share >= 0.7;
      const angle = Math.sin(seconds * (danger ? 1.1 : 0.35)) * 1.25 + Math.PI / 2;
      for (const side of [angle, angle + Math.PI]) {
        const light = ctx.createRadialGradient(tower, 56, 0, tower, 56, 700);
        light.addColorStop(0, danger ? `rgb(255 107 94 / ${0.6 * beam})` : `rgb(232 243 255 / ${0.5 * beam})`);
        light.addColorStop(1, 'rgb(232 243 255 / 0)');
        ctx.fillStyle = light;
        ctx.beginPath();
        ctx.moveTo(tower, 56);
        ctx.arc(tower, 56, 700, side - 0.07 - Math.PI / 2, side + 0.07 - Math.PI / 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e8f3ff';
      ctx.fillRect(tower - 4, 53, 8, 6);
      if (!still) {
        ctx.strokeStyle = 'rgb(190 210 240 / 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < 110; i++) {
          const x = (i * 97.3 + seconds * 30) % innerWidth;
          const y = (i * 53.7 + seconds * (420 + (i % 5) * 60)) % innerHeight;
          ctx.moveTo(x, y);
          ctx.lineTo(x - 1.5, y + 13);
        }
        ctx.stroke();
      }
    };

    resize();
    frame = requestAnimationFrame(draw);
    addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvas} className="city" aria-hidden="true" />;
}
