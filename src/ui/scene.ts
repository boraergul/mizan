import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { partIds, type Machine, type PartId } from '../core/content';
import { partAt } from '../core/rules';

export type Scene = {
  setMachine: (machine: Machine) => void;
  select: (part: PartId) => void;
  setLoad: (load: 'pass' | 'download' | null) => void;
  dispose: () => void;
};

const AMBER = 0xf3ae45;
const steel = new THREE.MeshStandardMaterial({ color: 0xa4aebd, metalness: 0.95, roughness: 0.32 });
const dark = new THREE.MeshStandardMaterial({ color: 0x14171d, metalness: 0.3, roughness: 0.55 });
const chip = new THREE.MeshStandardMaterial({ color: 0x1c1f26, metalness: 0.1, roughness: 0.45 });
const plastic = new THREE.MeshStandardMaterial({ color: 0x23272f, roughness: 0.75 });
const gold = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.3 });
const copper = new THREE.MeshStandardMaterial({ color: 0xc8764a, metalness: 1, roughness: 0.28 });
const gunmetal = new THREE.MeshStandardMaterial({ color: 0x4a5262, metalness: 0.9, roughness: 0.38 });
const lamp = new THREE.MeshStandardMaterial({ color: 0x2a1c05, emissive: AMBER, emissiveIntensity: 1.1 });
const shared = new Set<THREE.Material>([steel, dark, chip, plastic, gold, copper, gunmetal, lamp]);

type Vec = readonly [number, number, number];

function box(size: Vec, at: Vec, material: THREE.Material, radius = 0): THREE.Mesh {
  const geometry = radius ? new RoundedBoxGeometry(...size, 3, radius) : new THREE.BoxGeometry(...size);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...at);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function rod(radius: number, height: number, at: Vec, material: THREE.Material, sides = 20): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, sides), material);
  mesh.position.set(...at);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function paint(size: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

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
    map: boardTexture(partAt('anakart', level).name, level),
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
  for (let i = 0; i < (level > 1 ? 4 : 2); i++) {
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

/** Pervane; `userData.spin` olan grup her karede döner. */
function buildFan(radius: number, glow: boolean): THREE.Group {
  const g = new THREE.Group();
  const half = radius * 1.12;
  const frame = new THREE.Shape();
  frame.moveTo(-half, -half);
  frame.lineTo(half, -half);
  frame.lineTo(half, half);
  frame.lineTo(-half, half);
  frame.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, radius, 0, Math.PI * 2, true);
  frame.holes.push(hole);
  const shell = new THREE.Mesh(
    new THREE.ExtrudeGeometry(frame, { depth: 0.36, bevelEnabled: false, curveSegments: 40 }),
    dark,
  );
  shell.position.z = -0.18;
  shell.castShadow = shell.receiveShadow = true;
  g.add(shell);
  if (glow) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.01, 0.035, 10, 60), lamp);
    ring.position.z = 0.19;
    g.add(ring);
  }
  const rotor = new THREE.Group();
  rotor.userData.spin = true;
  const hub = rod(radius * 0.32, 0.3, [0, 0, 0], plastic, 28);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);
  const blade = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.5, side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const arm = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(radius * 0.28, -radius * 0.09);
    shape.quadraticCurveTo(radius * 0.7, -radius * 0.3, radius * 0.95, -radius * 0.12);
    shape.lineTo(radius * 0.93, radius * 0.22);
    shape.quadraticCurveTo(radius * 0.6, radius * 0.08, radius * 0.28, radius * 0.12);
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 10), blade);
    mesh.rotation.x = 0.45;
    arm.add(mesh);
    arm.rotation.z = (i / 9) * Math.PI * 2;
    rotor.add(arm);
  }
  g.add(rotor);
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
    }
    g.add(stick);
  }
  return g;
}

