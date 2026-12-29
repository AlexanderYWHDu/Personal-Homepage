import { expect, test } from 'vitest';
import { landing, walk, WAY_MS, type Way } from '../../src/stage/ways.ts';

const from = { eye: [0, 1.6, 2] as [number, number, number], yaw: 0 };
const kinds: [Way, [number, number, number], number][] = [
  [{ kind: 'door' }, [0.5, 0, 3], Math.PI], [{ kind: 'hatch' }, [0.4, 0, -1.1], 0], [{ kind: 'ladder', rise: 2.7 }, [-1.2, 0, 2.9], Math.PI], [{ kind: 'stairs', rise: 1.4 }, [0, 0, -4], 0], [{ kind: 'stairs', rise: -1.4 }, [0.3, 0, 4], Math.PI],
];
test.each(kinds)('$kind：从站的地方开始，中间不跳，最后全黑', (way, at, yaw) => {
  const go = walk(way, at, yaw, from), a = go(0); expect(a.eye).toEqual(from.eye); expect(a.yaw).toBe(0); expect(a.pitch).toBeCloseTo(0); expect(a.dim).toBe(0); expect(a.open).toBe(0);
  expect(go(1).dim).toBeGreaterThan(0.98); expect(WAY_MS[way.kind]).toBeLessThanOrEqual(3500);
  const frames = Math.round(WAY_MS[way.kind] / 16); let last = a;
  for (let i = 1; i <= frames; i++) {
    const s = go(i / frames); for (const v of [...s.eye, s.yaw, s.pitch, s.dim, s.open]) expect(Number.isFinite(v)).toBe(true);
    s.eye.forEach((v, j) => expect(Math.abs(v - last.eye[j]!), `${way.kind} ${i}`).toBeLessThan(0.09)); expect(Math.abs(s.yaw - last.yaw)).toBeLessThan(0.12); expect(Math.abs(s.pitch - last.pitch)).toBeLessThan(0.08); last = s;
  }
});
test('暗门先打开，人再下去；梯子往上，楼梯看往哪边', () => {
  const hatch = walk({ kind: 'hatch' }, [0.4, 0, -1.1], 0, from);
  for (let k = 0; k <= 1; k += 0.01) { const s = hatch(k); if (s.eye[1] < 1.2) { expect(s.open).toBe(1); expect(Math.hypot(s.eye[0] - 0.4, s.eye[2] + 1.1)).toBeLessThan(0.35); } }
  expect(hatch(1).eye[1]).toBeLessThan(0); expect(walk({ kind: 'ladder', rise: 2.7 }, [-1.2, 0, 2.9], Math.PI, from)(1).eye[1]).toBeGreaterThan(2.4);
  const up = walk({ kind: 'stairs', rise: 1.4 }, [0, 0, -4], 0, from)(1).eye, down = walk({ kind: 'stairs', rise: -1.4 }, [0.3, 0, 4], Math.PI, from)(1).eye;
  expect(up[1]).toBeCloseTo(3, 1); expect(up[2]).toBeLessThan(-5); expect(down[1]).toBeCloseTo(0.2, 1); expect(down[2]).toBeGreaterThan(5);
});
test('从上面下来，落地时还在高处；从下面上来，头先冒出来', () => { expect(landing({ kind: 'hatch' })).toBeGreaterThan(0.5); expect(landing({ kind: 'ladder' })).toBeLessThan(-0.5); expect(landing({ kind: 'stairs', rise: 1.4 })).toBeLessThan(0); expect(landing({ kind: 'stairs', rise: -1.4 })).toBeGreaterThan(0); expect(landing({ kind: 'door' })).toBe(0); });
