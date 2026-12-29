import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PartId } from '../../core/content';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Sahnelerin ortak malzemeleri ve küçük parçaları. */
export const AMBER = 0xf3ae45;
export const steel = new THREE.MeshStandardMaterial({ color: 0xa4aebd, metalness: 0.95, roughness: 0.32 });
export const dark = new THREE.MeshStandardMaterial({ color: 0x14171d, metalness: 0.3, roughness: 0.55 });
export const chip = new THREE.MeshStandardMaterial({ color: 0x1c1f26, metalness: 0.1, roughness: 0.45 });
export const plastic = new THREE.MeshStandardMaterial({ color: 0x23272f, roughness: 0.75 });
export const gold = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.3 });
export const copper = new THREE.MeshStandardMaterial({ color: 0xc8764a, metalness: 1, roughness: 0.28 });
export const gunmetal = new THREE.MeshStandardMaterial({ color: 0x4a5262, metalness: 0.9, roughness: 0.38 });
export const lamp = new THREE.MeshStandardMaterial({ color: 0x2a1c05, emissive: AMBER, emissiveIntensity: 1.1 });
export const green = new THREE.MeshStandardMaterial({ color: 0x0b2413, emissive: 0x6dffa8, emissiveIntensity: 2.4 });
export const blue = new THREE.MeshStandardMaterial({ color: 0x06182c, emissive: 0x58b4ff, emissiveIntensity: 2.2 });
/** Fiber kablonun kılıfı ve içinden geçen ışık. */
export const aqua = new THREE.MeshStandardMaterial({ color: 0x19b5b0, emissive: 0x0a6d6b, emissiveIntensity: 0.7, roughness: 0.4 });
export const spark = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xaef6ff, emissiveIntensity: 5 });
export const sheet = new THREE.MeshStandardMaterial({ color: 0x8b95a4, metalness: 0.85, roughness: 0.42 });
export const black = new THREE.MeshStandardMaterial({ color: 0x0e1116, metalness: 0.6, roughness: 0.5 });
export const laminate = new THREE.MeshStandardMaterial({ color: 0x14503d, roughness: 0.55 });
export const navy = new THREE.MeshStandardMaterial({ color: 0x10192e, roughness: 0.5 });
export const shared = new Set<THREE.Material>([steel, dark, chip, plastic, gold, copper, gunmetal, lamp, green, blue, aqua, spark, sheet, black, laminate, navy]);

export type Vec = readonly [number, number, number];

export function box(size: Vec, at: Vec, material: THREE.Material, radius = 0): THREE.Mesh {
  const geometry = radius ? new RoundedBoxGeometry(...size, 3, radius) : new THREE.BoxGeometry(...size);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...at);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function rod(radius: number, height: number, at: Vec, material: THREE.Material, sides = 20): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, sides), material);
  mesh.position.set(...at);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function paint(size: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Pervane; `userData.spin` olan grup her karede döner. */
export function buildFan(radius: number, glow: boolean): THREE.Group {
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


/** Noktalardan geçen kablo. Kadrajın dışına uzandığı için seçim çerçevesine alınmaz. */
export function cable(points: readonly Vec[], radius: number, material: THREE.Material): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, radius, 8), material);
  mesh.castShadow = true;
  mesh.userData.loose = true;
  return mesh;
}
/** Dosya inerken ışık taneleri akan fiber. */
export function fiberCable(points: readonly Vec[]): THREE.Group {
  const g = new THREE.Group();
  g.add(cable(points, 0.06, aqua));
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  for (let i = 0; i < 4; i++) {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), spark);
    bead.userData = { loose: true, flow: { curve, offset: i / 4 } };
    bead.visible = false;
    g.add(bead);
  }
  return g;
}

const moving = (o: THREE.Object3D): boolean => ['spin', 'blink', 'work', 'flow'].some((k) => o.userData[k]);

/** Hareketsiz parçaları malzemesine göre tek gövdede toplar; yüzlerce vida ve kanatçık tek çizim olur. */
export function fuse(group: THREE.Group): THREE.Group {
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  const piles = new Map<string, { material: THREE.Material; loose: boolean; meshes: THREE.Mesh[] }>();
  const visit = (o: THREE.Object3D) => {
    if (moving(o)) return;
    if (o instanceof THREE.Mesh && !Array.isArray(o.material)) {
      const material = o.material as THREE.Material;
      const loose = Boolean(o.userData.loose);
      const pile = piles.get(`${material.uuid}${loose}`) ?? { material, loose, meshes: [] };
      pile.meshes.push(o);
      piles.set(`${material.uuid}${loose}`, pile);
    }
    o.children.forEach(visit);
  };
  visit(group);
  for (const { material, loose, meshes } of piles.values()) {
    if (meshes.length < 2) continue;
    const parts = meshes.map((mesh) => {
      const flat = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      return flat.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld));
    });
    const merged = new THREE.Mesh(mergeGeometries(parts), material);
    merged.castShadow = merged.receiveShadow = true;
    merged.userData.loose = loose;
    parts.forEach((p) => p.dispose());
    for (const mesh of meshes) {
      mesh.geometry.dispose();
      mesh.removeFromParent();
    }
    group.add(merged);
  }
  return group;
}

/** Bir kasanın sahnesi: parçaların nasıl kurulacağı, kameranın yeri ve odası. */
export type Rig = {
  build: Record<PartId, (level: number) => THREE.Group>;
  focus: Record<PartId, Vec>;
  camera: Vec;
  /** Kameranın yaklaşabileceği ve uzaklaşabileceği sınır. */
  reach: readonly [near: number, far: number];
  floor: number;
  room: 'desk' | 'server';
};
