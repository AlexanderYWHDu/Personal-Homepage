// What the island stands on: sand the water has been over, big worn slabs, and grass that has leaned the same way all its life.
import * as THREE from 'three';
import { dressing, mergeInto } from './dressing.ts';
import type { Kit } from './kit.ts';
import { own } from './shapes.ts';
import { grained } from './surface.ts';
import { sand } from './water.ts';

type Homes = readonly { readonly x: number; readonly z: number; readonly w: number }[];
/** Where the slabs end and the ground begins, and the straight edge they have towards the water. */
export const FOOT = 4.3;
const EDGE = -2.6, DEEP = 1.75, ROWS = 4;

const ease = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Height of the ground: a gentle rise to the north, falling into the water on both sides. */
export function ground(x: number, z: number): number {
  const s = Math.min(1, Math.max(0, (z - FOOT) / 17)), side = Math.max(0, Math.abs(x) - 8.6 + s * 1.6);
  return s * s * (3 - 2 * s) * 1.9 + Math.min(1, s * 6) * (Math.sin(x * 0.9 + z * 0.4) * 0.09 + Math.sin(z * 0.8 - x * 0.3) * 0.07)
    - Math.min(4, side * side * 0.5) - Math.max(0, z - 23) ** 2 * 0.25;
}
/** The way to a door: where it is `k` of the way there, and how far it is from there to its edge. */
const way = ({ x, z }: { x: number; z: number }) => {
  const end = z - 1.3, line = new THREE.QuadraticBezierCurve(new THREE.Vector2(0, FOOT - 0.1), new THREE.Vector2(x * 0.12, FOOT + (end - FOOT) * 0.6), new THREE.Vector2(x, end));
  return { at: (k: number) => line.getPoint(k), half: (k: number) => 0.5 - 0.13 * k + 0.3 * (1 - k) ** 6 };
};
/** How far a place is from the nearest edge of a path (negative on it), and from the nearest house. */
function bare(homes: Homes): (x: number, z: number) => { path: number; house: number } {
  const dots = homes.flatMap((h) => { const w = way(h); return Array.from({ length: 41 }, (_, i) => { const p = w.at(i / 40); return [p.x, p.y, w.half(i / 40)] as const; }); });
  return (x, z) => ({ path: Math.min(...dots.map(([a, b, r]) => Math.hypot(x - a, z - b) - r)), house: Math.min(...homes.map((h) => Math.hypot(Math.max(0, Math.abs(x - h.x) - h.w / 2), Math.max(0, Math.abs(z - h.z) - 1.1)))) });
}

/** The tongue of sand in front of the slabs. What is lower than `userData.uniforms.uDirt.y` is wet. */
export function buildBeach(kit: Kit, group: THREE.Group): THREE.MeshStandardMaterial {
  const g = new THREE.PlaneGeometry(10.4, 8.7, 84, 72).rotateX(-Math.PI / 2).translate(-0.35, 0, -6.65), at = g.attributes.position!;
  for (let i = 0; i < at.count; i++) at.setY(i, sand(at.getX(i), at.getZ(i)));
  g.computeVertexNormals(); const m = kit.stuff('sand', '#c0a273', { foot: 0.03 }), mesh = kit.add(group, g, m, 0, 0, 0); mesh.castShadow = false; mesh.userData.part = 'beach'; return m;
}

