import * as THREE from 'three';
import { beforeAll, describe, expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { fill, RIG, THROWING, type Where } from '../../src/rooms/rig.ts';
import type { Room } from '../../src/rooms/types.ts';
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

type Lamp = THREE.PointLight | THREE.SpotLight | THREE.DirectionalLight;
const lamps = (scene: THREE.Object3D) => { const out: THREE.Light[] = []; scene.traverse((o) => { if (o instanceof THREE.Light) out.push(o); }); return out; };
const casting = (room: Room) => lamps(room.scene).filter((l) => l.castShadow) as Lamp[];
/** Those that throw a shadow, never move, and are not there only to make up the number. */
const still = (room: Room) => casting(room).filter((l) => l.userData.part !== 'filler' && l.userData.part !== 'moving');
const count = (all: THREE.Light[]) => ({ hemi: all.filter((l) => l instanceof THREE.HemisphereLight).length, dir: all.filter((l) => l instanceof THREE.DirectionalLight).length, point: all.filter((l) => l instanceof THREE.PointLight).length, spot: all.filter((l) => l instanceof THREE.SpotLight).length });

/** Where nothing that throws a shadow ever moves. */
const STILL = ['shore', 'corridor'];
test('清单里就是所有走得进去的地方，新加的房间也逃不掉', () => { expect([...ALL].sort()).toEqual(validate(readContentDir('content')).content!.places.filter((p) => p.open).map((p) => p.id).sort()); });
describe.each(ALL)('%s', (id) => {
  test.each(STATES)('灯数正好是定好的那套：%s', (_, now) => {
    const room = SCENES[id]!(now); expect(room.where).toBe(id === 'shore' ? 'outdoors' : 'indoors');
    expect(count(lamps(room.scene))).toEqual(RIG[room.where]); const { hemi: _h, ...thrown } = count(casting(room)); expect(thrown).toEqual(THROWING[room.where]);
    expect(lamps(room.scene).every((l) => l.visible)).toBe(true);
  });
  test('不动的影子只画一次，会动的隔一帧画一次，叫它重画才再画', () => {
    const room = SCENES[id]!(STATES[0]![1]), all = casting(room); expect(all.every((l) => !l.shadow.autoUpdate)).toBe(true); expect(still(room).every((l) => l.shadow.needsUpdate)).toBe(true);
    const run = (n: number) => { for (const l of all) l.shadow.needsUpdate = false; const drawn = all.map(() => [] as number[]); for (let i = 0; i < n; i++) { room.update(i / 60, { calm: false, talking: false }); all.forEach((l, k) => { if (l.shadow.needsUpdate) drawn[k]!.push(i); l.shadow.needsUpdate = false; }); } return drawn; };
    const busy = run(8).filter((d) => d.length); expect(busy.length, '只有挂着会晃的灯、点着蜡烛的地方才有').toBe(STILL.includes(id) ? 0 : 1); for (const d of busy) { expect(d).toHaveLength(4); expect(d.every((f, i) => !i || f - d[i - 1]! === 2)).toBe(true); }
    room.redraw(); expect(still(room).every((l) => l.shadow.needsUpdate)).toBe(true);
    for (const l of all) if (l.userData.part === 'filler') { expect(l.shadow.needsUpdate).toBe(false); expect(l.intensity).toBe(0); }
  });
});
test('多一盏就报错，少了就补上', () => {
  const add = (where: Where, n: number) => { const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight()); if (where === 'outdoors') { const sun = new THREE.DirectionalLight(); sun.castShadow = true; scene.add(sun); } for (let i = 0; i < n; i++) scene.add(new THREE.PointLight()); return () => { fill(scene, where); return lamps(scene).length; }; };
  expect(add('indoors', 0)()).toBe(10); expect(add('outdoors', 4)()).toBe(6); expect(add('indoors', 7)).toThrow(/point/); expect(add('outdoors', 5)).toThrow(/point/);
  expect(add('indoors', 6), '六盏里没有一盏投影子，补不进去了').toThrow(/point/);
});
