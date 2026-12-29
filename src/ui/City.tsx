import { useEffect, useRef } from 'react';
import { media } from './media';

/** Aynı pencere boyutu her zaman aynı sırayla kararır. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

// Resmin ölçüsü, içindeki kulenin tepesi ve bir pencere büyüklüğündeki kareler (tools/city).
const SIZE = { w: 1920, h: 1080 };
const TOWER = { x: 982, y: 148 };
const COLS = 160;
const ROWS = 90;

const rnd = random(4217);
const cells = Array.from({ length: COLS * ROWS }, (_, i) => ({ order: rnd(), x: i % COLS, y: Math.floor(i / COLS) })).sort((a, b) => a.order - b.order);
const cars = Array.from({ length: 9 }, () => ({ y: 0.1 + rnd() * 0.16, speed: (rnd() < 0.5 ? -1 : 1) * (14 + rnd() * 26), start: rnd(), size: 1.2 + rnd() * 1.4, red: rnd() < 0.5 }));
const drops = Array.from({ length: 170 }, () => ({ x: rnd(), y: rnd(), z: 0.4 + rnd() ** 2 * 1.2 }));

const picture = (name: string) => {
  const image = new Image();
  image.src = media(`city/${name}.webp`);
  return image;
};

/** Arka plandaki neon şehir: iz arttıkça pencereler Mizan'ın soğuk ışığına döner, kulenin ışığı seni arar. */
export function City({ share, connected }: { share: number; connected: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ share, connected });
  live.current = { share, connected };

  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext('2d');
    if (!node || !ctx) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const warm = picture('sicak');
    const cold = picture('soguk');
    const lit = document.createElement('canvas');
    let turned = -1;
    let frame = 0;
    let last = -Infinity;
    let beam = 0;
    let fit = { scale: 1, x: 0 };

    /** Yalnız değişen pencereler boyanır; iz azalınca şehir baştan kurulur. */
    const paint = (share: number) => {
      const target = Math.min(cells.length, Math.floor(share * cells.length));
      if (target === turned) return false;
      const c = lit.getContext('2d')!;
      if (turned < 0 || target < turned) {
        c.drawImage(warm, 0, 0, SIZE.w, SIZE.h);
        turned = 0;
      }
      const w = SIZE.w / COLS;
      const h = SIZE.h / ROWS;
      for (; turned < target; turned++) {
        const { x, y } = cells[turned]!;
        c.drawImage(cold, x * w, y * h, w, h, x * w, y * h, w, h);
      }
      return true;
    };

    const resize = () => {
      const ratio = Math.min(devicePixelRatio, 1.5);
      node.width = innerWidth * ratio;
      node.height = innerHeight * ratio;
      const scale = Math.max(innerWidth / SIZE.w, innerHeight / SIZE.h);
      fit = { scale, x: (innerWidth - SIZE.w * scale) / 2 };
      last = -Infinity;
      if (still) turned = -1;
    };

    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (time - last < 33 || !warm.complete || !cold.complete || !warm.naturalWidth || !cold.naturalWidth) return;
      last = time;
      if (!paint(live.current.share) && still) return;

      const ratio = node.width / innerWidth;
      const { scale } = fit;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.drawImage(lit, fit.x, 0, SIZE.w * scale, SIZE.h * scale);
      const seconds = still ? 0 : time / 1000;

      const tower = { x: fit.x + TOWER.x * scale, y: TOWER.y * scale };
      beam += ((live.current.connected ? 1 : 0.35) - beam) * (still ? 1 : 0.05);
      const danger = live.current.share >= 0.7;
      const angle = Math.sin(seconds * (danger ? 1.1 : 0.35)) * 1.25;
      ctx.globalCompositeOperation = 'screen';
      // Kenarı yumuşak ışık demeti: iç içe üç koni.
      const light = ctx.createRadialGradient(tower.x, tower.y, 0, tower.x, tower.y, 760);
      light.addColorStop(0, danger ? `rgb(255 61 110 / ${0.26 * beam})` : `rgb(200 235 255 / ${0.18 * beam})`);
      light.addColorStop(1, 'rgb(200 235 255 / 0)');
      ctx.fillStyle = light;
      for (const side of [angle, angle + Math.PI]) {
        for (const width of [0.03, 0.06, 0.1]) {
          ctx.beginPath();
          ctx.moveTo(tower.x, tower.y);
          ctx.arc(tower.x, tower.y, 760, side - width, side + width);
          ctx.fill();
        }
      }
      if (!still) {
        for (const car of cars) {
          const span = innerWidth + 80;
          const x = ((((car.start * span + seconds * car.speed) % span) + span) % span) - 40;
          ctx.fillStyle = car.red ? 'rgb(255 80 90 / 0.9)' : 'rgb(230 245 255 / 0.9)';
          ctx.fillRect(x, car.y * innerHeight + Math.sin(seconds * 0.4 + car.start * 9) * 3, car.size * 2.2, car.size);
        }
        ctx.lineWidth = 1;
        for (const near of [false, true]) {
          ctx.strokeStyle = near ? 'rgb(190 222 235 / 0.26)' : 'rgb(170 205 225 / 0.15)';
          ctx.beginPath();
          for (const d of drops) {
            if (d.z > 1 !== near) continue;
            const y = ((d.y + seconds * 0.75 * d.z) % 1.1) * innerHeight - 40;
            const x = (d.x * 1.1 * innerWidth - (y / innerHeight) * 40 * d.z + innerWidth) % innerWidth;
            ctx.moveTo(x, y);
            ctx.lineTo(x - 3 * d.z, y + 26 * d.z);
          }
          ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    };

    lit.width = SIZE.w;
    lit.height = SIZE.h;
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
