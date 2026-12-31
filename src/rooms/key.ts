// The keys: the same brass shaft, with a bow and a bit that belong to one room.
import * as THREE from 'three';
import type { Kit } from './kit.ts';
import { restSign } from './sign.ts';

/** Handled for years: tarnished where fingers miss, bare along the edges. */
const OLD = { worn: 0.9, under: '#ffe8b4', stain: '#33301c', relief: 2.5 };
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
  const paper = mat('#e9dfc3', { roughness: 0.75 }), edge = mat('#bfae86'), cover = mat('#274a6b', { roughness: 0.5, worn: 0.6, under: '#8fa3ad' });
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

/** An eight-toothed gear with a small hole; the teeth are square and even, like a rack for it to run along. */
const gear: Shape = (kit, model, { brass, bright }) => {
  const { mat, add, box, cyl } = kit, { ring } = rounds(kit, model), BOW = 0.86, TEETH = 8, steel = mat('#8b98a0', { roughness: 0.35, metalness: 0.45, ...OLD, under: '#d5dde0', stain: '#2b2624' });
  const face = new THREE.Shape(), hole = new THREE.Path();
  for (let i = 0; i < TEETH; i++) for (const [turn, r] of [[-0.3, 0.44], [-0.2, 0.58], [0.2, 0.58], [0.3, 0.44]] as const) {
    const a = (i + turn) / TEETH * Math.PI * 2, x = Math.sin(a) * r, y = Math.cos(a) * r;
    if (i === 0 && turn === -0.3) face.moveTo(x, y); else face.lineTo(x, y);
  }
  hole.absarc(0, 0, 0.13, 0, Math.PI * 2, true); face.holes.push(hole);
  add(model, new THREE.ExtrudeGeometry(face, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2, curveSegments: 24 }), steel, 0, BOW, -0.05);
  for (const side of [-1, 1]) { ring(0.15, 0.03, bright, 0, BOW, side * 0.075); ring(0.35, 0.014, brass, 0, BOW, side * 0.074); }
  cyl(model, 0.09, 0.09, 0.14, brass, 0, 0.34, 0);
  box(model, 0.12, 0.62, 0.08, brass, 0.11, -1.09, 0);
  for (let i = 0; i < 4; i++) box(model, 0.17, 0.082, 0.08, bright, 0.25, -0.85 - i * 0.16, 0);
};

/** A direction pad, its left arm worn brightest; the teeth are two round buttons. */
const pad: Shape = (kit, model, { brass, bright }) => {
  const { mat, add, box, cyl } = kit, { ring, disc } = rounds(kit, model), BOW = 0.86, ARM = 0.4, WIDE = 0.34;
  const dark = mat('#2b2937', { roughness: 0.45, worn: 0.6, under: '#77738a' }), worn = mat('#ffe9b8', { roughness: 0.12, metalness: 0.5 }), dent = mat('#8d6a33', { roughness: 0.5 });
  box(model, ARM * 2 + 0.36, WIDE + 0.1, 0.1, dark, 0, BOW, 0); box(model, WIDE + 0.1, ARM * 2 + 0.36, 0.1, dark, 0, BOW, 0);
  box(model, WIDE, ARM * 2 + 0.26, 0.17, brass, 0, BOW, 0); box(model, ARM + 0.13, WIDE, 0.17, brass, (ARM + 0.13) / 2, BOW, 0); box(model, ARM + 0.13, WIDE, 0.176, worn, -(ARM + 0.13) / 2, BOW, 0);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, g = add(model, new THREE.ConeGeometry(0.075, 0.1, 3), dent, Math.sin(a) * 0.38, BOW + Math.cos(a) * 0.38, s * 0.082); g.rotation.z = -a; g.scale.z = 0.12; }
    ring(0.1, 0.012, bright, 0, BOW, s * 0.088);
  }
  disc(0.085, 0.185, dent, BOW);
  box(model, 0.2, 0.1, 0.07, brass, 0.14, -0.94, 0); box(model, 0.2, 0.1, 0.07, brass, 0.14, -1.24, 0);
  for (const [y, color] of [[-0.94, '#c23a32'], [-1.24, '#3a6fb0']] as const) {
    cyl(model, 0.13, 0.13, 0.12, bright, 0.31, y, 0, 36).rotation.x = Math.PI / 2; cyl(model, 0.09, 0.09, 0.17, mat(color, { roughness: 0.3 }), 0.31, y, 0, 32).rotation.x = Math.PI / 2;
  }
};

