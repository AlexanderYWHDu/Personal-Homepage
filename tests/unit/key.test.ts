import * as THREE from 'three';
import { beforeAll, expect, test } from 'vitest';
import { stubDocument, trackDisposals } from './scene.ts';

let key: typeof import('../../src/rooms/key.ts');
beforeAll(async () => { stubDocument(); key = await import('../../src/rooms/key.ts'); });

test('钥匙完整地待在画面里', () => {
  const k = key.buildKeyScene(), box = new THREE.Box3().setFromObject(k.model), size = box.getSize(new THREE.Vector3());
  expect(size.y).toBeGreaterThan(size.x);
  k.camera.aspect = 0.8; k.camera.updateProjectionMatrix(); k.scene.updateMatrixWorld(true); k.camera.updateMatrixWorld(true);
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) {
    const p = new THREE.Vector3(x, y, box.max.z).project(k.camera);
    expect(Math.abs(p.x)).toBeLessThan(1); expect(Math.abs(p.y)).toBeLessThan(1);
  }
});
test('开了减弱动态效果，钥匙不自己晃，拖动仍然能转', () => {
  const k = key.buildKeyScene();
  k.update(1, true, 0); const a = k.model.rotation.y; k.update(7, true, 0); expect(k.model.rotation.y).toBe(a);
  k.update(7, true, 1); expect(k.model.rotation.y).toBeCloseTo(a + 1);
});
test('dispose 释放全部几何体和材质', () => { const k = key.buildKeyScene(), left = trackDisposals(k.scene); k.dispose(); expect(left()).toEqual([]); });
