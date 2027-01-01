// The rooms at the two ends of the corridor.
import * as THREE from 'three';
import { beforeAll, describe, expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { UNTOUCHED, type Outside, type Room } from '../../src/rooms/types.ts';
import { hidden, onScreen, stubDocument, trackDisposals } from './scene.ts';

const c = validate(readContentDir('content')).content!;
const builders: Record<string, () => Promise<(now: Outside) => Room>> = {
  aft: async () => (await import('../../src/rooms/engine-room.ts')).buildEngineRoom,
  fore: async () => (await import('../../src/rooms/captains-room.ts')).buildCaptainsRoom,
};
const spot = (r: Room, talk: string) => r.hotspots.find((h) => h.userData.talk === talk)!;
const middles = (h: THREE.Object3D) => { const out: THREE.Vector3[] = []; h.traverse((o) => { if (o instanceof THREE.Mesh && o.visible) out.push(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3())); }); return out; };
const pose = (r: Room) => { const out: number[] = []; r.scene.updateMatrixWorld(true); r.scene.traverse((o) => { out.push(...o.matrixWorld.elements); if (o instanceof THREE.PointLight) out.push(o.intensity); }); return out; };

describe.each(Object.keys(builders))('%s', (id) => {
  let build: (now: Outside) => Room, r: Room;
  beforeAll(async () => { stubDocument(); build = await builders[id]!(); r = build(UNTOUCHED); r.scene.updateMatrixWorld(true); });

  test('四个朝向都有名字，每个朝向至少两样东西', () => {
    expect(r.views.map((v) => v.name)).toEqual(['north', 'east', 'south', 'west']);
    r.views.forEach((v, i) => { expect(c.ui).toHaveProperty([`${id}.${v.name}`]); expect(r.hotspots.filter((h) => h.userData.view === i).length, v.name).toBeGreaterThanOrEqual(2); });
  });
  test('点得到的都有话说、有名字；写了的都摆出来了', () => {
    const placed = r.hotspots.map((h) => h.userData.talk as string);
    for (const t of placed) { expect(c.talks).toHaveProperty([t]); if (!t.endsWith(':keeper')) expect(c.ui).toHaveProperty([t]); }
    expect(Object.keys(c.talks).filter((k) => k.startsWith(`${id}:`) && k !== `${id}:arrive` && !placed.includes(k))).toEqual([]);
  });
  test('每样东西都看得见：没被挡住，在手机和电脑上都入镜', () => {
    for (const h of r.hotspots) {
      const at = new THREE.Box3().setFromObject(h, true).getCenter(new THREE.Vector3()), view = h.userData.view as number;
      expect(hidden(r, view, h, middles(h)), h.userData.talk).toBeLessThan(0.35);
      for (const aspect of [0.95, 1.1, 1.6]) { const p = onScreen(r, view, at, aspect); expect(Math.max(Math.abs(p.x), Math.abs(p.y)), `${h.userData.talk} ${aspect}`).toBeLessThan(0.95); }
    }
  });
  test('红灯在西，绿灯在东，出去的门通走廊', () => {
    expect(spot(r, `${id}:redlamp`).position.x).toBeLessThan(0); expect(spot(r, `${id}:greenlamp`).position.x).toBeGreaterThan(0);
    expect(JSON.stringify(c.talks[`${id}:door`])).toContain('"enter":"corridor"');
  });
  test('平时有东西自己在动；减弱动态效果时都不动', () => {
    r.update(1.3, { calm: false, talking: false }); const a = pose(r); r.update(2.9, { calm: false, talking: false }); expect(pose(r)).not.toEqual(a);
    r.update(1.3, { calm: true, talking: false }); const b = pose(r); r.update(9.1, { calm: true, talking: false }); expect(pose(r)).toEqual(b);
  });
  test('dispose 全部释放', () => { const x = build(UNTOUCHED), left = trackDisposals(x.scene); x.dispose(); expect(left()).toEqual([]); });
});

