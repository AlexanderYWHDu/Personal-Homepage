import * as THREE from 'three';
import { beforeAll, expect, test } from 'vitest';
import { ALL, SCENES, STATES } from './scenes.ts';
import { stubDocument } from './scene.ts';

beforeAll(stubDocument);
const meshes = (scene: THREE.Object3D) => { const out: THREE.Mesh[] = []; scene.traverse((o) => { if (o instanceof THREE.Mesh) out.push(o); }); return out; };
const made = (o: THREE.Mesh) => [o.material].flat() as THREE.Material[];

test.each(ALL)('%s：每样看得见的东西都说得出是哪一类，有花纹的都知道花纹在哪', (id) => {
  const room = SCENES[id]!(STATES[1]![1]);
  for (const o of meshes(room.scene)) for (const m of made(o)) if (m.visible) {
    expect(m.userData.kind, `${o.geometry.type} ${JSON.stringify(o.userData)}`).toBeTruthy();
    if (m.userData.uniforms) expect(o.geometry.attributes.grain?.count, `${o.geometry.type} ${m.userData.kind}`).toBe(o.geometry.attributes.position!.count);
  }
  room.dispose();
});
