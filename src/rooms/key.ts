// The keys, each alone against dark cloth: the same brass shaft, with a bow and a bit that belong to one room.
import * as THREE from 'three';
import { makeKit, type Kit } from './kit.ts';

export interface KeyScene {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; model: THREE.Group;
  /** `turned` is how far the visitor has dragged it round, in radians. */
  update(t: number, calm: boolean, turned: number): void;
  dispose(): void;
}
interface Metals { brass: THREE.Material; bright: THREE.Material }
/** Draws a bow standing on the collar (y ≈ 0.28 and up) and a bit on the +x side of the shaft (y ≈ −0.8 to −1.4). */
type Shape = (kit: Kit, model: THREE.Group, metals: Metals) => void;

/** A ring facing the visitor, and a coin with its faces front and back. */
const rounds = ({ add, cyl }: Kit, model: THREE.Group) => ({
  ring: (r: number, thick: number, m: THREE.Material, x: number, y: number, z = 0) => add(model, new THREE.TorusGeometry(r, thick, 12, 56), m, x, y, z),
  disc: (r: number, thick: number, m: THREE.Material, y: number) => { const o = cyl(model, r, r, thick, m, 0, y, 0, 56); o.rotation.x = Math.PI / 2; return o; },
});

/** A tiny record, rim worn bright; the teeth stand like a level meter. */
const record: Shape = (kit, model, { brass, bright }) => {
  const { mat, box } = kit, { ring, disc } = rounds(kit, model), BOW = 0.86;
  const vinyl = mat('#17191c', { roughness: 0.28 }), groove = mat('#34383c', { roughness: 0.4 }), label = mat('#b5402f'), dot = mat('#e8d8ac');
  disc(0.56, 0.1, vinyl, BOW); ring(0.57, 0.062, bright, 0, BOW);
  for (const side of [-1, 1]) for (const r of [0.3, 0.38, 0.46]) ring(r, 0.009, groove, 0, BOW, side * 0.05);
  disc(0.21, 0.13, label, BOW); disc(0.05, 0.15, dot, BOW);
  ring(0.12, 0.007, dot, 0, BOW, 0.066); ring(0.12, 0.007, dot, 0, BOW, -0.066);
  box(model, 0.16, 0.56, 0.07, brass, 0.14, -1.1, 0);
  [0.3, 0.16, 0.36, 0.22].forEach((w, i) => box(model, w, 0.1, 0.075, i % 2 ? brass : bright, 0.2 + w / 2, -0.88 - i * 0.147, 0));
};

/** A small open book with nothing on its pages; the teeth step down like index tabs. */
const book: Shape = ({ mat, add, box, cyl }, model, { brass, bright }) => {
  const paper = mat('#e9dfc3', { roughness: 0.75 }), edge = mat('#bfae86'), cover = mat('#274a6b', { roughness: 0.5 });
  const LOW = 0.4, TALL = 0.86, WIDE = 0.56;
  for (const side of [-1, 1]) {
    // One half in cross-section, seen from above: pages swell near the spine and thin out towards the edge.
    const half = (lift: number, thick: number) => {
      const s = new THREE.Shape();
      s.moveTo(0, lift); s.bezierCurveTo(side * WIDE * 0.25, lift + thick * 2.1, side * WIDE * 0.7, lift + thick * 1.5, side * WIDE, lift + thick * 0.7);
      s.lineTo(side * WIDE, lift); s.lineTo(0, lift);
      return s;
    };
    const pages = add(model, new THREE.ExtrudeGeometry(half(0, 0.075), { depth: TALL - 0.08, bevelEnabled: false, curveSegments: 16 }), paper, 0, LOW + TALL - 0.04, 0);
    pages.rotation.x = Math.PI / 2;                               // stand it up, bulge towards the visitor
    box(model, WIDE + 0.07, TALL + 0.08, 0.05, cover, side * (WIDE + 0.07) / 2, LOW + TALL / 2, -0.03);
    for (const y of [LOW + 0.03, LOW + TALL - 0.03]) box(model, 0.1, 0.1, 0.066, bright, side * (WIDE + 0.03), y, -0.03);
    for (let i = 0; i < 3; i++) box(model, 0.012, TALL - 0.09, 0.012, edge, side * (WIDE - 0.03 - i * 0.022), LOW + TALL / 2, 0.055 + i * 0.008);
  }
  cyl(model, 0.055, 0.055, TALL + 0.06, brass, 0, LOW + TALL / 2, -0.045, 20);
  for (const y of [LOW - 0.03, LOW + TALL + 0.03]) add(model, new THREE.SphereGeometry(0.066, 16, 12), bright, 0, y, -0.045);
  [0.46, 0.36, 0.26, 0.16].forEach((w, i) => box(model, w, 0.125, 0.075, i % 2 ? brass : bright, 0.05 + w / 2, -0.86 - i * 0.14, 0));
};

