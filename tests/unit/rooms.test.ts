import * as THREE from 'three';
import { beforeAll, describe, expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Work } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';
import type { Room } from '../../src/rooms/types.ts';
import { stubDocument, trackDisposals } from './scene.ts';

const content = validate(readContentDir('content')).content!;
const builders: Record<string, () => Promise<(works: Work[]) => Room>> = {
  'record-shop': async () => (await import('../../src/rooms/record-shop.ts')).buildRecordShop,
  bookshop: async () => (await import('../../src/rooms/bookshop.ts')).buildBookshop,
  'screening-room': async () => (await import('../../src/rooms/screening-room.ts')).buildScreeningRoom,
};
const WALL = 3;

/** Where the corners of every featured cover land on screen (−1…1) when facing the wall. */
function coverCorners(room: Room, aspect: number, fov: number): THREE.Vector3[] {
  const v = room.views[WALL]!, cam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 60);
  cam.position.set(...v.eye); cam.rotation.y = v.yaw; cam.updateMatrixWorld(true); room.scene.updateMatrixWorld(true);
  return room.hotspots.filter((h) => h.userData.talk.startsWith('work:')).flatMap((h) => {
    const box = new THREE.Box3().setFromObject(h, true);
    return [box.min.y, box.max.y].flatMap((y) => [box.min.z, box.max.z].map((z) => new THREE.Vector3(box.max.x, y, z).project(cam)));
  });
}

/** How much of each point set is hidden from the eye of view `v` by things that aren't part of `h` (0…1). */
function hidden(room: Room, v: number, h: THREE.Object3D, points: THREE.Vector3[]): number {
  const eye = new THREE.Vector3(...room.views[v]!.eye), ray = new THREE.Raycaster(), own = new Set<THREE.Object3D>();
  h.traverse((o) => own.add(o));
  const others: THREE.Object3D[] = [];
  room.scene.traverse((o) => { if (o instanceof THREE.Mesh && !own.has(o)) others.push(o); });
  return points.filter((p) => {
    const d = p.clone().sub(eye); ray.set(eye, d.clone().normalize()); ray.far = d.length() - 0.03;
    return ray.intersectObjects(others, false).length > 0;
  }).length / points.length;
}

describe.each(Object.keys(builders))('%s', (id) => {
  const works = content.works.filter((w) => w.room === id && w.featured);
  let build: (works: Work[]) => Room, room: Room;
  beforeAll(async () => { stubDocument(); build = await builders[id]!(); room = build(works); });

  test('四个朝向', () => expect(room.views.map((v) => v.name)).toEqual(['north', 'east', 'south', 'west']));

  test('每个热点都有对应的对话和名字', () => {
    for (const h of room.hotspots) {
      expect(content.talks).toHaveProperty([h.userData.talk]);
      if (!h.userData.talk.startsWith('work:') && h.userData.talk !== `${id}:keeper`) expect(content.ui).toHaveProperty([h.userData.talk]);
    }
  });

  test('写了对话的东西都摆出来了', () => {
    const placed = room.hotspots.map((h) => h.userData.talk);
    expect(Object.keys(content.talks).filter((k) => k.startsWith(`${id}:`) && k !== `${id}:lit` && !placed.includes(k))).toEqual([]);
  });

  test('每个朝向至少两个热点', () => {
    for (let v = 0; v < 4; v++) expect(room.hotspots.filter((h) => h.userData.view === v).length).toBeGreaterThanOrEqual(2);
  });

  test('只有重点藏品上西墙', () => {
    const r = build([...works, { ...works[0]!, id: 'extra', featured: false }]);
    expect(r.hotspots.filter((h) => h.userData.talk.startsWith('work:')).map((h) => h.userData.view)).toEqual(works.map(() => WALL));
  });

  test('西墙的藏品在手机和电脑上都完整入镜', () => {
    for (const [aspect, fov] of [[0.95, 68], [1.1, 58], [1.6, 58]] as const) for (const p of coverCorners(room, aspect, fov)) {
      expect(Math.abs(p.x)).toBeLessThan(0.98); expect(Math.abs(p.y)).toBeLessThan(0.98);
    }
  });

  test('没有东西挡在西墙的藏品前面', () => {
    room.scene.updateMatrixWorld(true);
    for (const h of room.hotspots.filter((x) => x.userData.talk.startsWith('work:'))) {
      const b = new THREE.Box3().setFromObject(h, true), at = [0.05, 0.27, 0.5, 0.73, 0.95];
      const grid = at.flatMap((y) => at.map((z) => new THREE.Vector3(b.max.x + 0.01, b.min.y + (b.max.y - b.min.y) * y, b.min.z + (b.max.z - b.min.z) * z)));
      expect(hidden(room, WALL, h, grid), h.userData.talk).toBe(0);
    }
  });

  test('店主没有被别的东西挡住', () => {
    room.scene.updateMatrixWorld(true);
    const h = room.hotspots.find((x) => x.userData.talk === `${id}:keeper`)!, parts: THREE.Vector3[] = [];
    h.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3())); });
    expect(hidden(room, h.userData.view, h, parts)).toBeLessThan(0.15);
  });

  test('红灯在西，绿灯在东', () => {
    const at = (thing: string) => room.hotspots.find((h) => h.userData.talk === `${id}:${thing}`)!.position.x;
    expect(at('redlamp')).toBeLessThan(-3); expect(at('greenlamp')).toBeGreaterThan(3);
  });

  test('开了减弱动态效果，时间过去画面不动', () => {
    const pose = () => { const out: number[] = []; room.scene.updateMatrixWorld(true); room.scene.traverse((o) => out.push(...o.matrixWorld.elements)); return out; };
    room.update(1.3, { calm: true, talking: false }); const a = pose();
    room.update(9.1, { calm: true, talking: false });
    expect(pose()).toEqual(a);
  });

  test('吊灯的影子隔一帧才重画一次', () => {
    const lamps: THREE.PointLight[] = [];
    room.scene.traverse((o) => { if (o instanceof THREE.PointLight && o.castShadow) lamps.push(o); });
    expect(lamps).toHaveLength(1);
    const { shadow } = lamps[0]!, drawn: boolean[] = [];
    shadow.needsUpdate = false;
    for (let i = 0; i < 4; i++) {
      room.update(i / 60, { calm: false, talking: false });
      drawn.push(shadow.autoUpdate || shadow.needsUpdate);
      shadow.needsUpdate = false;                                                     // as the renderer does after drawing it
    }
    expect(drawn.filter(Boolean)).toHaveLength(2);
    expect(drawn[0]).not.toBe(drawn[1]);
  });

  test('dispose 释放全部几何体和材质', () => {
    const left = trackDisposals(room.scene);
    room.dispose();
    expect(left()).toEqual([]);
  });
});