/** A slab with its top trodden out of true and three of its edges gone soft. The fourth, towards the water, is as it was cut. */
function slab(w: number, d: number, seed: number, front: boolean): THREE.BufferGeometry {
  const H = 0.5, box = grained(new THREE.BoxGeometry(w, H, d, Math.ceil(w / 0.24), 1, Math.ceil(d / 0.24))), p = box.attributes.position!, g = new THREE.BufferGeometry();
  const bump = (x: number, z: number) => Math.sin(x * 3.1 + seed) * Math.sin(z * 2.7 + seed * 2.3), nick = (v: number) => Math.max(0, Math.sin(v * 5.3 + seed * 1.7) + Math.sin(v * 11.9 + seed * 3.1) - 0.5);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < 0) continue;
    const sea = front && z < -d / 2 + 1e-4, l = w / 2 - Math.abs(x), b = Math.min(d / 2 - z, front ? 9 : z + d / 2), rim = Math.min(l, b);
    if (!sea) { y += bump(x, z) * 0.009 * ease(0, 0.3, rim) * (front ? ease(0, 0.4, z + d / 2) : 1); if (rim < 1e-4) { y -= 0.014 + 0.012 * nick(x + z); if (l < 1e-4) x -= Math.sign(x) * 0.012 * nick(z); if (b < 1e-4) z -= Math.sign(z) * 0.012 * nick(x); } }
    p.setXYZ(i, x, y, z);
  }
  for (const k of ['position', 'uv', 'grain']) g.setAttribute(k, box.attributes[k]!); g.setIndex(box.index); g.computeVertexNormals(); return g;
}
/** Two arms and a leg of the island: four rows of slabs with something growing in between, and the wall under them. */
export function buildShelf(kit: Kit, group: THREE.Group): void {
  const { rnd, pick } = kit, dice = own(311), heap = new THREE.Group(), rubble = new THREE.Group();
  const stone = ['#6c7672', '#5a676b', '#7b7f73', '#536066'].map((c) => kit.stuff('stone', c, { under: '#8f8d7a', stain: '#26302f', worn: 0.5 }));
  for (let row = 0; row < ROWS; row++) for (let x = -9 - row * 0.7, i = 0; x < 9; i++) {
    const w = 1.6 + rnd() * 1.9, y = rnd() * 0.05, tilt = row ? (dice() - 0.5) * 0.012 : 0;
    const m = kit.add(heap, slab(w - 0.035, DEEP - 0.035, row * 17 + i * 3.7, !row), pick(stone), x + w / 2, -0.26 + (row ? y : 0.02), EDGE + DEEP * (row + 0.5)); m.rotation.z = tilt; x += w;
  }
  mergeInto(group, heap); for (const o of group.children) if (o.userData.part === 'dressing') o.userData.part = 'slab';
  const bed = kit.stuff('earth', '#4a5238', { stain: '#1f2618' }), under = new THREE.PlaneGeometry(22, DEEP * ROWS - 0.2, 44, 14).rotateX(-Math.PI / 2); kit.add(group, under, bed, 0, -0.055, EDGE + DEEP * ROWS / 2 + 0.1).castShadow = false;
  kit.box(group, 20, 3, 0.4, stone[3]!, 0, -1.76, EDGE + 0.25).userData.part = 'wall';
  for (let i = 0; i < 16; i++) {                                 // loose stones the water left behind
    const r = 0.05 + rnd() * 0.1, g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position!, s = i * 2.1;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k) / r, y = p.getY(k) / r, z = p.getZ(k) / r, b = 1 + 0.12 * Math.sin(x * 3.3 + s) * Math.cos(z * 2.9 + s) + 0.07 * Math.sin(y * 5 + s); p.setXYZ(k, x * r * b * 1.3, y * r * b * 0.6, z * r * b); }
    g.computeVertexNormals(); kit.add(rubble, g, pick(stone), (rnd() - 0.5) * 7, 0.01 + r * 0.3, EDGE + 0.3 + rnd() * 2.4, rnd() * 3);
  }
  mergeInto(group, rubble);
}

/** The rise, greener where the wind cannot get at it, dry towards the sea, worn along the paths and dark round the houses. */
export function buildHill(kit: Kit, homes: Homes): THREE.Mesh {
  const W = 144, D = 104, g = new THREE.PlaneGeometry(36, 26, W, D).rotateX(-Math.PI / 2).translate(0, 0, FOOT + 12.9), p = g.attributes.position!, tint = new Float32Array(p.count * 4).fill(1), near = bare(homes), c = new THREE.Color(), dry = new THREE.Color(1.75, 1.4, 1.0), soil = new THREE.Color(1.5, 1.05, 0.85), damp = new THREE.Color(0.6, 0.66, 0.62), lush = new THREE.Color(0.82, 1.02, 0.8);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = ground(x, z), { path, house } = near(x, z), patch = 0.5 + 0.25 * Math.sin(x * 1.3 + z * 0.7) + 0.25 * Math.sin(z * 1.9 - x * 0.8 + 2); p.setY(i, y);
    c.setRGB(1, 1, 1).lerp(lush, patch).lerp(dry, 0.75 * ease(3, 0, z - FOOT) + 0.35 * (1 - patch) * ease(15, 6, z)).lerp(soil, 0.7 * ease(0.5, -0.1, path)).lerp(damp, 0.8 * ease(0.9, 0.1, house)); c.toArray(tint, i * 4);
  }
  g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(tint, 4));
  const m = kit.stuff('grass', '#5d6b48', { vertexColors: true, stain: '#28341f' }), hill = kit.add(kit.scene, g, m, 0, 0, 0); hill.userData.part = 'hill'; return hill;
}

