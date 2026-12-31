import * as THREE from 'three';
import { expect, test } from 'vitest';
import { cushion, cut, own } from '../../src/rooms/shapes.ts';

const top = (g: THREE.BufferGeometry, x: number, z: number) => { let best = 9, y = 0; const p = g.attributes.position!; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { const d = Math.hypot(p.getX(i) - x, p.getZ(i) - z); if (d < best) { best = d; y = p.getY(i); } } return y; };
test('坐垫中间陷下去，边上鼓着，也没有一圈折痕', () => {
  const g = cushion(0.66, 0.17, 0.66, { puff: 0.03, sag: 0.06 }); expect(top(g, 0, 0)).toBeLessThan(top(g, 0.22, 0.22) - 0.015); g.computeBoundingBox(); expect(g.boundingBox!.max.x).toBeLessThanOrEqual(0.3301);
  const p = g.attributes.position!, n = g.attributes.normal!, seen = new Map<string, THREE.Vector3>(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((x) => x.toFixed(4)).join(), v = new THREE.Vector3().fromBufferAttribute(n, i), was = seen.get(k); if (was) expect(was.dot(v)).toBeGreaterThan(0.99); expect(v.length()).toBeCloseTo(1, 3); seen.set(k, v); }
});
test('扣子把它拉下去一点', () => { const o = cushion(0.7, 0.16, 0.8, { puff: 0.03 }), b = cushion(0.7, 0.16, 0.8, { puff: 0.03, buttons: [[0, 0]] }); expect(top(b, 0, 0)).toBeLessThan(top(o, 0, 0) - 0.02); expect(top(b, 0.2, 0.25)).toBeCloseTo(top(o, 0.2, 0.25), 2); });
test('按侧面切出来的东西朝着 +z', () => { const g = cut([[0, 0], [0.3, 0], [0.3, 0.1], [0, 0.2]], 0.5); g.computeBoundingBox(); const b = g.boundingBox!; expect(b.max.z).toBeCloseTo(0.3, 1); expect(b.max.x - b.min.x).toBeCloseTo(0.5, 2); expect(g.attributes.grain!.count).toBe(g.attributes.position!.count); });
test('自己的随机数：同一个种子总是一样', () => { const a = own(5), b = own(5); for (let i = 0; i < 5; i++) { const x = a(); expect(x).toBe(b()); expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(1); } });
