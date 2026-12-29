import * as THREE from 'three';
import { cases } from '../../core/content';
import { box, buildFan, cable, chip, copper, dark, fuse, gold, gunmetal, lamp, paint, plastic, rod, seeded, shared, steel, type Rig } from './kit';

/** Açık duran masaüstü: her seviyede başka bir anakart, soğutucu, bellek ve ağ kartı. */
/** Devre yolları, lehim noktaları ve baskı yazısı. */
function boardTexture(name: string, level: number) {
  return paint(2048, (c) => {
    const rnd = seeded(77 + level);
    c.fillStyle = level > 2 ? '#1c1022' : level > 1 ? '#12151c' : '#0f3a33';
    c.fillRect(0, 0, 2048, 2048);
    c.lineCap = 'round';
    for (let bundle = 0; bundle < 60; bundle++) {
      let x = rnd() * 2048;
      let y = rnd() * 2048;
      const lines = 3 + Math.floor(rnd() * 7);
      const across = rnd() < 0.5;
      const a = 120 + rnd() * 420;
      const b = 60 + rnd() * 200;
      const turn = rnd() < 0.5 ? 1 : -1;
      c.strokeStyle = level > 2 ? 'rgb(214 150 190 / 0.36)' : level > 1 ? 'rgb(150 128 88 / 0.34)' : 'rgb(120 205 170 / 0.3)';
      c.lineWidth = 4;
      for (let i = 0; i < lines; i++) {
        c.beginPath();
        c.moveTo(x, y);
        if (across) {
          c.lineTo(x + a, y);
          c.lineTo(x + a + b, y + b * turn);
          c.lineTo(x + a * 1.6 + b, y + b * turn);
          y += 11;
        } else {
          c.lineTo(x, y + a);
          c.lineTo(x + b * turn, y + a + b);
          c.lineTo(x + b * turn, y + a * 1.6 + b);
          x += 11;
        }
        c.stroke();
      }
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = rnd() < 0.7 ? 'rgb(217 164 65 / 0.75)' : 'rgb(210 220 230 / 0.6)';
      const x = rnd() * 2048;
      const y = rnd() * 2048;
      if (rnd() < 0.6) {
        c.beginPath();
        c.arc(x, y, 4 + rnd() * 4, 0, 7);
        c.fill();
      } else {
        c.fillRect(x, y, 9, 16);
        c.fillRect(x + 20, y, 9, 16);
      }
    }
    c.fillStyle = 'rgb(235 240 245 / 0.9)';
    c.font = '600 92px "IBM Plex Sans Condensed", sans-serif';
    c.fillText(name.toUpperCase(), 1130, 1930);
  });
}

