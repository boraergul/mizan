import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { partIds, type Machine } from '../../src/core/content';
import type { Rig, Vec } from '../../src/ui/machine/kit';
import { rack, server } from '../../src/ui/machine/server';
import { floorOf } from '../../src/ui/scene';

/** Oyunun kendi makine sahnelerinden kısa filmler. `film.mjs` her kareyi `frame()` ile ister. */
type Look = { eye: Vec; at: Vec; fov?: number };
type Shot = { rig: Rig; machine: Machine; from: number; to: number; start: Look; end: Look; light: (t: number) => number; work: (t: number) => number; flow?: boolean; lamps?: (t: number) => boolean };

const serverFull: Machine = { kasa: 3, anakart: 1, islemci: 3, bellek: 3, ethernet: 1, fiber: 1 };
const rackFull: Machine = { kasa: 4, anakart: 1, islemci: 3, bellek: 3, ethernet: 1, fiber: 2 };
const ramp = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

const films: Record<string, Shot[]> = {
  // Dokuz yıldır karanlık duran sunucu açılır.
  merkez: [
    { rig: server, machine: serverFull, from: 0, to: 10, start: { eye: [15, 9, 22], at: [0, 0.4, 3] }, end: { eye: [9, 7.5, 18], at: [0, 0.4, 3] }, light: (t) => 0.05 + 0.95 * ramp(t, 2.5, 6), work: (t) => ramp(t, 5, 9) },
    { rig: server, machine: serverFull, from: 10, to: 22, start: { eye: [-6, 5.5, 7.5], at: [0.4, 0.6, 0.6] }, end: { eye: [3.5, 5, 8], at: [0, 0.6, 0] }, light: () => 1, work: () => 1 },
  ],
  // Işık fiberden akar, sonra kabinlerin arasına çıkılır.
  omurga: [
    { rig: server, machine: serverFull, from: 0, to: 10, start: { eye: [7, 4.5, -19], at: [-1, 0.4, -10] }, end: { eye: [-1, 3, -16], at: [-3.4, 0.7, -8.4] }, light: () => 0.75, work: () => 1, flow: true },
    { rig: rack, machine: rackFull, from: 10, to: 22, start: { eye: [30, 12, 30], at: [2, 5, -4], fov: 40 }, end: { eye: [6, 9, 38], at: [0, 4, -4], fov: 40 }, light: (t) => 0.35 + 0.65 * ramp(t, 10, 13), work: () => 1, flow: true },
  ],
  // Sekiz işlemci aynı anda susar.
  ayna: [
    { rig: rack, machine: rackFull, from: 0, to: 9, start: { eye: [22, 16, 38], at: [0, 1, 0], fov: 38 }, end: { eye: [13, 12, 26], at: [0, 1, 1], fov: 38 }, light: () => 1, work: () => 1, flow: true },
    { rig: rack, machine: rackFull, from: 9, to: 16, start: { eye: [-7, 7.5, 9], at: [0, 0.6, 2] }, end: { eye: [0, 9, 10], at: [0, 0.6, 1.6] }, light: (t) => 1 - 0.55 * ramp(t, 14, 15.8), work: (t) => (t < 15 ? 1 : 0), flow: true },
    { rig: rack, machine: rackFull, from: 16, to: 26, start: { eye: [16, 13, 32], at: [0, 1, 0], fov: 38 }, end: { eye: [19, 15, 38], at: [0, 1, -1], fov: 38 }, light: (t) => 0.4 + 0.5 * ramp(t, 20, 25), work: () => 0 },
  ],
};

let renderer: THREE.WebGLRenderer;
let current: Shot | null = null;
let scene: THREE.Scene;
let key: THREE.SpotLight;
let rim: THREE.DirectionalLight;
const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 200);

function stage(shot: Shot) {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050914);
  const cabinets = shot.rig === rack;
  scene.fog = new THREE.Fog(0x050914, cabinets ? 40 : 28, cabinets ? 95 : 60);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  key = new THREE.SpotLight(0xe4eeff, 0, 130, 0.62, 0.8);
  key.position.set(cabinets ? 17 : 12, cabinets ? 28 : 20, cabinets ? 22 : 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  rim = new THREE.DirectionalLight(0xf3ae45, 0);
  rim.position.set(-9, 6, -7);
  const floor = floorOf('server');
  floor.position.y = shot.rig.floor;
  scene.add(key, key.target, rim, floor);
  for (const id of partIds) scene.add(shot.rig.build[id](shot.machine[id]));
  renderer.shadowMap.needsUpdate = true;
}

const mix = (a: Vec, b: Vec, k: number): Vec => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

function frame(film: string, t: number): string {
  const shot = films[film]!.find((s) => t < s.to) ?? films[film]!.at(-1)!;
  if (shot !== current) {
    current = shot;
    stage(shot);
  }
  const k = (t - shot.from) / (shot.to - shot.from);
  const ease = k * k * (3 - 2 * k);
  camera.position.set(...mix(shot.start.eye, shot.end.eye, ease));
  camera.fov = shot.start.fov ?? 34;
  camera.updateProjectionMatrix();
  camera.lookAt(...mix(shot.start.at, shot.end.at, ease));
  const light = shot.light(t);
  key.intensity = (shot.rig === rack ? 2300 : 1050) * light;
  rim.intensity = 0.8 * light;
  scene.environmentIntensity = 0.06 + 0.34 * light;
  const work = shot.work(t);
  scene.traverse((o) => {
    if (o.userData.spin) o.rotation.z = -t * (6 + work * 16);
    if (o.userData.work) {
      const n = o.userData.work as number;
      // Açılışta işlemciler sırayla uyanır.
      o.visible = work * 9 >= n && Math.sin(t * (1000 / (70 + n * 13)) + n * 2) > -0.4;
    }
    if (o.userData.flow) {
      const { curve, offset } = o.userData.flow as { curve: THREE.Curve<THREE.Vector3>; offset: number };
      o.visible = shot.flow ?? false;
      curve.getPoint(1 - ((t / 1.6 + offset) % 1), o.position);
    }
  });
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/jpeg', 0.94);
}

export function start() {
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(1280, 720, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  document.body.append(renderer.domElement);
}
Object.assign(window, { start, frame, length: Object.fromEntries(Object.entries(films).map(([id, shots]) => [id, shots.at(-1)!.to])) });
