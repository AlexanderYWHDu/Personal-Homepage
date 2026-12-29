import * as THREE from 'three';
import { beforeAll, describe, expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Work } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';
import type { Room } from '../../src/rooms/types.ts';
import { hidden, stubDocument, trackDisposals } from './scene.ts';

const content = validate(readContentDir('content')).content!;
const builders: Record<string, () => Promise<(works: Work[]) => Room>> = {
  'record-shop': async () => (await import('../../src/rooms/record-shop.ts')).buildRecordShop,
  bookshop: async () => (await import('../../src/rooms/bookshop.ts')).buildBookshop,
  'screening-room': async () => (await import('../../src/rooms/screening-room.ts')).buildScreeningRoom,
  workshop: async () => (await import('../../src/rooms/workshop.ts')).buildWorkshop,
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

  test('展柜就在西墙的藏品下面', () => {
    const place = content.places.find((p) => p.id === id)!, h = room.hotspots.find((x) => x.userData.talk === `${id}:${place.walls[0]!.browse}`)!;
    expect(h.userData.view).toBe(WALL); room.scene.updateMatrixWorld(true);
    const lowest = Math.min(...room.hotspots.filter((x) => x.userData.talk.startsWith('work:')).map((x) => new THREE.Box3().setFromObject(x, true).min.y));
    expect(new THREE.Box3().setFromObject(h, true).max.y).toBeLessThan(lowest);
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

test('钥匙拿走以后，工作室的图纸平了', async () => {
  stubDocument();
  const { buildWorkshop } = await import('../../src/rooms/workshop.ts'), works = content.works.filter((w) => w.room === 'workshop');
  /** How far the drawing stands proud of its board, on the paper you can see. */
  const bump = (r: Room) => {
    const sheet = r.hotspots.find((h) => h.userData.talk === 'workshop:sheet')!, heights: number[] = [];
    sheet.traverse((o) => { if (o instanceof THREE.Mesh && o.visible && o.geometry instanceof THREE.PlaneGeometry) { const at = o.geometry.attributes.position!; for (let i = 0; i < at.count; i++) heights.push(at.getZ(i)); } });
    return Math.max(...heights) - Math.min(...heights);
  };
  const r = buildWorkshop(works, { lit: [], bottles: [], holes: [] });
  expect(bump(r)).toBeGreaterThan(0.015);
  r.sync!({ lit: ['workshop'], bottles: [], holes: [] }); expect(bump(r)).toBe(0);
  expect(bump(buildWorkshop(works, { lit: ['workshop'], bottles: [], holes: [] }))).toBe(0);
});
