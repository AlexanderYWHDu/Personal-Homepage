import * as THREE from 'three';
import { beforeAll, expect, test } from 'vitest';
import type { Room } from '../../src/rooms/types.ts';
import { SUN_LIGHT, SUN_SEEN } from '../../src/rooms/sky.ts';
import { coast, height, LEVEL, sand, WATER, WAVES } from '../../src/rooms/water.ts';
import { stubDocument } from './scene.ts';
import { SCENES } from './scenes.ts';

beforeAll(stubDocument);
const none = { lit: [], bottles: [], holes: [], playing: false, ready: [] };
const water = (r: Room) => { const out: THREE.ShaderMaterial[] = []; r.scene.traverse((o) => { if (o.userData.part === 'water' || o.userData.part === 'window') out.push((o as THREE.Mesh).material as THREE.ShaderMaterial); }); return out; };
const WITH_SEA = ['shore', 'fore', 'record-shop', 'bookshop', 'workshop', 'screening-room'];

test('六组浪：长短、高低、大多朝船尾', () => {
  expect(WAVES).toHaveLength(6); for (const w of WAVES) { expect(w.long).toBeGreaterThanOrEqual(1); expect(w.long).toBeLessThanOrEqual(7.5); }
  expect(WAVES.reduce((a, w) => a + w.high, 0)).toBeLessThanOrEqual(0.25);
  const along = WAVES.reduce((a, w) => a + w.high * w.z / Math.hypot(w.x, w.z), 0); expect(along).toBeGreaterThan(0.15);
});
test('GLSL 里的数和 JS 的是同一组', () => {
  for (const w of WAVES) expect(WATER).toContain(`vec4(${[w.x, w.z, w.long, w.high].map((n) => n.toFixed(4)).join(',')})`);
  expect(WATER).toContain(LEVEL.toFixed(4));
});
/** How far along z the surface has to be slid for it to look most like itself a quarter of a second later. */
const shift = (astern: 1 | -1) => {
  let best = 0, least = Infinity;
  for (let d = -1.2; d <= 1.2; d += 0.05) { let sum = 0; for (let x = -20; x < 20; x += 3.7) for (let z = -90; z < -40; z += 0.37) sum += (height(x, z, 3.25, astern) - height(x, z - d, 3, astern)) ** 2; if (sum < least) { least = sum; best = d; } }
  return best;
};
test.each([[-1], [1]] as const)('浪往船尾走 astern=%i', (astern) => { expect(Math.sign(shift(astern))).toBe(astern); expect(Math.abs(shift(astern))).toBeGreaterThan(0.2); });

test('岸线：瓶子整个都在干沙子上，石台外面和沙滩两边是水', () => {
  const r = SCENES.shore!({ ...none, bottles: Array(6).fill(true) }); r.scene.updateMatrixWorld(true); let seen = 0;
  r.scene.traverse((o) => { if (!o.userData.bottle) return; seen++; const b = new THREE.Box3().setFromObject(o, true); for (const x of [b.min.x, b.max.x]) for (const z of [b.min.z, b.max.z]) expect(coast(x, z), `${o.position.x}`).toBeLessThan(-0.15); });
  expect(seen).toBe(6);
  for (const x of [-9, -6.5, -4.6, 4.2, 6.5, 9]) for (const z of [-2.7, -3.4, -5]) expect(coast(x, z), `${x} ${z}`).toBeGreaterThan(0);
  for (const x of [-3, 0, 2]) expect(coast(x, -2.7)).toBeLessThan(0); for (const x of [-3, 0, 2]) expect(coast(x, -9)).toBeGreaterThan(0); expect(coast(0, 40)).toBeGreaterThan(0); expect(coast(30, 10)).toBeGreaterThan(0); expect(coast(0, 10)).toBeLessThan(0);
});
test('水不漫过沙子', () => {
  let edge = 0;
  for (let x = -5; x <= 5; x += 0.21) for (let z = -9; z <= -2.6; z += 0.13) {
    const c = coast(x, z); if (c < 0) for (let t = 0; t <= 30; t += 1.3) expect(LEVEL + height(x, z, t, -1)).toBeLessThanOrEqual(sand(x, z) + 1e-9);
    if (c < 0 && coast(x, z - 0.13) > 0) { let a = z - 0.13, b = z; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (coast(x, m) > 0) a = m; else b = m; } edge++; expect(sand(x, a)).toBeCloseTo(LEVEL, 5); expect(height(x, a, 7, -1)).toBeCloseTo(0, 5); }
  }
  expect(edge).toBeGreaterThan(20);
});
test('沙滩的网格就是 sand()', () => {
  const r = SCENES.shore!(none); let beach: THREE.Mesh | undefined; r.scene.traverse((o) => { if (o.userData.part === 'beach') beach = o as THREE.Mesh; }); r.scene.updateMatrixWorld(true);
  const at = beach!.geometry.attributes.position!, p = new THREE.Vector3(); for (let i = 0; i < at.count; i += 37) { p.fromBufferAttribute(at, i).applyMatrix4(beach!.matrixWorld); expect(p.y).toBeCloseTo(sand(p.x, p.z), 4); }
});

const slope = (v: THREE.Vector3) => THREE.MathUtils.radToDeg(Math.atan2(v.y, Math.hypot(v.x, v.z)));
test('太阳低低的，光从同一个方向来，高一点', () => {
  expect(slope(SUN_SEEN)).toBeGreaterThan(6); expect(slope(SUN_SEEN)).toBeLessThan(8); expect(slope(SUN_LIGHT)).toBeGreaterThan(12); expect(slope(SUN_LIGHT)).toBeLessThan(16);
  for (const s of [SUN_SEEN, SUN_LIGHT]) expect(Math.atan2(s.x, -s.z)).toBeCloseTo(Math.atan2(5, 13), 5);
});
test('屋里的太阳在船尾偏西，岸边的也是', () => {
  for (const id of WITH_SEA) for (const m of water(SCENES[id]!(none))) { const k = -(m.uniforms.astern!.value as number), x = SUN_SEEN.x * k, z = SUN_SEEN.z * k; if (id === 'shore') { expect(z).toBeLessThan(0); expect(x).toBeGreaterThan(0); } else { expect(z).toBeGreaterThan(0); expect(x).toBeLessThan(0); } }
});
test.each(WITH_SEA)('%s：spare 少一组浪，减少动态时不动', (id) => {
  const r = SCENES[id]!(none), m = water(r); expect(m).toHaveLength(1); const sets = () => m[0]!.uniforms.sets!.value as number, t = () => m[0]!.uniforms.t!.value as number;
  r.update(2, { calm: false, talking: false }); const all = sets(); expect(all).toBe(WAVES.length); expect(t()).toBe(2);
  r.update(3, { calm: false, talking: false, spare: true }); expect(sets()).toBe(all - 1); r.update(4, { calm: true, talking: false }); expect(t()).toBe(0);
});
