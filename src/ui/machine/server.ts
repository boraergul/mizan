import * as THREE from 'three';
import { cases } from '../../core/content';
import {
  aqua, black, blue, box, buildFan, cable, chip, copper, dark, fiberCable, fuse, gold, green, gunmetal, laminate, lamp, navy, paint, plastic, rod, seeded, shared, sheet, steel,
  type Rig, type Vec,
} from './kit';

/** İş istasyonu, sunucu ve kabin: birden çok işlemci ve bellek yuvası; dolmayan yuvalar boş görünür. */

function pcb(w: number, d: number, tint: string, line: string, name: string): THREE.Mesh {
  const map = paint(1024, (c) => {
    c.fillStyle = tint;
    c.fillRect(0, 0, 1024, 1024);
    const rnd = seeded(31);
    c.strokeStyle = line;
    c.lineWidth = 1.6;
    for (let i = 0; i < 420; i++) {
      let x = rnd() * 1024;
      let y = rnd() * 1024;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        const s = 30 + rnd() * 120;
        const a = (Math.floor(rnd() * 8) * Math.PI) / 4;
        x += Math.cos(a) * s;
        y += Math.sin(a) * s;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    c.fillStyle = 'rgb(217 170 80 / 0.8)';
    for (let i = 0; i < 900; i++) c.fillRect(rnd() * 1024, rnd() * 1024, 3, 3);
    c.fillStyle = 'rgb(235 240 245 / 0.9)';
    c.font = '600 38px "Chakra Petch", sans-serif';
    c.fillText(name.toUpperCase(), 700, 985);
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.25 }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

function slot(at: Vec, length: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(...at);
  g.add(box([0.2, 0.2, length + 0.3], [0, 0.1, 0], plastic));
  for (const z of [-1, 1]) g.add(box([0.18, 0.4, 0.13], [0, 0.22, z * (length / 2 + 0.12)], steel));
  return g;
}
/** `tall`: üst seviye çubuk; soğutucusu ve ışığı vardır. */
function stick(at: Vec, length: number, tall: boolean): THREE.Group {
  const g = new THREE.Group();
  g.position.set(...at);
  g.add(box([0.06, 0.85, length], [0, 0.6, 0], laminate), box([0.08, 0.06, length * 0.94], [0, 0.22, 0], gold));
  for (let i = 0; i < 9; i++) g.add(box([0.14, 0.45, length / 12], [0, 0.66, -length / 2 + ((i + 0.7) * length) / 9.4], chip));
  if (tall) g.add(box([0.2, 0.62, length * 0.98], [0, 0.72, 0], gunmetal, 0.04), box([0.14, 0.1, length * 0.96], [0, 1.08, 0], lamp));
  return g;
}

/** Boş işlemci yuvası: iğneler ve koruyucu kapak. */
function socket(at: Vec): THREE.Group {
  const g = new THREE.Group();
  g.position.set(...at);
  g.add(box([2.3, 0.14, 2.3], [0, 0.07, 0], plastic), box([1.8, 0.06, 1.8], [0, 0.16, 0], steel, 0.02), box([1.3, 0.05, 1.3], [0, 0.2, 0], gold));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(rod(0.1, 0.34, [x * 1.08, 0.2, z * 1.08], steel));
  return g;
}
/** İş yürürken titreyen ışık; her işlemcininki başka hızda yanar. */
function busyLight(at: Vec, index: number, size: Vec = [0.5, 0.06, 0.16]): THREE.Mesh {
  const light = box(size, at, green);
  light.userData.work = index + 1;
  light.visible = false;
  return light;
}
/** `top`: en üst seviyenin bakır, ışıklı soğutucusu. */
function sink(at: Vec, index: number, top: boolean): THREE.Group {
  const g = new THREE.Group();
  g.position.set(...at);
  g.add(box([2.2, 0.16, 2.2], [0, 0.24, 0], copper));
  for (let i = 0; i < 20; i++) g.add(box([0.045, 0.95, 2.2], [-1.07 + i * 0.1126, 0.78, 0], top ? copper : steel));
  for (const z of [-0.65, 0.65]) {
    const pipe = rod(0.08, 2.3, [0, 0.55, z], copper);
    pipe.rotation.z = Math.PI / 2;
    g.add(pipe);
  }
  if (top) for (const z of [-0.8, 0.8]) g.add(box([2.1, 0.05, 0.07], [0, 1.28, z], lamp));
  g.add(busyLight([0, 1.3, 0], index));
  return g;
}

/** Kart, önü -z yönüne bakar. `ports` sıfırsa yuvayı kapatan boş sac görünür. */
function card(at: Vec, ports: number, kind: 'ethernet' | 'fiber', fast = false): THREE.Group {
  const g = new THREE.Group();
  g.position.set(...at);
  g.add(box([0.26, 0.3, 3], [0, 0.18, 0.1], plastic));
  g.add(box([0.6, 1.8, 0.06], [0.15, 0.95, -1.75], ports ? steel : sheet));
  if (!ports) return g;
  g.add(box([0.1, 1.5, 3.4], [0, 0.95, 0], navy), box([0.35, 0.85, 1.2], [0.2, 0.95, 0.3], fast ? copper : gunmetal));
  if (fast) g.add(box([0.12, 0.08, 3.2], [0, 1.74, 0], lamp));
  for (let i = 0; i < ports; i++) {
    g.add(box([0.42, 0.3, 0.9], [0.2, 0.45 + i * 0.42, -1.5], kind === 'fiber' ? steel : gunmetal));
    const light = box([0.08, 0.08, 0.05], [0.43, 0.62 + i * 0.42, -1.8], kind === 'fiber' ? blue : green);
    light.userData.blink = true;
    g.add(light);
  }
  return g;
}

const spec = (kasa: number, part: 'islemci' | 'bellek', level: number) => cases[kasa - 1]!.parts[part][level - 1]!;
const patch = new THREE.MeshStandardMaterial({ color: 0x2f5fa8, roughness: 0.55 });
shared.add(patch);

/* ---------- iş istasyonu ---------- */

const stationSockets: readonly Vec[] = [[-2.6, 0.08, -1.9], [2.2, 0.08, -1.9]];
const stationSlots: readonly Vec[] = [[-4.8, 0.08, -1.9], [4.8, 0.08, -1.9], [-5.4, 0.08, -1.9], [5.4, 0.08, -1.9]];

function stationBoard(): THREE.Group {
  const g = new THREE.Group();
  g.add(pcb(14, 11.4, '#12151c', 'rgb(150 128 88 / 0.4)', cases[1]!.parts.anakart[0]!.name));
  for (const at of stationSockets) g.add(socket(at));
  for (const at of stationSlots) g.add(slot(at, 4.2));
  for (let i = 0; i < 12; i++) {
    g.add(box([0.4, 0.34, 0.4], [-3.2 + i * 0.56, 0.25, -5], chip, 0.05));
    g.add(rod(0.14, 0.46, [-3.2 + i * 0.56, 0.3, -4.5], i % 2 ? steel : dark));
  }
  for (const z of [2, 3.1, 4.2]) g.add(box([5.4, 0.3, 0.26], [-3.3, 0.22, z], z === 3.1 ? steel : plastic));
  g.add(box([2.1, 0.5, 2.1], [2.7, 0.33, 3.3], gunmetal, 0.08), box([1.5, 0.03, 0.12], [2.7, 0.6, 3.3], lamp));
  for (let i = 0; i < 3; i++) g.add(box([0.6, 0.6, 1.1], [6.4, 0.38, 1.6 + i * 1.3], plastic));
  return g;
}
function tower(at: Vec, index: number, level: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(...at);
  g.add(box([1.5, 0.24, 1.5], [0, 0.32, 0], copper, 0.04));
  const glow = level > 2;
  for (const z of [-0.62, 0.62]) {
    for (let i = 0; i < 22; i++) g.add(box([2.3, 0.045, 0.72], [0, 0.72 + i * 0.11, z], i === 21 ? dark : glow ? copper : steel));
    for (const x of [-0.75, -0.28, 0.28, 0.75]) g.add(rod(0.085, 2.8, [x, 1.7, z], copper));
    g.add(busyLight([0, 3.12, z], index * 2 + (z > 0 ? 1 : 0), [1.4, 0.05, 0.12]));
    if (glow) g.add(box([2, 0.03, 0.08], [0, 3.09, z + 0.25], lamp));
  }
  for (const z of [1.2, -1.2]) {
    const fan = buildFan(1.05, glow);
    fan.position.set(0, 1.9, z);
    g.add(fan);
  }
  return g;
}
function stationFrame(): THREE.Group {
  const g = new THREE.Group();
  for (const x of [-7.4, 7.4]) for (const z of [-6.1, 6.1]) g.add(box([0.36, 4.6, 0.36], [x, 1.7, z], gunmetal, 0.05));
  for (const z of [-6.1, 6.1]) g.add(box([15.1, 0.3, 0.36], [0, -0.42, z], gunmetal, 0.05));
  for (const x of [-7.4, 7.4]) for (const y of [-0.42, 4]) g.add(box([0.36, 0.3, 12.5], [x, y, 0], gunmetal, 0.05));
  g.add(box([15.1, 0.3, 0.36], [0, 4, -6.1], gunmetal, 0.05), box([6, 0.08, 0.08], [0, 4.18, -6.1], lamp));
  g.add(box([3.4, 1.7, 3], [4.6, 0.52, 7.7], black, 0.06), box([0.8, 0.06, 0.8], [4.6, 1.4, 7.7], lamp));
  return g;
}

export const station: Rig = {
  build: {
    kasa: () => fuse(stationFrame()),
    anakart: () => fuse(stationBoard()),
    islemci: (level) => {
      const g = new THREE.Group();
      stationSockets.slice(0, spec(2, 'islemci', level).count).forEach((at, i) => g.add(tower(at, i, level)));
      return fuse(g);
    },
    bellek: (level) => {
      const g = new THREE.Group();
      for (const at of stationSlots.slice(0, spec(2, 'bellek', level).count)) g.add(stick(at, 4.2, level > 2));
      return fuse(g);
    },
    ethernet: () => {
      const g = new THREE.Group();
      const c = card([0, 0, 0], 2, 'ethernet');
      c.rotation.y = Math.PI / 2;
      c.position.set(-4.5, 0.25, 2);
      g.add(c);
      for (let i = 0; i < 2; i++) g.add(cable([[-6.3, 0.75 + i * 0.42, 1.8], [-7.6, 0.6, 1.6 - i * 0.3], [-9, -0.4, 1.2 - i * 0.5], [-15, -0.47, 0 - i]], 0.12, patch));
      return fuse(g);
    },
    fiber: (level) => {
      const g = new THREE.Group();
      const c = card([0, 0, 0], level ? 2 : 0, 'fiber');
      c.rotation.y = Math.PI / 2;
      c.position.set(-4.5, 0.25, 4.2);
      g.add(c);
      if (level) for (let i = 0; i < 2; i++) g.add(fiberCable([[-6.3, 0.75 + i * 0.42, 4], [-7.6, 0.5, 4 + i * 0.3], [-9, -0.5, 5.2 + i * 0.5], [-15, -0.52, 7 + i]]));
      return fuse(g);
    },
  },
  focus: { kasa: [0, 0.6, 0.6], anakart: [0, 0.3, 0.6], islemci: [-0.2, 0.8, -0.6], bellek: [0, 0.4, -0.2], ethernet: [-2, 0.4, 1.4], fiber: [-2, 0.4, 2] },
  camera: [11, 19.5, 23.5],
  reach: [12, 38],
  floor: -0.6,
  room: 'desk',
};

/* ---------- raf sunucusu ve kabin ---------- */

const W = 12.6;
const H = 1.9;

/** Açık tepsi, önü +z. `rows`: her sırada dört işlemci ve sekiz bellek yuvası vardır. */
function tray(kasa: 3 | 4) {
  const rows = kasa - 2;
  const D = rows === 1 ? 17 : 23;
  const back = -D / 2;
  const front = D / 2;
  const top = rows === 2;
  const sockets: Vec[] = [];
  const slots: Vec[] = [];
  for (let r = 0; r < rows; r++) {
    const z = front - 6.1 - r * 5.9;
    for (const k of [0, 1]) for (const x of [-1, 1]) sockets.push([x * 1.65, 0.08, z - k * 2.85]);
    for (let i = 0; i < 4; i++) for (const x of [-1, 1]) slots.push([x * (3.45 + i * 0.62), 0.05, z - 1.42]);
  }

  const chassis = () => {
    const g = new THREE.Group();
    g.add(box([W, 0.12, D], [0, -0.2, 0], sheet), box([W, H, 0.1], [0, H / 2 - 0.2, back], sheet));
    for (const x of [-1, 1]) g.add(box([0.12, H, D], [(x * W) / 2, H / 2 - 0.2, 0], sheet));
    for (let i = 0; i < 12; i++) {
      const x = -W / 2 + 0.62 + (i * (W - 0.2)) / 12;
      g.add(box([0.92, H - 0.25, 2.6], [x, H / 2 - 0.15, front - 1.3], black, 0.04), box([0.7, 0.9, 0.06], [x, 0.7, front + 0.02], gunmetal));
      for (let k = 0; k < 4; k++) g.add(box([0.6, 0.05, 0.05], [x, 0.4 + k * 0.2, front + 0.06], dark));
      g.add(box([0.12, 0.08, 0.05], [x - 0.22, 1.36, front + 0.04], green), box([0.12, 0.08, 0.05], [x + 0.05, 1.36, front + 0.04], i % 3 ? blue : lamp));
    }
    for (let i = 0; i < 6; i++) {
      const fan = buildFan(0.78, top);
      fan.scale.set(1.12, 1, 1.6);
      fan.position.set(-W / 2 + 1.1 + i * 2.08, 0.72, front - 3.5);
      g.add(fan);
    }
    for (let i = 0; i < 2; i++) {
      const x = W / 2 - 1.3 - i * 2.25;
      g.add(box([2.1, 1.5, 3], [x, 0.62, back + 1.6], black, 0.05), box([0.5, 0.08, 0.9], [x, 1.4, back + 1.6], lamp));
    }
    return g;
  };
  const board = () => {
    const g = new THREE.Group();
    const depth = D - 7.2;
    const plate = pcb(W - 0.5, depth, top ? '#17131f' : '#0d2b28', top ? 'rgb(214 150 190 / 0.34)' : 'rgb(120 205 170 / 0.32)', cases[kasa - 1]!.parts.anakart[0]!.name);
    plate.position.set(0, -0.02, front - 4.4 - depth / 2);
    g.add(plate);
    for (const at of sockets) g.add(socket(at));
    for (const at of slots) g.add(slot(at, 4.4));
    return g;
  };
  const build: Rig['build'] = {
    kasa: () => fuse(chassis()),
    anakart: () => fuse(board()),
    islemci: (level) => {
      const g = new THREE.Group();
      sockets.slice(0, spec(kasa, 'islemci', level).count).forEach((at, i) => g.add(sink(at, i, level > 2)));
      return fuse(g);
    },
    bellek: (level) => {
      const g = new THREE.Group();
      for (const at of slots.slice(0, spec(kasa, 'bellek', level).count)) g.add(stick(at, 4.4, level > 2));
      return fuse(g);
    },
    ethernet: () => {
      const g = card([-W / 2 + 1, 0, back + 1.85], 2, 'ethernet');
      for (let i = 0; i < 2; i++) g.add(cable([[0.2, 0.45 + i * 0.42, -2], [0.2, 0.5, -3], [-1.4, 0.1 - i * 0.2, -4.4], [-5, -0.35, -6 - i]], 0.1, patch));
      return fuse(g);
    },
    fiber: (level) => {
      const g = new THREE.Group();
      const fast = kasa === 4 && level > 1;
      for (let n = 0; n < (fast ? 2 : 1); n++) {
        const x = -W / 2 + 2.4 + n * 1.3;
        g.add(card([x, 0, back + 1.85], level ? 3 : 0, 'fiber', fast));
        if (level) for (let i = 0; i < 3; i++) g.add(fiberCable([[x + 0.2, 0.45 + i * 0.42, back - 0.1], [x + 0.3, 0.6 + i * 0.3, back - 1.2], [x + 1.4 + i * 0.3, 0.2, back - 2.6], [x + 6 + i, -0.35, back - 5 - i]]));
      }
      return fuse(g);
    },
  };
  return { build, back, front };
}

/** Dolap: ışıklı disk rafları, anahtar cihazları ve fiber demetleri. Ortadakinin bir tepsisi öne çekilidir. */
function cabinet(x: number, open: boolean): THREE.Group {
  const c = new THREE.Group();
  const tall = 27;
  const wide = 13.6;
  const deep = 24;
  c.position.x = x;
  for (const a of [-1, 1]) for (const z of [-1, 1]) c.add(box([0.6, tall, 0.6], [(a * wide) / 2, tall / 2, (z * deep) / 2 - 6], black));
  for (const y of [0.3, tall]) c.add(box([wide + 0.6, 0.6, deep + 0.6], [0, y, -6], black));
  for (const a of [-1, 1]) c.add(box([0.1, tall, deep], [a * (wide / 2 + 0.2), tall / 2, -6], black));
  const front = 5.95;
  const shelf = (y: number, h: number) => c.add(box([wide - 0.7, h - 0.12, deep - 2], [0, y + h / 2, front - 0.05 - (deep - 2) / 2], black, 0.05));
  const disks = (y: number, h: number) => {
    shelf(y, h);
    for (let row = 0; row < Math.round(h / 1.1); row++) {
      for (let i = 0; i < 12; i++) {
        const px = -5.8 + i * 1.055;
        const py = y + 0.6 + row * 1.05;
        c.add(box([0.95, 0.85, 0.12], [px, py, front], gunmetal), box([0.6, 0.06, 0.05], [px, py - 0.2, front + 0.08], dark));
        c.add(box([0.1, 0.1, 0.05], [px - 0.3, py + 0.25, front + 0.08], (i * 7 + row) % 5 ? green : lamp));
      }
    }
  };
  const lines = (y: number) => {
    shelf(y, 1.4);
    for (let i = 0; i < 16; i++) {
      for (let k = 0; k < 2; k++) {
        const px = -5.6 + i * 0.72;
        const py = y + 0.4 + k * 0.5;
        c.add(box([0.5, 0.32, 0.12], [px, py, front], steel), box([0.09, 0.07, 0.05], [px + 0.3, py + 0.16, front + 0.06], i % 4 ? blue : green));
        if (i % 2 === k) c.add(cable([[px, py, front], [px, py - 0.2, front + 0.8], [px * 0.7 + 2.6, y - 0.5, front + 1], [6.25, y - 1.4, front + 0.6], [6.45, y - 9, front + 0.45]], 0.05, aqua));
      }
    }
  };
  lines(23.6);
  lines(21.9);
  disks(16.9, 2.3);
  if (!open) disks(11, 3.4);
  disks(6.2, 3.4);
  disks(3.6, 2.3);
  shelf(0.8, 2.6);
  c.add(box([3, 1.1, 0.1], [-3.6, 2.1, front], dark), box([2.6, 0.12, 0.06], [-3.6, 2.3, front + 0.06], lamp), box([1.7, 0.12, 0.06], [-4.05, 1.95, front + 0.06], green));
  return c;
}

const small = tray(3);
export const server: Rig = {
  build: small.build,
  focus: { kasa: [0, 0, 0.6], anakart: [0, 0, 0], islemci: [0, 0.4, 0.6], bellek: [0, 0.4, 0.6], ethernet: [-1.6, 0.4, -2.4], fiber: [-1.4, 0.4, -2.4] },
  camera: [14, 18, 20],
  reach: [12, 44],
  floor: -0.5,
  room: 'server',
};

const big = tray(4);
export const rack: Rig = {
  build: {
    ...big.build,
    kasa: () => {
      const g = big.build.kasa(1);
      const row = new THREE.Group();
      for (const x of [-14.6, 0, 14.6]) row.add(cabinet(x, x === 0));
      row.position.set(0, -11.2, -11.5);
      for (const a of [-1, 1]) row.add(box([0.16, 0.5, 20], [a * 6.5, 11.6, 8], steel));
      row.traverse((o) => void (o.userData.loose = true));
      g.add(fuse(row));
      return g;
    },
  },
  focus: { kasa: [0, 0.4, 0], anakart: [0, 0, 1.4], islemci: [0, 0.4, 2], bellek: [0, 0.4, 2], ethernet: [-2, 0.4, -2], fiber: [-1.6, 0.4, -2] },
  camera: [17, 20, 29],
  reach: [14, 62],
  floor: -11.2,
  room: 'server',
};