/** Four ways that start as one. Their edges go under the grass, so nobody can say where they end. */
export function buildPaths(kit: Kit, group: THREE.Group, homes: Homes): void {
  const heap = new THREE.Group(), earth = kit.stuff('earth', '#97815d', { stain: '#4b4232', under: '#b5a37e' }), ACROSS = 6, N = 72;
  homes.forEach((h, j) => {
    const { at, half } = way(h), corners: number[] = [], faces: number[] = [];
    for (let i = 0; i <= N; i++) {
      const k = i / N, c = at(k), a = at(Math.max(0, k - 0.01)), b = at(Math.min(1, k + 0.01)), len = a.distanceTo(b), nx = (b.y - a.y) / len, nz = -(b.x - a.x) / len;
      for (let s = 0; s <= ACROSS; s++) {
        const e = s / ACROSS * 2 - 1, r = half(k) * (1 + 0.16 * Math.sin(i * 0.55 + j * 2 + (e > 0 ? 3 : 0)) + 0.08 * Math.sin(i * 1.7 + j)) + 0.1, x = c.x + e * r * nx, z = c.y + e * r * nz;
        corners.push(x, Math.max(z < FOOT + 0.1 ? 0.012 : -9, ground(x, z) + 0.035 - 0.075 * Math.abs(e) ** 3 - 0.012 * Math.exp(-(((Math.abs(e) - 0.42) / 0.16) ** 2))), z);
      }
      if (i < N) for (let s = 0; s < ACROSS; s++) { const q = i * (ACROSS + 1) + s, t = q + ACROSS + 1; faces.push(q, q + 1, t, q + 1, t + 1, t); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3)); g.setIndex(faces); g.computeVertexNormals(); g.computeBoundingBox();
    if (g.attributes.normal!.getY(0) < 0) { g.setIndex(faces.map((_, i) => faces[i - i % 3 + [0, 2, 1][i % 3]!]!)); g.computeVertexNormals(); }
    const grain = new Float32Array(corners.length / 3 * 4); for (let i = 0; i < corners.length / 3; i++) { grain[i * 4] = corners[i * 3]!; grain[i * 4 + 1] = corners[i * 3 + 2]!; } g.setAttribute('grain', new THREE.BufferAttribute(grain, 4));
    kit.add(heap, g, earth, 0, 0, 0).castShadow = false;
  });
  mergeInto(group, heap); for (const o of group.children) if (o.userData.part === 'dressing') o.userData.part = 'path';
}

