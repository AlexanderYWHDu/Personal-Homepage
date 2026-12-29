import * as THREE from 'three';
import { expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import type { Outside, Room } from '../../src/rooms/types.ts';
import { enter } from '../../src/dialogue/engine.ts';
import { fresh, takeKey } from '../../src/state/progress.ts';
import { onScreen, stubDocument, trackDisposals } from './scene.ts';

const c = validate(readContentDir('content')).content!;
stubDocument();
const { buildCorridor } = await import('../../src/rooms/corridor.ts'), { buildHatch, buildLadder } = await import('../../src/rooms/shell.ts'), { makeKit } = await import('../../src/rooms/kit.ts');
const now = (n: number, lit: string[] = []): Outside => ({ lit, bottles: [], holes: Array.from({ length: 8 }, (_, i) => i < n), playing: false, ready: [] });
const spot = (r: Room, talk: string) => r.hotspots.find((h) => h.userData.talk === talk)!;
const at = (r: Room, view: number) => r.hotspots.filter((h) => h.userData.view === view).map((h) => h.userData.talk);
const parts = (o: THREE.Object3D, name: string) => { const out: THREE.Object3D[] = []; o.traverse((x) => { if (x.userData.part === name) out.push(x); }); return out; };

test('前后各一扇锁着的门，左右各两扇房门，方位和地图一致', () => {
  const r = buildCorridor(now(0)), z = (id: string) => spot(r, `place:${id}`).position.z;
  expect(at(r, 0)).toContain('corridor:fore'); expect(at(r, 2)).toContain('corridor:aft');
  expect(at(r, 3)).toEqual(expect.arrayContaining(['place:arcade', 'place:anime-room'])); expect(z('arcade')).toBeLessThan(z('anime-room'));
  expect(at(r, 1)).toEqual(expect.arrayContaining(['place:contemplation', 'place:composition-room'])); expect(z('contemplation')).toBeLessThan(z('composition-room'));
  expect(spot(r, 'corridor:redlamp').position.x).toBeLessThan(0); expect(spot(r, 'corridor:greenlamp').position.x).toBeGreaterThan(0);
});
test('锁孔跟着钥匙填上', () => {
  const r = buildCorridor(now(3)), shown = () => parts(r.scene, 'key').filter((o) => o.visible).length;
  expect(parts(r.scene, 'keyhole')).toHaveLength(8); expect(shown()).toBe(3); r.sync!(now(8)); expect(shown()).toBe(8);
});
test('房间点亮，门上的灯跟着亮', () => {
  const r = buildCorridor(now(0)), glowing = () => r.hotspots.filter((h) => parts(h, 'lamp').some((l) => ((l as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity > 0.5)).map((h) => h.userData.talk);
  expect(glowing()).toEqual([]); r.sync!(now(1, ['arcade'])); expect(glowing()).toEqual(['place:arcade']);
});
test('四扇房门在手机和电脑上都完整入镜', () => {
  const r = buildCorridor(now(0)); r.scene.updateMatrixWorld(true);
  for (const h of r.hotspots.filter((o) => o.userData.talk.startsWith('place:'))) {
    const b = new THREE.Box3().setFromObject(h, true);
    for (const aspect of [0.95, 1.1, 1.6]) for (const x of [b.min.x, b.max.x]) for (const z of [b.min.z, b.max.z]) expect(Math.abs(onScreen(r, h.userData.view, new THREE.Vector3(x, 1, z), aspect).x), `${h.userData.talk} ${aspect}`).toBeLessThan(0.98);
  }
});
test('点得到的都有话说、有名字；写了的都摆出来了', () => {
  const r = buildCorridor(now(0)), placed = r.hotspots.map((h) => h.userData.talk as string);
  for (const t of placed) if (t.startsWith('place:')) expect(c.places.some((p) => `place:${p.id}` === t)).toBe(true); else { expect(c.talks).toHaveProperty([t]); expect(c.ui).toHaveProperty([t]); }
  expect(Object.keys(c.talks).filter((k) => k.startsWith('corridor:') && k !== 'corridor:arrive' && !placed.includes(k))).toEqual([]);
  for (const v of ['north', 'east', 'south', 'west']) expect(c.ui).toHaveProperty([`corridor.${v}`]);
});
test('减弱动态时画面不动；dispose 全部释放', () => {
  const r = buildCorridor(now(8)), pose = () => { const out: number[] = []; r.scene.updateMatrixWorld(true); r.scene.traverse((o) => out.push(...o.matrixWorld.elements)); return out; };
  r.update(1.3, { calm: true, talking: false }); const a = pose(); r.update(9.1, { calm: true, talking: false }); expect(pose()).toEqual(a);
  const left = trackDisposals(r.scene); r.dispose(); expect(left()).toEqual([]);
});
test('暗格和梯子：各自一整块，全部释放', () => {
  const scene = new THREE.Scene(), kit = makeKit(scene, 3), board = new THREE.MeshStandardMaterial(), g = new THREE.Group(), l = new THREE.Group(); scene.add(g, l);
  buildHatch(kit, g, { x: 3, z: 3, floor: board }, '#b06cff'); buildLadder(kit, l, 2.7); scene.updateMatrixWorld(true);
  expect(parts(g, 'hatch')).toHaveLength(1);
  const h = new THREE.Box3().setFromObject(g, true), size = h.getSize(new THREE.Vector3()); expect(size.x).toBeGreaterThan(0.9); expect(size.x).toBeLessThan(1.1); expect(size.y).toBeLessThan(0.1);
  expect(new THREE.Box3().setFromObject(l, true).max.y).toBeGreaterThan(2.65);
  const left = trackDisposals(scene); kit.dispose(); expect(left()).toEqual([]);
});
test('集齐以后，南面的门开了，能走进去；少一把就不行', () => {
  const said = (keys: string[]) => { const p = keys.reduce(takeKey, fresh()), s = enter(c, p, 'corridor:aft'); return JSON.stringify(c.talks['corridor:aft']![s.node]); };
  const all = c.places.filter((p) => p.open && p.key).map((p) => p.key!);
  expect(said(all.slice(1))).not.toContain('"enter":"aft"'); expect(said(all)).toContain('"enter":"aft"');
});
test('哪扇门能开，就只有哪扇门动', () => {
  const r = buildCorridor(now(8)), pose = (talk: string) => { const out: number[] = []; spot(r, talk).updateMatrixWorld(true); spot(r, talk).traverse((o) => { if (o.userData.part !== 'key') out.push(...o.matrixWorld.elements); }); return out; };
  const shut = { fore: pose('corridor:fore'), aft: pose('corridor:aft') };
  r.sync!({ ...now(8), ready: ['aft'] }); expect(pose('corridor:aft')).not.toEqual(shut.aft); expect(pose('corridor:fore')).toEqual(shut.fore);
  r.sync!({ ...now(8), ready: ['fore'] }); expect(pose('corridor:aft')).toEqual(shut.aft); expect(pose('corridor:fore')).not.toEqual(shut.fore);
});
test('船长室在楼上：从走廊往上走，从那边往下走，差的高度一样；去过以后门就开着', async () => {
  const { buildCaptainsRoom } = await import('../../src/rooms/captains-room.ts'), { UNTOUCHED } = await import('../../src/rooms/types.ts');
  const r = buildCorridor(now(8)), up = spot(r, 'corridor:fore'), down = spot(buildCaptainsRoom(UNTOUCHED), 'fore:door');
  expect(up.userData.way).toMatchObject({ kind: 'stairs' }); expect(down.userData.way).toMatchObject({ kind: 'stairs' });
  expect(up.userData.way.rise).toBeGreaterThan(1.2); expect(Math.abs(up.userData.way.rise + down.userData.way.rise)).toBeLessThan(0.2);
  const pose = () => { const out: number[] = []; up.updateMatrixWorld(true); up.traverse((o) => out.push(...o.matrixWorld.elements)); return out; };
  r.sync!({ ...now(8), ready: ['fore'] }); const shut = pose(); r.sync!({ ...now(8), ready: ['fore'], been: ['fore'] }); expect(pose()).not.toEqual(shut);
});