/** A round-cornered little television with two aerials and nothing on; the teeth are “play” and “pause”. */
const telly: Shape = (kit, model, { brass, bright }) => {
  const { mat, add, box, cyl, rod, ball } = kit, BOW = 0.74, W = 0.56, T = 0.42, R = 0.13;
  const shell = mat('#d9803a', { roughness: 0.45, worn: 0.6, under: '#f0c493' }), glass = mat('#2a3236', { roughness: 0.12, metalness: 0.2 }), dark = mat('#2a211d', { roughness: 0.6 });
  const round = (w: number, h: number, r: number) => { const s = new THREE.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0, false); s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2, false); s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5, false); return s; };
  add(model, new THREE.ExtrudeGeometry(round(W, T, R), { depth: 0.2, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 12 }), shell, 0, BOW, -0.1);
  for (const s of [-1, 1]) {
    const frame = add(model, new THREE.ExtrudeGeometry(round(0.38, 0.3, 0.1), { depth: 0.02, bevelEnabled: false, curveSegments: 12 }), bright, -s * 0.1, BOW, s > 0 ? 0.115 : -0.135);
    frame.castShadow = false; add(model, new THREE.ExtrudeGeometry(round(0.33, 0.25, 0.08), { depth: 0.02, bevelEnabled: false, curveSegments: 12 }), glass, -s * 0.1, BOW, s > 0 ? 0.13 : -0.15).castShadow = false;
    for (const y of [0.16, -0.02]) cyl(model, 0.052, 0.052, 0.05, brass, s * 0.415, BOW + y, s * 0.13, 24).rotation.x = Math.PI / 2;
    for (const y of [-0.17, -0.23]) box(model, 0.12, 0.025, 0.02, dark, s * 0.415, BOW + y, s * 0.13);
    rod(model, [s * 0.05, BOW + T, 0], [s * 0.24, BOW + T + 0.27, 0], 0.024, bright, 0.014); ball(model, 0.036, brass, s * 0.24, BOW + T + 0.27, 0);
  }
  ball(model, 0.07, brass, 0, BOW + T + 0.02, 0);
  const play = new THREE.Shape([[0, 0.17], [0.3, 0], [0, -0.17]].map(([x, y]) => new THREE.Vector2(x, y)));
  add(model, new THREE.ExtrudeGeometry(play, { depth: 0.09, bevelEnabled: false }), bright, 0.06, -0.9, -0.045);
  box(model, 0.12, 0.06, 0.07, brass, 0.1, -1.16, 0); box(model, 0.12, 0.06, 0.07, brass, 0.1, -1.36, 0);
  for (const x of [0.17, 0.3]) box(model, 0.075, 0.3, 0.09, bright, x, -1.26, 0); box(model, 0.2, 0.05, 0.06, brass, 0.2, -1.26, 0);
};

/** A circle drawn in one stroke, thinning as it goes, and stopped just short of where it began; the teeth are three dots. */
const circle: Shape = ({ add, ball, rod, box }, model, { brass, bright }) => {
  const BOW = 0.88, R = 0.5, STEPS = 64, FROM = 1.12, TURN = Math.PI * 2 - 0.62, at = (k: number): [number, number, number] => [Math.cos(FROM + k * TURN) * R, BOW + Math.sin(FROM + k * TURN) * R, 0], thick = (k: number) => 0.1 - 0.062 * k ** 1.4;
  for (let i = 0; i < STEPS; i++) rod(model, at(i / STEPS), at((i + 1.3) / STEPS), thick(i / STEPS), brass, thick((i + 1) / STEPS));
  ball(model, thick(0) * 1.02, brass, ...at(0)); ball(model, 0.05, bright, ...at(1 + 0.3 / STEPS));
  for (const s of [-1, 1]) add(model, new THREE.TorusGeometry(R + 0.01, 0.012, 8, 60, TURN * 0.72), bright, 0, BOW, s * 0.082).rotation.z = FROM + 0.12;
  for (const y of [-0.88, -1.09, -1.3]) { box(model, 0.2, 0.045, 0.05, brass, 0.13, y, 0); ball(model, 0.082, bright, 0.27, y, 0); }
};