/** A film reel with five holes and a little dark film on it; the teeth are evenly spaced, like a sprocket's. */
const reel: Shape = (kit, model, { brass, bright }) => {
  const { mat, add, box, cyl } = kit, { ring, disc } = rounds(kit, model), BOW = 0.88, R = 0.57;
  const film = mat('#2a1a1c', { roughness: 0.3 }), red = mat('#8e2f38', { roughness: 0.45 });
  disc(R - 0.07, 0.09, film, BOW);
  const face = new THREE.Shape(); face.absarc(0, 0, R, 0, Math.PI * 2, false);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 + i * Math.PI * 0.4, hole = new THREE.Path();
    hole.absarc(Math.cos(a) * 0.335, Math.sin(a) * 0.335, 0.13, 0, Math.PI * 2, true); face.holes.push(hole);
    for (const side of [-1, 1]) ring(0.135, 0.014, bright, Math.cos(a) * 0.335, BOW + Math.sin(a) * 0.335, side * 0.085);
  }
  for (const side of [-1, 1]) {
    add(model, new THREE.ExtrudeGeometry(face, { depth: 0.03, bevelEnabled: false, curveSegments: 28 }), brass, 0, BOW, side > 0 ? 0.055 : -0.085);
    ring(R, 0.026, bright, 0, BOW, side * 0.07);
  }
  disc(0.12, 0.2, red, BOW); disc(0.045, 0.23, bright, BOW);
  cyl(model, 0.11, 0.11, 0.62, brass, 0, -1.1, 0, 28);
  for (let i = 0; i < 5; i++) box(model, 0.26, 0.066, 0.12, bright, 0.2, -0.86 - i * 0.122, 0);
};

const SHAPES: Record<string, Shape> = { 'record-shop-key': record, 'bookshop-key': book, 'screening-room-key': reel };
export const KEYS: readonly string[] = Object.keys(SHAPES);

export function buildKeyScene(id: string): KeyScene {
  const shape = SHAPES[id];
  if (!shape) throw new Error(`no model for the key ${id}`);
  const scene = new THREE.Scene(), kit = makeKit(scene, 41);
  const { mat, add, cyl, texture, strokes } = kit;
  const cloth = mat('#ffffff', { map: texture(512, 512, strokes('#1d3a40', ['#27494e', '#152c32', '#33565a', '#1a333a'], 240, 200)) });
  add(scene, new THREE.PlaneGeometry(9, 9), cloth, 0, 0, -1.5);

  const model = new THREE.Group(); scene.add(model);
  const brass = mat('#c4954a', { roughness: 0.34, metalness: 0.5 }), bright = mat('#ecc77c', { roughness: 0.22, metalness: 0.5 });
  shape(kit, model, { brass, bright });
  cyl(model, 0.13, 0.1, 0.16, brass, 0, 0.2, 0);                  // collar
  for (const y of [0.1, 0.02]) add(model, new THREE.TorusGeometry(0.1, 0.035, 12, 56), bright, 0, y, 0).rotation.x = Math.PI / 2;
  cyl(model, 0.075, 0.075, 1.5, brass, 0, -0.68, 0);
  add(model, new THREE.SphereGeometry(0.078, 18, 12), bright, 0, -1.43, 0);
  model.position.y = 0.02;

  scene.add(new THREE.HemisphereLight('#9fc0c8', '#3a2a22', 1.5));
  const lamp = new THREE.DirectionalLight('#ffce8f', 3.4);
  lamp.position.set(-2.4, 3, 4); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.002;
  Object.assign(lamp.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 1, far: 9 });
  const rim = new THREE.DirectionalLight('#6fb7c0', 1.4); rim.position.set(3, -1, 1.5);
  scene.add(lamp, rim);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20); camera.position.z = 6.6;
  const update = (t: number, calm: boolean, turned: number) => {
    model.rotation.set(0, 0.35 + turned + (calm ? 0 : Math.sin(t * 0.8) * 0.55), -0.3);
  };
  update(0, true, 0);
  return { scene, camera, model, update, dispose: kit.dispose };
}