function buildBoard(level: number): THREE.Group {
  const g = new THREE.Group();
  const top = new THREE.MeshStandardMaterial({
    map: boardTexture(cases[0]!.parts.anakart[level - 1]!.name, level),
    roughness: 0.5,
    metalness: 0.25,
  });
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(10, 0.16, 10), [dark, dark, top, dark, dark, dark]);
  pcb.receiveShadow = pcb.castShadow = true;
  g.add(pcb);

  for (const x of [-4.7, 0.4, 4.7]) for (const z of [-4.7, 0.3, 4.7]) g.add(rod(0.17, 0.08, [x, 0.12, z], steel));

  // Arka paneldeki bağlantı noktaları.
  for (const [z, height, depth] of [[-3.9, 1.25, 1.3], [-2.6, 0.75, 1.1], [-1.4, 0.75, 1.1]] as const) {
    g.add(box([1.5, height, depth], [-4.45, height / 2 + 0.08, z], steel, 0.05));
    for (const x of [-4.85, -4.45, -4.05]) g.add(box([0.08, 0.02, depth * 0.7], [x, height + 0.09, z], dark));
  }
  if (level > 1) {
    g.add(box([1.75, 0.18, 4.1], [-4.35, 1.42, -2.55], dark, 0.06));
    g.add(box([0.08, 0.04, 3.4], [-3.75, 1.52, -2.55], lamp));
  }

  // Güç katı: soğutucu, bobinler ve kondansatörler.
  const heat = level > 1 ? gunmetal : steel;
  for (let i = 0; i < 9; i++) g.add(box([0.5, 0.75, 0.1], [-3.05, 0.45, -3.7 + i * 0.32], heat));
  g.add(box([0.55, 0.3, 2.8], [-3.05, 0.24, -2.42], heat));
  for (let i = 0; i < 6; i++) {
    g.add(box([0.36, 0.32, 0.36], [-2.1 + i * 0.52, 0.24, -4.5], chip, 0.05));
    g.add(rod(0.15, 0.46, [-2.1 + i * 0.52, 0.3, -4.0], i % 2 ? steel : dark));
  }
  for (const [x, z] of [[1.75, 0.2], [1.75, 0.65], [4.2, 0.9], [4.2, 1.35], [-1.6, 4.4], [-1.15, 4.4]] as const) {
    g.add(rod(0.15, 0.46, [x, 0.3, z], steel));
  }

  // İşlemci yuvası, bellek yuvaları, kart yuvaları.
  g.add(box([2.5, 0.12, 2.5], [-0.75, 0.14, -2.3], plastic));
  g.add(box([1.9, 0.12, 1.9], [-0.75, 0.24, -2.3], steel, 0.04));
  for (let i = 0; i < 4; i++) {
    g.add(box([0.26, 0.26, 4.5], [2.15 + i * 0.46, 0.2, -2.3], plastic));
    for (const z of [-4.62, 0.02]) g.add(box([0.24, 0.46, 0.16], [2.15 + i * 0.46, 0.3, z], level > 1 ? lamp : steel));
  }
  for (const z of [1.35, 2.75, 3.95]) {
    g.add(box([4.6, 0.3, 0.26], [-1.7, 0.22, z], z === 2.75 && level > 1 ? steel : plastic));
    g.add(box([4.4, 0.02, 0.07], [-1.7, 0.38, z], gold));
  }

  // Yonga seti, disk, pil, güç ve veri girişleri.
  g.add(box([1.8, level > 1 ? 0.45 : 0.3, 1.8], [2.9, 0.3, 2.7], heat, 0.08));
  if (level > 1) g.add(box([1.3, 0.03, 0.12], [2.9, 0.54, 2.7], lamp));
  g.add(box([2.6, 0.06, 0.7], [-1.9, 0.22, 2.05], new THREE.MeshStandardMaterial({ color: 0x172d4d, roughness: 0.5 })));
  for (let i = 0; i < 3; i++) g.add(box([0.6, 0.08, 0.5], [-2.7 + i * 0.8, 0.28, 2.05], chip));
  g.add(rod(0.42, 0.12, [0.95, 0.16, 3.4], steel, 32));
  g.add(box([0.5, 0.6, 2.1], [4.55, 0.38, -2.2], plastic));
  for (let i = 0; i < 2; i++) g.add(box([0.6, 0.5, 0.7], [4.5, 0.33, 2.2 + i * 0.8], plastic));
  return g;
}

/** En üst işlemcinin sıvı soğutması: pompa, iki hortum ve kartın kenarında üç pervaneli radyatör. */
function waterCooler(g: THREE.Group): THREE.Group {
  g.add(box([1.7, 0.2, 1.7], [0, 0.12, 0], copper, 0.04), rod(0.82, 0.8, [0, 0.62, 0], dark, 40), rod(0.7, 0.05, [0, 1.04, 0], gunmetal, 40));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.05, 10, 60), lamp);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.04;
  g.add(ring);
  for (const x of [-0.35, 0.35]) g.add(cable([[x, 0.8, -0.6], [x * 1.6, 1.7, -1.5], [x * 3 + 0.4, 2.6, -2.6], [x * 4 + 0.6, 2.2, -3.2]], 0.13, dark));
  g.add(box([8.4, 2.7, 0.55], [0.75, 1.3, -3.45], gunmetal, 0.05));
  for (let i = 0; i < 26; i++) g.add(box([0.05, 2.4, 0.6], [-3.15 + i * 0.31, 1.3, -3.45], steel));
  for (const x of [-1.85, 0.75, 3.35]) {
    const fan = buildFan(1.08, true);
    fan.position.set(x, 1.3, -2.95);
    g.add(fan);
  }
  return g;
}

