import * as THREE from 'three';
import { beforeAll, describe, expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { stubDocument, trackDisposals } from './scene.ts';

const content = validate(readContentDir('content')).content!;
stubDocument();
const { buildModelScene, MODELS } = await import('../../src/rooms/model.ts');

test('钥匙和物品都有模型', () => expect([...content.keys, ...content.items].map((o) => o.id).filter((id) => !MODELS.includes(id))).toEqual([]));
test('没有模型直接报错', () => expect(() => buildModelScene('nope')).toThrow(/nope/));

describe.each([...MODELS])('%s', (id) => {
  test('完整地待在画面里，转到哪边都是', () => {
    const m = buildModelScene(id);
    m.camera.aspect = 0.8; m.camera.updateProjectionMatrix(); m.camera.updateMatrixWorld(true);
    for (let a = 0; a < 6.3; a += 0.7) {
      m.update(0, true, a); m.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(m.model, true);
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
        const p = new THREE.Vector3(x, y, z).project(m.camera);
        expect(Math.abs(p.x)).toBeLessThan(1); expect(Math.abs(p.y)).toBeLessThan(1);
      }
    }
  });
  test('开了减弱动态效果，不自己晃，拖动仍然能转', () => {
    const m = buildModelScene(id);
    m.update(1, true, 0); const a = m.model.rotation.y; m.update(7, true, 0); expect(m.model.rotation.y).toBe(a);
    m.update(7, true, 1); expect(m.model.rotation.y).toBeCloseTo(a + 1);
  });
  test('dispose 释放全部几何体和材质', () => { const m = buildModelScene(id), left = trackDisposals(m.scene); m.dispose(); expect(left()).toEqual([]); });
});

describe('小车', () => {
  let car: import('../../src/rooms/car.ts').Car, scene: THREE.Scene;
  const parts = (name: string) => { const out: THREE.Object3D[] = []; scene.traverse((o) => { if (o.userData.part === name) out.push(o); }); return out; };
  beforeAll(async () => {
    const { buildCar } = await import('../../src/rooms/car.ts'), { makeKit } = await import('../../src/rooms/kit.ts');
    scene = new THREE.Scene(); car = buildCar(makeKit(scene, 3), scene); scene.updateMatrixWorld(true);
  });
  test('四只轮子、一只雷达，轮子着地', () => {
    expect(parts('wheel')).toHaveLength(4); expect(parts('lidar')).toHaveLength(1);
    for (const w of parts('wheel')) expect(Math.abs(new THREE.Box3().setFromObject(w, true).min.y)).toBeLessThan(0.01);
    const box = new THREE.Box3().setFromObject(scene, true), size = box.getSize(new THREE.Vector3());
    expect(Math.abs(box.min.y)).toBeLessThan(0.01); expect(size.x).toBeGreaterThan(0.95); expect(size.x).toBeLessThan(1.05);
  });
  test('雷达每 3 秒转一圈；减弱动态效果时不转', () => {
    const at = (t: number, calm: boolean) => { car.update(t, calm); return parts('lidar')[0]!.rotation.y; };
    expect(at(1, true)).toBe(at(9, true));
    expect(at(4, false) - at(1, false)).toBeCloseTo(Math.PI * 2);
  });
});

test('娃娃坐在地上，高一个单位，两只眼睛、两条辫子、两朵花', async () => {
  const { buildKotori } = await import('../../src/rooms/kotori.ts'), { makeKit } = await import('../../src/rooms/kit.ts');
  const scene = new THREE.Scene(), count = (part: string) => { let n = 0; scene.traverse((o) => { if (o.userData.part === part) n++; }); return n; };
  buildKotori(makeKit(scene, 3), scene); scene.updateMatrixWorld(true);
  expect([count('eye'), count('braid'), count('flower')]).toEqual([2, 2, 2]);
  const box = new THREE.Box3().setFromObject(scene, true); expect(Math.abs(box.min.y)).toBeLessThan(0.02); expect(box.max.y).toBeGreaterThan(0.95); expect(box.max.y).toBeLessThan(1.05);
});