/** A crotchet rest, dark with a bright edge; the teeth are a few piano keys. */
const rest: Shape = ({ mat, add, box, cyl }, model, { brass, bright }) => {
  const BOW = 0.88, dark = mat('#3b3350', { roughness: 0.3, metalness: 0.2 }), ivory = mat('#efe7d6', { roughness: 0.4 }), ebony = mat('#1d1a22', { roughness: 0.3 });
  const sign = (size: number, depth: number, m: THREE.Material) => { const o = add(model, new THREE.ExtrudeGeometry(restSign(), { depth, bevelEnabled: true, bevelThickness: 0.02, bevelSize: size, bevelSegments: 3, curveSegments: 20 }), m, 0, BOW, -depth / 2); o.scale.set(0.94, 0.94, 1); };
  sign(0.055, 0.1, bright); sign(0.018, 0.17, dark); cyl(model, 0.05, 0.09, 0.16, brass, 0.03, 0.33, 0);
  box(model, 0.09, 0.62, 0.09, brass, 0.09, -1.1, 0);
  for (let i = 0; i < 4; i++) box(model, 0.36, 0.142, 0.1, ivory, 0.3, -0.87 - i * 0.152, 0); for (const i of [0, 1, 2]) if (i !== 1) box(model, 0.21, 0.08, 0.16, ebony, 0.23, -0.946 - i * 0.152, 0);
};

/** A ship's wheel, worn bright on one side; the teeth are a little pennant. */
const helm: Shape = ({ mat, add, box, cyl, rod, ball }, model, { brass, bright }) => {
  const BOW = 0.92, R = 0.4, wood = mat('#6d3f28', { roughness: 0.4, worn: 0.6, under: '#b07a50' }), on = (a: number, r: number): [number, number, number] => [Math.cos(a) * r, BOW + Math.sin(a) * r, 0];
  add(model, new THREE.TorusGeometry(R, 0.065, 14, 64), wood, 0, BOW, 0); add(model, new THREE.TorusGeometry(R, 0.071, 14, 30, Math.PI * 0.7), bright, 0, BOW, 0).rotation.z = -Math.PI * 0.35;
  for (const s of [-1, 1]) add(model, new THREE.TorusGeometry(R, 0.016, 8, 60), brass, 0, BOW, s * 0.062);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; rod(model, on(a, 0.1), on(a, R + 0.17), 0.026, brass, 0.03); ball(model, 0.045, i % 2 ? brass : bright, ...on(a, R + 0.18)); }
  cyl(model, 0.12, 0.12, 0.14, brass, 0, BOW, 0, 32).rotation.x = Math.PI / 2; cyl(model, 0.055, 0.055, 0.19, bright, 0, BOW, 0, 24).rotation.x = Math.PI / 2;
  const flag = new THREE.Shape([[0, 0.2], [0.42, 0.12], [0.29, 0], [0.42, -0.12], [0, -0.2]].map(([x, y]) => new THREE.Vector2(x, y)));
  add(model, new THREE.ExtrudeGeometry(flag, { depth: 0.09, bevelEnabled: false }), bright, 0.05, -0.98, -0.045); box(model, 0.2, 0.07, 0.08, brass, 0.13, -1.31, 0);
};

const whole = (shape: Shape) => (kit: Kit, model: THREE.Group) => {
  const { mat, add, cyl } = kit;
  const brass = mat('#c4954a', { roughness: 0.34, metalness: 0.5, ...OLD }), bright = mat('#ecc77c', { roughness: 0.22, metalness: 0.5, ...OLD, worn: 0.65 });
  shape(kit, model, { brass, bright });
  cyl(model, 0.13, 0.1, 0.16, brass, 0, 0.2, 0);                  // collar
  for (const y of [0.1, 0.02]) add(model, new THREE.TorusGeometry(0.1, 0.035, 12, 56), bright, 0, y, 0).rotation.x = Math.PI / 2;
  cyl(model, 0.075, 0.075, 1.5, brass, 0, -0.68, 0);
  add(model, new THREE.SphereGeometry(0.078, 18, 12), bright, 0, -1.43, 0);
};

/** By the id of the key. */
export const KEY_SHAPES: Record<string, (kit: Kit, model: THREE.Group) => void> = { 'record-shop-key': whole(record), 'bookshop-key': whole(book), 'screening-room-key': whole(reel), 'workshop-key': whole(gear),
  'arcade-key': whole(pad), 'anime-room-key': whole(telly), 'contemplation-key': whole(circle), 'composition-room-key': whole(rest),
  'fore-key': whole(helm) };