function buildNet(level: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(0, 0.3, 2.75);
  const length = [2.6, 3.4, 4.4][Math.min(level, 3) - 1]!;
  const board = new THREE.MeshStandardMaterial({ color: level === 1 ? 0x1b5a45 : 0x10192e, roughness: 0.5 });
  const left = -4.75;
  g.add(box([length, 1.7, 0.09], [left + length / 2, 1.05, 0], board));
  g.add(box([1.9, 0.2, 0.08], [left + 1.9, 0.12, 0], gold));
  g.add(box([0.06, 2.5, 1.15], [left - 0.05, 1.2, 0], steel));
  const ports = level > 2 ? 2 : 1;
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
    if (level > 2) g.add(box([length - 0.2, 0.06, 0.12], [left + length / 2, 1.93, 0], lamp));
  }
  const wire = new THREE.CatmullRomCurve3(
    [[-4.9, 0.75, 0.38], [-6, 0.7, 0.5], [-6.9, -0.1, 1.2], [-8, -0.42, 2.8], [-10.5, -0.42, 4]].map(
      (p) => new THREE.Vector3(...(p as [number, number, number])),
    ),
  );
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(wire, 50, 0.13, 12),
    new THREE.MeshStandardMaterial({ color: 0x2f5fa8, roughness: 0.55 }),
  );
  cable.castShadow = true;
  g.add(cable);
  return g;
}

const builders: Record<PartId, (level: number) => THREE.Group> = {
  anakart: buildBoard,
  islemci: buildCpu,
  bellek: buildRam,
  ethernet: buildNet,
};
const focus: Record<PartId, Vec> = {
  anakart: [0, 0, 0],
  islemci: [-0.4, 0.6, -0.7],
  bellek: [0.8, 0.4, -0.7],
  ethernet: [-1.4, 0.4, 0.8],
};

function release(object: THREE.Object3D) {
  object.traverse((o) => {
    if (!(o instanceof THREE.Mesh || o instanceof THREE.LineSegments)) return;
    o.geometry.dispose();
    for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) {
      if (shared.has(m)) continue;
      m.map?.dispose();
      m.dispose();
    }
  });
}

