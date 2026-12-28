import * as THREE from 'three';
import { expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { stubDocument } from './scene.ts';

const ids = validate(readContentDir('content')).content!.keys.map((k) => k.id);
stubDocument();
const { KEY_SHAPES } = await import('../../src/rooms/key.ts'), { buildModelScene } = await import('../../src/rooms/model.ts');

test('每把钥匙都有形状，没有多余的', () => expect(Object.keys(KEY_SHAPES).sort()).toEqual([...ids].sort()));
test('钥匙的形状各不相同', () => {
  const shape = (id: string) => { const out: string[] = []; buildModelScene(id).model.traverse((o) => { if (o instanceof THREE.Mesh) out.push(o.geometry.type); }); return out.sort().join(); };
  expect(new Set(ids.map(shape)).size).toBe(ids.length);
});
test.each(ids)('%s 高大于宽，转到哪边都是', (id) => {
  const k = buildModelScene(id);
  for (let a = 0; a < 6.3; a += 0.7) {
    k.update(0, true, a); k.scene.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(k.model, true).getSize(new THREE.Vector3());
    expect(size.y).toBeGreaterThan(size.x);
  }
});