function buildCpu(level: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(-0.75, 0.3, -2.3);
  if (level === 1) {
    g.add(box([2.1, 0.14, 2.1], [0, 0.1, 0], steel));
    for (let i = 0; i < 17; i++) g.add(box([0.05, 0.75, 2.1], [-1.02 + i * 0.1275, 0.5, 0], steel));
    const fan = buildFan(0.92, false);
    fan.rotation.x = -Math.PI / 2;
    fan.position.y = 1.08;
    g.add(fan);
    return g;
  }
  if (level > 3) return waterCooler(g);
  g.add(box([1.5, 0.24, 1.5], [0, 0.14, 0], copper, 0.04));
  const towers = level === 2 ? [0] : [-0.62, 0.62];
  for (const z of towers) {
    const depth = level === 2 ? 1.1 : 0.72;
    for (let i = 0; i < 22; i++) g.add(box([2.3, 0.045, depth], [0, 0.62 + i * 0.115, z], i === 21 ? dark : steel));
    for (const x of [-0.75, -0.28, 0.28, 0.75]) g.add(rod(0.085, 2.95, [x, 1.65, z], copper));
    if (level > 2) g.add(box([1.5, 0.03, 0.1], [0, 3.07, z], lamp));
  }
  for (const z of level === 2 ? [0.76] : [1.2, -1.2]) {
    const fan = buildFan(1.05, level > 2);
    fan.position.set(0, 1.85, z);
    g.add(fan);
  }
  return g;
}

function buildRam(level: number): THREE.Group {
  const g = new THREE.Group();
  const count = level === 1 ? 1 : level === 2 ? 2 : 4;
  const green = new THREE.MeshStandardMaterial({ color: 0x1b5a45, roughness: 0.55 });
  for (let i = 0; i < count; i++) {
    const stick = new THREE.Group();
    stick.position.set(2.15 + i * 0.46, 0.28, -2.3);
    stick.add(box([0.07, 1.05, 4.1], [0, 0.6, 0], green));
    stick.add(box([0.08, 0.1, 3.9], [0, 0.12, 0], gold));
    if (level === 1) {
      for (let c = 0; c < 8; c++) {
        for (const x of [-0.07, 0.07]) stick.add(box([0.07, 0.55, 0.38], [x, 0.68, -1.72 + c * 0.49], chip));
      }
    } else {
      stick.add(box([0.24, 1, 4.14], [0, 0.72, 0], gunmetal, 0.04));
      for (let c = 0; c < 7; c++) stick.add(box([0.26, 0.5, 0.09], [0, 0.72, -1.5 + c * 0.5], dark));
      if (level > 2) stick.add(box([0.17, 0.16, 4.1], [0, 1.28, 0], lamp, 0.05));
      if (level > 3) {
        // 8 GB'lık çubuklar: bakır kanatlı, yandan da ışıklı ve daha uzun.
        for (let c = 0; c < 11; c++) stick.add(box([0.2, 0.42, 0.2], [0, 1.55, -1.9 + c * 0.38], copper));
        for (const x of [-0.13, 0.13]) stick.add(box([0.02, 0.07, 3.7], [x, 1.02, 0], lamp));
      }
    }
    g.add(stick);
  }
  return g;
}

const patch = new THREE.MeshStandardMaterial({ color: 0x2f5fa8, roughness: 0.55 });
shared.add(patch);

