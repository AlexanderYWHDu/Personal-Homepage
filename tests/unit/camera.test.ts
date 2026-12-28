import { expect, test } from 'vitest';
import type { View } from '../../src/rooms/types.ts';
import { createRig } from '../../src/stage/camera.ts';

const four: View[] = ['north', 'east', 'south', 'west'].map((name, i) => ({ name, yaw: -i * Math.PI / 2, eye: [i, 1.6, -i] }));
const norm = (a: number) => { const r = a % (2 * Math.PI); return r < -1e-9 ? r + 2 * Math.PI : Math.abs(r); };

test('快速连转五次，停在正确朝向', () => {
  const r = createRig(four, 1000); for (let i = 0; i < 5; i++) r.turn(1, i * 50);
  expect(r.view).toBe(1); expect(norm(r.at(5000).yaw)).toBeCloseTo(norm(four[1]!.yaw)); expect(r.at(5000).eye).toEqual(four[1]!.eye);
});
test('转向走近路', () => { const r = createRig(four, 1000); r.turn(-1, 0); expect(r.view).toBe(3); expect(Math.abs(r.at(1000).yaw - four[0]!.yaw)).toBeCloseTo(Math.PI / 2); });
test('转到一半再转，不跳帧', () => {
  const r = createRig(four, 1000); r.turn(1, 0); const mid = r.at(500); r.turn(1, 500); const now = r.at(500);
  expect(now.yaw).toBeCloseTo(mid.yaw); now.eye.forEach((v, i) => expect(v).toBeCloseTo(mid.eye[i]!));
});
test('时长为 0 时立即到位', () => { const r = createRig(four, 0); r.turn(1, 0); expect(norm(r.at(0).yaw)).toBeCloseTo(norm(four[1]!.yaw)); });
test('单朝向场景不能转', () => { const r = createRig([four[0]!], 1000); r.turn(1, 0); expect(r.view).toBe(0); expect(r.at(2000).yaw).toBeCloseTo(0); });
