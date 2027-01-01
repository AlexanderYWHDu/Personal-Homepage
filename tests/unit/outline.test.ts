import * as THREE from 'three';
import { beforeAll, expect, test } from 'vitest';
import { edged } from '../../src/stage/outline.ts';
import { ALL, SCENES, STATES } from './scenes.ts';
import { stubDocument } from './scene.ts';

beforeAll(stubDocument);
test.each(ALL)('%s：绿线不绕着烟、光晕和地上的光走；每样能点的都还有边', (id) => {
  const room = SCENES[id]!(STATES[1]![1]);
  for (const h of room.hotspots) { let n = 0; h.traverse((o) => { if (edged(o)) n++; if (['smoke', 'halo', 'pages'].includes(o.userData.part as string)) expect(edged(o), o.userData.part as string).toBe(false); }); expect(n, h.userData.talk as string).toBeGreaterThan(0); }
  room.dispose();
});
test('只为了点得到才有的板子有边，灯没有', () => {
  expect(edged(new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({ visible: false })))).toBe(true); expect(edged(new THREE.PointLight())).toBe(false);
});
