import * as THREE from 'three';
import { beforeAll, describe, expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { stubDocument, trackDisposals } from './scene.ts';

const content = validate(readContentDir('content')).content!;
const ids = ['record-shop-key', 'bookshop-key', 'screening-room-key'];
let key: typeof import('../../src/rooms/key.ts');
beforeAll(async () => { stubDocument(); key = await import('../../src/rooms/key.ts'); });

test('每把钥匙都有模型', () => {
  expect(key.KEYS).toEqual(ids);
  expect(content.keys.map((k) => k.id)).toEqual(ids);
});
test('没有模型的钥匙直接报错', () => expect(() => key.buildKeyScene('nope')).toThrow(/nope/));
test('三把钥匙的形状各不相同', () => {
  const shape = (id: string) => { const out: string[] = []; key.buildKeyScene(id).model.traverse((o) => { if (o instanceof THREE.Mesh) out.push(o.geometry.type); }); return out.sort().join(); };
  expect(new Set(ids.map(shape)).size).toBe(3);
});

describe.each(ids)('%s', (id) => {
  test('钥匙完整地待在画面里，转到哪边都是', () => {
    const k = key.buildKeyScene(id);
    k.camera.aspect = 0.8; k.camera.updateProjectionMatrix(); k.camera.updateMatrixWorld(true);
    for (let a = 0; a < 6.3; a += 0.7) {
      k.update(0, true, a); k.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(k.model, true), size = box.getSize(new THREE.Vector3());
      expect(size.y).toBeGreaterThan(size.x);
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) {
        const p = new THREE.Vector3(x, y, box.max.z).project(k.camera);
        expect(Math.abs(p.x)).toBeLessThan(1); expect(Math.abs(p.y)).toBeLessThan(1);
      }
    }
  });
  test('开了减弱动态效果，钥匙不自己晃，拖动仍然能转', () => {
    const k = key.buildKeyScene(id);
    k.update(1, true, 0); const a = k.model.rotation.y; k.update(7, true, 0); expect(k.model.rotation.y).toBe(a);
    k.update(7, true, 1); expect(k.model.rotation.y).toBeCloseTo(a + 1);
  });
  test('dispose 释放全部几何体和材质', () => { const k = key.buildKeyScene(id), left = trackDisposals(k.scene); k.dispose(); expect(left()).toEqual([]); });
});
