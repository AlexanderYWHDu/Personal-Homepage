// Shapes that take more than a box: what people have sat on, panelling, turned legs, things bent out of tube or cut from a side view.
import * as THREE from 'three';
import type { Kit, P3 } from './kit.ts';
import { grained } from './surface.ts';

/** Small details roll their own dice, so that adding one never moves anything else in the room. */
export const own = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

export interface Cushion { round?: number; /** How far the middle stands up, and how far one person has pressed it down again. */ puff?: number; sag?: number; /** Where it is buttoned down, −1…1 each way. */ buttons?: readonly (readonly [number, number])[] }
/** Something stuffed, `w` by `d` and `h` thick, its good side up. */
export function cushion(w: number, h: number, d: number, { round = Math.min(w, h, d) * 0.42, puff = 0.02, sag = 0, buttons = [] }: Cushion = {}): THREE.BufferGeometry {
  const fine = buttons.length ? 0.045 : 0.07, box = new THREE.BoxGeometry(w, h, d, Math.max(6, Math.round(w / fine)), 2, Math.max(6, Math.round(d / fine))), p = box.attributes.position!, half = new THREE.Vector3(w / 2, h / 2, d / 2), core = half.clone().subScalar(round), v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); c.set(...(['x', 'y', 'z'] as const).map((k) => THREE.MathUtils.clamp(v[k], -core[k], core[k])) as P3); v.sub(c); if (v.lengthSq()) v.setLength(round); v.add(c);
    if (v.y > 0) { const a = v.x / half.x, b = v.z / half.z; v.y += puff * (1 - a * a) * (1 - b * b) - sag * Math.exp(-(a * a + (b + 0.1) ** 2) / 0.3); for (const [x, z] of buttons) v.y -= 0.028 * Math.exp(-(((a - x) * half.x) ** 2 + ((b - z) * half.z) ** 2) / 0.0016); }
    p.setXYZ(i, v.x, v.y, v.z);
  }
  // The six sides share their edges, or there would be a crease all round
  box.computeVertexNormals(); const n = box.attributes.normal!, sums = new Map<string, THREE.Vector3>(), key = (i: number) => `${Math.round(p.getX(i) * 1e4)} ${Math.round(p.getY(i) * 1e4)} ${Math.round(p.getZ(i) * 1e4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), s = sums.get(k) ?? new THREE.Vector3(); sums.set(k, s.add(v.fromBufferAttribute(n, i))); }
  for (let i = 0; i < p.count; i++) { v.copy(sums.get(key(i))!).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  const out = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) out.setAttribute(k, box.attributes[k]!); out.setIndex(box.index); return out;
}

/** Cloth hung in a tube: `at` says where the point is that is `a` of the way round and `v` of the way down. It is sewn up at the back. */
export function draped(around: number, along: number, at: (a: number, v: number) => P3): THREE.BufferGeometry {
  const from = new THREE.CylinderGeometry(1, 1, 1, around, along, true), p = from.attributes.position!, uv = from.attributes.uv!, g = new THREE.BufferGeometry();
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at((uv.getX(i) * 2 + 1) * Math.PI, 1 - uv.getY(i)));
  from.computeVertexNormals(); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, from.attributes[k]!); g.setIndex(from.index); return g;
}

/** What a thing looks like from the side, `wide` across: x is forwards, y is up. Faces +z. */
export function cut(side: readonly (readonly [number, number])[], wide: number, bevel = 0.006): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(side.map(([a, b]) => new THREE.Vector2(a, b))), { depth: wide - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -wide / 2 + bevel); g.rotateY(-Math.PI / 2); return grained(g);
}

/** A front of `n` sunk panels in a frame, `w` by `h`, standing on y = 0 of `p` and facing +z. */
export function panelled({ box }: Kit, p: THREE.Object3D, { w, h, n, frame, field, bar = 0.085, z = 0 }: { w: number; h: number; n: number; frame: THREE.Material; field: THREE.Material; bar?: number; z?: number }): void {
  const step = (w - bar) / n; box(p, w, bar, 0.04, frame, 0, h - bar / 2, z + 0.02); box(p, w, bar * 1.3, 0.04, frame, 0, bar * 0.65, z + 0.02);
  for (let i = 0; i <= n; i++) box(p, bar, h - bar * 2.3, 0.038, frame, (i - n / 2) * step, h / 2 + bar * 0.15, z + 0.019);
  for (let i = 0; i < n; i++) { const x = (i + 0.5 - n / 2) * step, a = step - bar - 0.05, b = h - bar * 2.3 - 0.05; box(p, step - bar, h - bar * 2.3, 0.008, frame, x, h / 2 + bar * 0.15, z + 0.004); box(p, a, b, 0.02, field, x, h / 2 + bar * 0.15, z + 0.01); }
}

/** A bent tube through these points. */
export const bent = (points: readonly P3[], r: number, steps = 40): THREE.BufferGeometry => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((a) => new THREE.Vector3(...a))), steps, r, 6);
