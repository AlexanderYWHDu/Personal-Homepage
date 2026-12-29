import * as THREE from 'three';
import { beforeAll, expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import type * as Shore from '../../src/rooms/shore.ts';
import { hidden, onScreen, stubDocument, trackDisposals } from './scene.ts';

const content = validate(readContentDir('content')).content!;
let shore: typeof Shore;
const none = { lit: [], bottles: [], holes: [], playing: false, ready: [] };
const bottles = (r: { scene: THREE.Scene }) => { const out: THREE.Object3D[] = []; r.scene.traverse((o) => { if (o.userData.bottle) out.push(o); }); return out; };
beforeAll(async () => { stubDocument(); shore = await import('../../src/rooms/shore.ts'); });

test('面前是海、礁石和瓶子，身后是四栋房子、灯、小路和凸起', () => {
  const r = shore.buildShore(none), at = (view: number) => r.hotspots.filter((h) => h.userData.view === view).map((h) => h.userData.talk);
  expect(r.views.map((v) => v.name)).toEqual(['sea', 'island']);
  expect(at(0)).toEqual(['shore:sea', 'shore:rocks', 'shore:bottles']);
  expect(at(1)).toEqual([...shore.LAMPS.map((id) => `place:${id}`), 'shore:lamps', 'shore:path', 'shore:bow']);
  for (const h of r.hotspots) {
    const talk = h.userData.talk as string;
    if (talk.startsWith('place:')) expect(content.places.map((p) => `place:${p.id}`)).toContain(talk);
    else { expect(content.talks).toHaveProperty([talk]); expect(content.ui).toHaveProperty([talk]); }
  }
});

test('瓶子跟着进度变，不用重建', () => {
  const r = shore.buildShore(none), shown = () => bottles(r).filter((b) => b.visible).map((b) => b.userData.unread);
  expect(bottles(r)).toHaveLength(6); expect(shown()).toEqual([]);
  r.sync!({ lit: [], bottles: [true, true, false], holes: [], playing: false, ready: [] }); expect(shown()).toEqual([true, true, false]);
  r.sync!({ lit: [], bottles: [false, false, false], holes: [], playing: false, ready: [] }); expect(shown()).toEqual([false, false, false]);
});

test('每三只瓶子有一只瓶口是黑的', () => {
  const dark = (b: THREE.Object3D) => { let n = 0; b.traverse((o) => { if (o.userData.part === 'soot') n++; }); return n > 0; };
  const all = bottles(shore.buildShore(none)).map(dark); expect(all.slice(0, 3).filter(Boolean)).toHaveLength(1); expect(all.slice(3).filter(Boolean)).toHaveLength(1);
});
test('六只瓶子在电脑和手机上都看得见', () => {
  const r = shore.buildShore({ lit: [], bottles: Array(6).fill(true), holes: [], playing: false, ready: [] });
  r.scene.updateMatrixWorld(true);
  for (const b of bottles(r)) {
    const box = new THREE.Box3().setFromObject(b, true), centre = box.getCenter(new THREE.Vector3()), top = centre.clone().setY(box.max.y - 0.02);
    for (const aspect of [0.95, 1.23, 1.7]) { const p = onScreen(r, 0, centre, aspect); expect(Math.abs(p.x)).toBeLessThan(0.9); expect(p.y).toBeLessThan(0); expect(p.y).toBeGreaterThan(-0.85); }
    expect(hidden(r, 0, b, [centre, top])).toBe(0);
  }
});

test('站在岸边看得见前头的凸起', () => {
  const r = shore.buildShore(none), bow = r.hotspots.find((h) => h.userData.talk === 'shore:bow')!;
  r.scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(bow, true), at = [0.25, 0.5, 0.75], x = (k: number) => box.min.x + (box.max.x - box.min.x) * k;
  const front = at.flatMap((k) => [0.55, 0.7, 0.85].map((h) => {                     // its near side, found by looking at it
    const eye = new THREE.Vector3(...r.views[1]!.eye), to = new THREE.Vector3(x(k), box.min.y + (box.max.y - box.min.y) * h, (box.min.z + box.max.z) / 2);
    return new THREE.Raycaster(eye, to.sub(eye).normalize()).intersectObject(bow, true)[0]?.point;
  })).filter((p) => p !== undefined);
  expect(front.length).toBeGreaterThanOrEqual(6);
  expect(hidden(r, 1, bow, front)).toBeLessThan(0.35);
});

test('点到房子的墙，就是点到那间房', () => {
  const r = shore.buildShore(none), eye = new THREE.Vector3(...r.views[1]!.eye);
  r.scene.updateMatrixWorld(true);
  for (const id of shore.LAMPS) {
    const home = r.hotspots.find((h) => h.userData.talk === `place:${id}`)!, to = home.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1.2, 0));
    let hit: THREE.Object3D | null = new THREE.Raycaster(eye, to.sub(eye).normalize()).intersectObjects(r.hotspots, true)[0]?.object ?? null;
    while (hit && !hit.userData.talk) hit = hit.parent;
    expect(hit?.userData.talk).toBe(`place:${id}`);
  }
});

test('面对大海时，房子全在身后', () => {
  const r = shore.buildShore(none), [sea, island] = r.views;
  const forward = (yaw: number) => [-Math.sin(yaw), -Math.cos(yaw)] as const;
  r.scene.updateMatrixWorld(true);
  const homes: THREE.Vector3[] = [];
  r.scene.traverse((o) => { if (o.userData.home) homes.push(o.getWorldPosition(new THREE.Vector3())); });
  expect(homes).toHaveLength(4);
  for (const h of homes) for (const [v, sign] of [[sea!, -1], [island!, 1]] as const) {
    const [fx, fz] = forward(v.yaw);
    expect(Math.sign((h.x - v.eye[0]) * fx + (h.z - v.eye[2]) * fz)).toBe(sign);
  }
});

test('房子的左右远近和地图一致', () => {
  const r = shore.buildShore(none), spot = new Map<string, THREE.Vector3>();
  r.scene.updateMatrixWorld(true);
  r.scene.traverse((o) => { if (o.userData.home) spot.set(o.userData.home, o.getWorldPosition(new THREE.Vector3())); });
  const map = (id: string) => content.places.find((p) => p.id === id)!.map;
  for (const a of shore.LAMPS) for (const b of shore.LAMPS) {
    if (map(a).x < map(b).x - 10) expect(spot.get(a)!.x).toBeGreaterThan(spot.get(b)!.x);   // facing north, west is on the left, +x
    if (map(a).y < map(b).y - 10) expect(spot.get(a)!.z).toBeGreaterThan(spot.get(b)!.z);
  }
});

test('四盏灯对应四间房，只有点亮的发光', () => {
  expect(shore.LAMPS).toEqual(content.places.filter((p) => p.level === 'ground' && p.id !== 'shore').map((p) => p.id));
  const glowing = (lit: string[]) => { const out: string[] = []; shore.buildShore({ lit, bottles: [], holes: [], playing: false, ready: [] }).scene.traverse((o) => { if (o.userData.glow) out.push(o.userData.glow); }); return out; };
  expect(glowing([])).toEqual([]);
  expect(glowing(['record-shop'])).toEqual(['record-shop']);
});

test('dispose 释放全部几何体和材质', () => {
  const r = shore.buildShore({ lit: ['record-shop'], bottles: [true, false], holes: [], playing: false, ready: [] }), left = trackDisposals(r.scene);
  r.dispose();
  expect(left()).toEqual([]);
});