function buildNet(level: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(0, 0.3, 2.75);
  const length = [2.6, 3.4, 4.4, 5.8][level - 1]!;
  const board = new THREE.MeshStandardMaterial({ color: level === 1 ? 0x1b5a45 : 0x10192e, roughness: 0.5 });
  const left = -4.75;
  g.add(box([length, 1.7, 0.09], [left + length / 2, 1.05, 0], board));
  g.add(box([1.9, 0.2, 0.08], [left + 1.9, 0.12, 0], gold));
  g.add(box([0.06, 2.5, 1.15], [left - 0.05, 1.2, 0], steel));
  const ports = level > 2 ? 2 : 1;
  const shrouded = level > 3;
  const led = new THREE.MeshStandardMaterial({ color: 0x0b2413, emissive: 0x7dffb0, emissiveIntensity: 2 });
  for (let i = 0; i < ports; i++) {
    const y = 0.75 + i * 0.8;
    g.add(box([0.85, 0.66, 0.72], [left + 0.36, y, 0.38], steel));
    const light = box([0.05, 0.1, 0.12], [left + 0.8, y + 0.22, 0.6], led);
    light.userData.blink = true;
    g.add(light);
  }
  g.add(box([0.7, 0.7, 0.1], [left + 1.75, 1.15, 0.09], chip));
  if (level === 1) {
    for (let i = 0; i < 4; i++) g.add(box([0.12, 0.22, 0.08], [left + 1.25 + i * 0.3, 0.5, 0.08], steel));
    g.add(rod(0.1, 0.24, [left + 2.3, 1.5, 0.1], steel));
  } else {
    for (let i = 0; i < (level === 2 ? 8 : 15); i++) {
      g.add(box([0.06, 1.1, 0.42], [left + 1.35 + i * 0.19, 1.15, 0.26], level === 2 ? gunmetal : copper));
    }
    if (shrouded) {
      g.add(box([length - 1.3, 1.5, 0.5], [left + length / 2 + 0.55, 1.1, 0.32], dark, 0.08));
      const fan = buildFan(0.6, true);
      fan.position.set(left + length - 1.1, 1.1, 0.62);
      g.add(fan);
      for (let i = 0; i < 5; i++) g.add(box([0.5, 0.06, 0.04], [left + 1.9 + i * 0.1, 0.62 + i * 0.24, 0.6], lamp));
    }
    if (level > 2) g.add(box([length - 0.2, 0.06, 0.12], [left + length / 2, 1.93, 0], lamp));
  }
  for (let i = 0; i < (shrouded ? 2 : 1); i++) {
    const y = 0.75 + i * 0.8;
    g.add(cable([[-4.9, y, 0.38], [-6, y - 0.05, 0.5 + i * 0.4], [-6.9, -0.1, 1.2 + i * 0.5], [-8, -0.42, 2.8 + i * 0.4], [-10.5, -0.42, 4 + i * 0.4]], 0.13, patch));
  }
  return g;
}


/** Anakartı masadan ayıran test çerçevesi. */
function buildFrame(): THREE.Group {
  const g = new THREE.Group();
  for (const x of [-4.7, 4.7]) for (const z of [-4.7, 4.7]) g.add(rod(0.16, 0.5, [x, -0.32, z], gold));
  for (const z of [-5.35, 5.35]) g.add(box([11.4, 0.22, 0.3], [0, -0.46, z], gunmetal, 0.05));
  for (const x of [-5.55, 5.55]) g.add(box([0.3, 0.22, 10.9], [x, -0.46, 0], gunmetal, 0.05));
  return g;
}

export const desk: Rig = {
  build: {
    kasa: () => fuse(buildFrame()),
    anakart: (level) => fuse(buildBoard(level)),
    islemci: (level) => fuse(buildCpu(level)),
    bellek: (level) => fuse(buildRam(level)),
    ethernet: (level) => fuse(buildNet(level)),
    fiber: () => new THREE.Group(),
  },
  focus: { kasa: [0, 0, 1], anakart: [0, 0, 1], islemci: [-0.4, 0.6, 0.3], bellek: [0.8, 0.4, 0.3], ethernet: [-1.4, 0.4, 1.8], fiber: [0, 0, 1] },
  camera: [9.4, 15.4, 15],
  reach: [10, 30],
  floor: -0.6,
  room: 'desk',
};
