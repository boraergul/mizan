import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { partIds, type Machine, type PartId } from '../core/content';
import { desk } from './machine/desk';
import { AMBER, paint, seeded, shared, type Rig } from './machine/kit';
import { rack, server, station } from './machine/server';

/** `cases` ile aynı sırada: masaüstü, iş istasyonu, sunucu, kabin. */
const rigs: readonly Rig[] = [desk, station, server, rack];

export type Scene = {
  setMachine: (machine: Machine) => void;
  select: (part: PartId) => void;
  setLoad: (load: 'pass' | 'download' | null) => void;
  dispose: () => void;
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

/** Masanın tahtası ya da sunucu odasının karo zemini. */
export function floorOf(room: Rig['room']): THREE.Mesh {
  const map = paint(1024, (c) => {
    const rnd = seeded(9);
    if (room === 'server') {
      c.fillStyle = '#1a202c';
      c.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 2600; i++) {
        c.fillStyle = rnd() < 0.5 ? 'rgb(255 255 255 / 0.03)' : 'rgb(0 0 0 / 0.16)';
        c.fillRect(rnd() * 1024, rnd() * 1024, 2 + rnd() * 5, 2 + rnd() * 5);
      }
      c.strokeStyle = 'rgb(4 6 10 / 0.9)';
      c.lineWidth = 7;
      for (const at of [0, 512, 1024]) {
        c.strokeRect(at, -10, 0.1, 1044);
        c.strokeRect(-10, at, 1044, 0.1);
      }
      return;
    }
    c.fillStyle = '#3a2a20';
    c.fillRect(0, 0, 1024, 1024);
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
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.setScalar(room === 'server' ? 10 : 2);
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(room === 'server' ? 90 : 40, 64),
    new THREE.MeshStandardMaterial({ map, roughness: room === 'server' ? 0.82 : 0.72, metalness: 0 }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

/** Oyuncunun bilgisayarı: masadaki kart ya da sunucu odasındaki raf. Tarayıcı WebGL açamazsa hata fırlatır; arayüz listeyle devam eder. */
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

  let floor: THREE.Mesh | null = null;
  let rig: Rig | null = null;
  /** Kasa değişince oda, ışık ve kamera da değişir. */
  const enter = (next: Rig) => {
    rig = next;
    if (floor) {
      scene.remove(floor);
      release(floor);
    }
    floor = floorOf(next.room);
    floor.position.y = next.floor;
    scene.add(floor);
    const cool = next.room === 'server';
    const far = next.reach[1];
    key.color.set(cool ? 0xe4eeff : 0xffd9a0);
    key.intensity = far > 50 ? 2100 : far > 40 ? 1000 : far > 32 ? 720 : 420;
    key.distance = far * 2;
    key.position.set(8, 13, 3).multiplyScalar(far > 50 ? 2.1 : far > 40 ? 1.55 : far > 32 ? 1.3 : 1);
    if (far > 50) key.position.z = 20;
    rim.color.set(cool ? 0xf3ae45 : 0x7fa6ff);
    rim.intensity = cool ? 0.8 : 1.6;
    scene.fog = new THREE.Fog(0x0b1122, far * 0.85, far * 1.6);
    camera.position.set(...next.camera);
    controls.minDistance = next.reach[0];
    controls.maxDistance = next.reach[1];
    controls.target.set(...next.focus[selected]);
  };

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 160);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = !still;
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
      // Kablolar ve arkadaki dolaplar kadrajın dışına uzanır; işaretin içine alınmaz.
      if (o instanceof THREE.Mesh && !o.userData.loose) bounds.expandByObject(o);
    });
    if (bounds.isEmpty()) {
      frameBox.visible = false;
      return;
    }
    frameBox.visible = true;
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
  const animate = (now: number) => {
    frame = requestAnimationFrame(animate);
    const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
    last = now;
    if (rig) goal.set(...rig.focus[selected]);
    controls.target.lerp(goal, still ? 1 : 1 - Math.exp(-4 * dt));
    for (const part of Object.values(parts)) {
      part.drop = still || part.drop < 0.004 ? 0 : part.drop * Math.exp(-7 * dt);
      part.group.position.y = (part.group.userData.baseY as number) + part.drop;
      if (still) continue;
      part.group.traverse((o) => {
        if (o.userData.spin) o.rotation.z -= dt * (load === 'pass' ? 26 : 7);
        if (o.userData.work) o.visible = load === 'pass' && Math.sin(now / (70 + (o.userData.work as number) * 13) + (o.userData.work as number) * 2) > -0.4;
        if (o.userData.flow) {
          o.visible = load === 'download';
          const { curve, offset } = o.userData.flow as { curve: THREE.Curve<THREE.Vector3>; offset: number };
          if (o.visible) curve.getPoint(1 - ((now / 900 + offset) % 1), o.position);
        }
        if (o.userData.blink) o.visible = load === 'download' ? Math.floor(now / 60) % 2 === 0 : now % 1400 < 1250;
      });
    }
    controls.update();
    renderer.render(scene, camera);
  };
  frame = requestAnimationFrame(animate);

  return {
    setMachine(machine) {
      const next = rigs[machine.kasa - 1]!;
      const moved = rig !== next;
      if (moved) enter(next);
      for (const id of partIds) {
        const level = machine[id];
        const old = parts[id];
        if (!moved && old?.level === level) continue;
        if (old) {
          scene.remove(old.group);
          release(old.group);
        }
        const group = next.build[id](level);
        group.userData.part = id;
        group.userData.baseY = group.position.y;
        parts[id] = { level, group, drop: old && id !== 'anakart' && id !== 'kasa' ? 5 : 0 };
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