/** Masadaki bilgisayar. Tarayıcı WebGL açamazsa hata fırlatır; arayüz listeyle devam eder. */
export function createScene(canvas: HTMLCanvasElement, onPick: (part: PartId) => void): Scene {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
  pmrem.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.38;

  const key = new THREE.SpotLight(0xffd9a0, 420, 40, 0.62, 0.7);
  key.position.set(8, 13, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  const rim = new THREE.DirectionalLight(0x7fa6ff, 1.6);
  rim.position.set(-9, 6, -7);
  scene.add(key, key.target, rim);

  const wood = paint(1024, (c) => {
    c.fillStyle = '#3a2a20';
    c.fillRect(0, 0, 1024, 1024);
    const rnd = seeded(9);
    for (let i = 0; i < 520; i++) {
      const y = rnd() * 1024;
      c.strokeStyle = rnd() < 0.5 ? 'rgb(20 12 8 / 0.28)' : 'rgb(120 86 60 / 0.16)';
      c.lineWidth = 0.5 + rnd() * 2.5;
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(340, y + rnd() * 18 - 9, 680, y + rnd() * 18 - 9, 1024, y);
      c.stroke();
    }
  });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  wood.repeat.set(2, 2);
  const desk = new THREE.Mesh(
    new THREE.CircleGeometry(40, 64),
    new THREE.MeshStandardMaterial({ map: wood, roughness: 0.72 }),
  );
  desk.rotation.x = -Math.PI / 2;
  desk.position.y = -0.6;
  desk.receiveShadow = true;
  scene.add(desk);
  for (const x of [-4.7, 4.7]) for (const z of [-4.7, 4.7]) scene.add(rod(0.16, 0.5, [x, -0.32, z], gold));
  scene.fog = new THREE.Fog(0x0b1122, 25, 42);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  camera.position.set(9.4, 15.4, 15);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = !still;
  controls.minDistance = 10;
  controls.maxDistance = 30;
  controls.maxPolarAngle = 1.35;

  const frameBox = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: AMBER, transparent: true, opacity: 0.9, toneMapped: false }),
  );
  scene.add(frameBox);

  const parts = {} as Record<PartId, { level: number; group: THREE.Group; drop: number }>;
  let selected: PartId = 'islemci';
  let load: 'pass' | 'download' | null = null;
  let frame = 0;
  let last = performance.now();

  /** Seçili parçanın çevresine köşe işaretleri çizer. */
  const outline = () => {
    const part = parts[selected];
    if (!part) return;
    const bounds = new THREE.Box3();
    part.group.updateWorldMatrix(true, true);
    part.group.traverse((o) => {
      // Kablo kadrajın dışına uzanır; işaretin içine alınmaz.
      if (o instanceof THREE.Mesh && !(o.geometry instanceof THREE.TubeGeometry)) bounds.expandByObject(o);
    });
    bounds.min.y -= part.drop;
    bounds.max.y -= part.drop;
    bounds.expandByScalar(0.12);
    const { min, max } = bounds;
    const points: number[] = [];
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
      const arm = 0.4;
      const inward = [x === min.x ? arm : -arm, y === min.y ? Math.min(arm, (max.y - min.y) / 3) : -Math.min(arm, (max.y - min.y) / 3), z === min.z ? arm : -arm];
      points.push(x, y, z, x + inward[0]!, y, z, x, y, z, x, y + inward[1]!, z, x, y, z, x, y, z + inward[2]!);
    }
    frameBox.geometry.dispose();
    frameBox.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  };

  const pointer = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const partUnder = (e: PointerEvent): PartId | null => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(Object.values(parts).map((p) => p.group), true)[0]?.object;
    let node: THREE.Object3D | null = hit ?? null;
    while (node && !node.userData.part) node = node.parent;
    return (node?.userData.part as PartId | undefined) ?? null;
  };
  let pressed = { x: 0, y: 0 };
  const onDown = (e: PointerEvent) => (pressed = { x: e.clientX, y: e.clientY });
  const onUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 5) return;
    const part = partUnder(e);
    if (part) onPick(part);
  };
  const onMove = (e: PointerEvent) => {
    if (!e.buttons) canvas.style.cursor = partUnder(e) ? 'pointer' : 'grab';
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointermove', onMove);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement ?? canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Dar kadrajda bilgisayarın iki yanı da görünsün.
    camera.fov = w < h ? 34 * Math.min(1.5, h / w) : 34;
    camera.updateProjectionMatrix();
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas.parentElement ?? canvas);
  resize();

  const goal = new THREE.Vector3();
  const centre = new THREE.Vector3(0, 0, 1);
  const animate = (now: number) => {
    frame = requestAnimationFrame(animate);
    const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
    last = now;
    goal.set(...focus[selected]).add(centre);
    controls.target.lerp(goal, still ? 1 : 1 - Math.exp(-4 * dt));
    for (const part of Object.values(parts)) {
      part.drop = still || part.drop < 0.004 ? 0 : part.drop * Math.exp(-7 * dt);
      part.group.position.y = (part.group.userData.baseY as number) + part.drop;
      if (still) continue;
      part.group.traverse((o) => {
        if (o.userData.spin) o.rotation.z -= dt * (load === 'pass' ? 26 : 7);
        if (o.userData.blink) o.visible = load === 'download' ? Math.floor(now / 60) % 2 === 0 : now % 1400 < 1250;
      });
    }
    controls.update();
    renderer.render(scene, camera);
  };
  frame = requestAnimationFrame(animate);

  return {
    setMachine(machine) {
      for (const id of partIds) {
        const level = machine[id];
        const old = parts[id];
        if (old?.level === level) continue;
        if (old) {
          scene.remove(old.group);
          release(old.group);
        }
        const group = builders[id](level);
        group.userData.part = id;
        group.userData.baseY = group.position.y;
        parts[id] = { level, group, drop: old && id !== 'anakart' ? 5 : 0 };
        group.position.y += parts[id].drop;
        scene.add(group);
      }
      outline();
    },
    select(part) {
      selected = part;
      outline();
    },
    setLoad(next) {
      load = next;
    },
    dispose() {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointermove', onMove);
      controls.dispose();
      release(scene);
      environment.dispose();
      renderer.dispose();
    },
  };
}