/** Everything that grows, leaning away from the sea. */
export function buildGrowth(kit: Kit, homes: Homes): void {
  const d = dressing(kit), { add, rod, ball, rnd } = kit, dice = own(947), near = bare(homes), on = (x: number, z: number, yaw = 0) => d.spot(x, ground(x, z) - 0.03, z, yaw), clear = (x: number, z: number) => { const { path, house } = near(x, z); return path > 0.12 && house > 0.7 && Math.abs(x) < 9; };
  const bark = d.paint('wood', '#5b483a', { worn: 0.5 }), needles = ['#35543f', '#43634a', '#2c4937'].map((c) => d.paint('grass', c, { relief: 1.4, scale: 1.5, stain: '#14251c' }));
  /** A skirt of boughs: its hem hangs in points. */
  const skirt = (r: number, h: number, s: number) => { const g = new THREE.ConeGeometry(r, h, 18, 2, true), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const k = 0.5 - p.getY(i) / h, a = Math.atan2(p.getX(i), p.getZ(i)), tooth = Math.round(a * 9 / Math.PI) & 1; const out = 1 + k * (tooth ? 0.12 : -0.16) + 0.1 * k * Math.sin(a * 3 + s); p.setXYZ(i, p.getX(i) * out, p.getY(i) - k * k * (tooth ? 0.16 : 0.02) * h, p.getZ(i) * out); } g.computeVertexNormals(); return g; };
  for (const [x, z, s] of [[8.3, 14.6, 1.25], [-8.0, 12.6, 1.1], [8.5, 11.7, 1.35], [-8.4, 9.3, 1.2], [0.9, 23.6, 1.2], [-1.2, 23.9, 1.05], [8.6, 9.2, 0.9]] as const) {
    const g = on(x, z); g.scale.setScalar(s); rod(g, [0, 0, 0], [0.05, 1.2, 0.12], 0.1, bark, 0.065); rod(g, [0.05, 1.18, 0.12], [0.14, 2.75, 0.4], 0.066, bark, 0.02);
    for (let i = 0; i < 6; i++) { const k = i / 5, c = add(g, skirt(0.86 - k * 0.62, 0.8 - k * 0.2, i * 2 + x), needles[(i + (x > 0 ? 1 : 0)) % 3]!, 0.03 + k * 0.1, 0.92 + i * 0.36, 0.08 + k * 0.32, i * 1.3 + x); c.rotation.order = 'YXZ'; }
    for (const a of [0.6, 2.7, 4.4]) rod(g, [0.02, 0.45 + a * 0.05, 0.05], [Math.sin(a) * 0.32, 0.5 + a * 0.06, 0.05 + Math.cos(a) * 0.32], 0.018, bark, 0.006);       // what the lower boughs have left
  }
  const bush = ['#4a663f', '#3f5a3c'].map((c) => d.paint('grass', c, { relief: 1.8, scale: 1.7, stain: '#1d3026' }));
  for (const [x, z, r] of [[7, 7.6, 0.5], [-7, 7.2, 0.42], [6.4, 15, 0.6], [-6.8, 14, 0.55], [0.4, 14.8, 0.34], [-7.4, 9.4, 0.34], [7.6, 9.6, 0.36], [3.6, 21.2, 0.5]] as const)
    for (let i = 0; i < 5; i++) {
      const g = new THREE.IcosahedronGeometry(r * (0.55 + rnd() * 0.45), 2), p = g.attributes.position!; for (let k = 0; k < p.count; k++) { const b = 1 + 0.2 * Math.sin(p.getX(k) * 13 + i) * Math.sin(p.getY(k) * 15 + i * 2) * Math.sin(p.getZ(k) * 12 + 1); p.setXYZ(k, p.getX(k) * b, p.getY(k) * b * 0.72, p.getZ(k) * b + Math.max(0, p.getY(k)) * 0.35); } g.computeVertexNormals();
      const bx = x + (rnd() - 0.5) * r * 2, bz = z + (rnd() - 0.5) * r; add(d.root, g, bush[i % 2]!, bx, ground(bx, bz) + r * 0.25, bz);
    }
  // Blades, bent the way the wind goes
  const blade = (h: number, r: number, lean: number) => { const g = new THREE.CylinderGeometry(0, r, h, 3, 3, true).translate(0, h / 2, 0), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const k = p.getY(i) / h; p.setZ(i, p.getZ(i) + k * k * lean * h); p.setY(i, p.getY(i) * (1 - k * lean * 0.25)); } g.computeVertexNormals(); return g; };
  const reeds = ['#7d8a55', '#a39c62', '#5d7450', '#6d7f4c'].map((c) => d.paint('plain', c));
  const tuft = (x: number, z: number, s: number, m: THREE.Material, many = 9) => { const g = on(x, z); for (let i = 0; i < many; i++) { const a = dice() * 6.3, r = Math.sqrt(dice()) * 0.11 * s; const b = add(g, blade((0.2 + dice() * 0.2) * s, 0.015 * s, 0.5 + dice() * 0.5), m, Math.sin(a) * r, 0, Math.cos(a) * r); b.rotation.set(0, (dice() - 0.5) * 1.1, (dice() - 0.5) * 0.5); b.castShadow = false; } };
  for (let i = 0; i < 150; i++) { const x = (dice() - 0.5) * 17, z = FOOT + 0.4 + dice() ** 1.4 * 16; if (clear(x, z)) tuft(x, z, 0.8 + dice() * 0.7, reeds[i % 4]!); }
  for (let i = 0; i < 46; i++) { const x = -9 + i * 0.4 + dice() * 0.3; if (Math.abs(x) > 0.85) tuft(x, FOOT + 0.06 + dice() * 0.16, 0.5 + dice() * 0.45, reeds[i % 2 ? 1 : 3]!, 6); }                     // hanging over the last of the stone
  for (const h of homes) { const w = way(h); for (let i = 0; i < 16; i++) { const k = 0.08 + i / 16 * 0.85, c = w.at(k), s = i % 2 ? 1 : -1, x = c.x + s * (w.half(k) + 0.16 + dice() * 0.12), z = c.y + dice() * 0.2; if (near(x, z).path > 0.02) tuft(x, z, 0.45 + dice() * 0.35, reeds[i % 4]!, 5); } }
  const bloom = ['#e6b84f', '#d9705a', '#e8dcc0', '#b98ac0'];
  for (let i = 0; i < 34; i++) { const x = (rnd() - 0.5) * 13, z = FOOT + 1 + rnd() * 9; if (!clear(x, z)) continue; const g = on(x, z), h = 0.2 + rnd() * 0.12; rod(g, [0, 0, 0], [0.02, h, 0.06], 0.008, reeds[2]!); ball(g, 0.042, d.paint('plain', bloom[i % 4]!), 0.02, h, 0.06).scale.y = 0.7; }
  for (let i = 0; i < 14; i++) { const x = (rnd() - 0.5) * 14, z = FOOT + 0.4 + rnd() * 12, r = 0.12 + rnd() * 0.2; if (!clear(x, z)) continue; const s = ball(on(x, z), r, d.paint('stone', i % 2 ? '#7d8478' : '#5d6a68', { worn: 0.6 }), 0, 0.02, 0); s.scale.set(1.3, 0.6, 1); }
  d.done();
}