test('压舱整个入镜；拿走钥匙以后，最后一瓶的塞子没有了', async () => {
  stubDocument();
  const { buildEngineRoom } = await import('../../src/rooms/engine-room.ts'), r = buildEngineRoom(UNTOUCHED); r.scene.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(spot(r, 'aft:keeper'), true);
  for (const aspect of [0.95, 1.1, 1.6]) for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) { const p = onScreen(r, 2, new THREE.Vector3(x, y, (b.min.z + b.max.z) / 2), aspect); expect(Math.abs(p.x)).toBeLessThan(0.98); expect(Math.abs(p.y)).toBeLessThan(0.98); }
  const corked = (x: Room) => { let on = false; spot(x, 'aft:last').traverse((o) => { if (o.userData.part === 'cork') on = o.visible; }); return on; }, open = { ...UNTOUCHED, ready: ['aft', 'fore'] };
  expect(corked(r)).toBe(true); r.sync!(open); expect(corked(r)).toBe(false); expect(corked(buildEngineRoom(open))).toBe(false);
});

/** What share of the upper half of the picture is sea or sky, looking straight ahead. */
const open = (r: Room, view: number) => {
  const v = r.views[view]!, cam = new THREE.PerspectiveCamera(58, 1.1, 0.05, 420), ray = new THREE.Raycaster(); cam.rotation.order = 'YXZ'; cam.position.set(...v.eye); cam.rotation.set(-0.045, v.yaw, 0); cam.updateMatrixWorld(true); r.scene.updateMatrixWorld(true);
  const shots = [-0.6, -0.45, -0.3, -0.15, 0.03, 0.17, 0.33, 0.48, 0.6].flatMap((x) => [0.08, 0.16, 0.24, 0.32].map((y) => new THREE.Vector2(x, y)));
  return shots.filter((p) => { ray.setFromCamera(p, cam); return ray.intersectObjects(r.scene.children, true).find((h) => { const m = (h.object as THREE.Mesh).material as THREE.Material; return m.visible && m.userData.part !== 'pane'; })?.object.userData.part === 'sea'; }).length / shots.length;
};
const sea = (r: Room) => { let m: THREE.Mesh | undefined; r.scene.traverse((o) => { if (o.userData.part === 'water') m = o as THREE.Mesh; }); return (m!.material as THREE.ShaderMaterial); };
test('船长室北、东、西看得到海和天空，南面看不到', async () => {
  stubDocument(); const { buildCaptainsRoom } = await import('../../src/rooms/captains-room.ts'), r = buildCaptainsRoom(UNTOUCHED);
  for (const v of [0, 1, 3]) expect(open(r, v), r.views[v]!.name).toBeGreaterThan(0.6); expect(open(r, 2)).toBe(0);
});
test('同一片海往船尾流：在岸边看是退走，在船长室往前看是迎面来', async () => {
  stubDocument(); const { buildCaptainsRoom } = await import('../../src/rooms/captains-room.ts'), { buildShore } = await import('../../src/rooms/shore.ts');
  const cabin = buildCaptainsRoom(UNTOUCHED), shore = buildShore(UNTOUCHED), looks = (r: Room, name: string) => { const v = r.views.find((o) => o.name === name)!; return -Math.cos(v.yaw); };
  const flow = (r: Room) => sea(r).uniforms.astern!.value as number; expect(flow(shore)).toBe(-1); expect(flow(cabin)).toBe(1);
  expect(looks(shore, 'sea') * flow(shore)).toBeGreaterThan(0); expect(looks(cabin, 'north') * flow(cabin)).toBeLessThan(0); expect(looks(cabin, 'south') * flow(cabin)).toBeGreaterThan(0);
  expect(sea(cabin).fragmentShader).toBe(sea(shore).fragmentShader); expect(sea(cabin).vertexShader).toBe(sea(shore).vertexShader);
});
test('船长室里没有机器人', () => { expect(c.keepers.some((k) => k.place === 'fore')).toBe(false); expect(Object.keys(c.talks)).not.toContain('fore:keeper'); });
