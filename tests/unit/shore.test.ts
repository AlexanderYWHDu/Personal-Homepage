import * as THREE from 'three';
import { beforeAll, expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import type * as Shore from '../../src/rooms/shore.ts';
import { stubDocument, trackDisposals } from './scene.ts';

const content = validate(readContentDir('content')).content!;
let shore: typeof Shore;
beforeAll(async () => { stubDocument(); shore = await import('../../src/rooms/shore.ts'); });

test('醒来先面对大海，转身才是岛', () => {
  const r = shore.buildShore([]), at = (view: number) => r.hotspots.filter((h) => h.userData.view === view).map((h) => h.userData.talk);
  expect(r.views.map((v) => v.name)).toEqual(['sea', 'island']);
  expect(at(0)).toEqual(['shore:sea', 'shore:rocks']);
  expect(at(1)).toEqual(['shore:lamps', 'shore:path']);
  for (const h of r.hotspots) { expect(content.talks).toHaveProperty([h.userData.talk]); expect(content.ui).toHaveProperty([h.userData.talk]); }
});

test('面对大海时，房子全在身后', () => {
  const r = shore.buildShore([]), [sea, island] = r.views;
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
  const r = shore.buildShore([]), spot = new Map<string, THREE.Vector3>();
  r.scene.updateMatrixWorld(true);
  r.scene.traverse((o) => { if (o.userData.home) spot.set(o.userData.home, o.getWorldPosition(new THREE.Vector3())); });
  const map = (id: string) => content.places.find((p) => p.id === id)!.map;
  for (const a of shore.LAMPS) for (const b of shore.LAMPS) {
    if (map(a).x < map(b).x - 10) expect(spot.get(a)!.x).toBeGreaterThan(spot.get(b)!.x);   // facing north, west is on the left, +x
    if (map(a).y < map(b).y - 10) expect(spot.get(a)!.z).toBeGreaterThan(spot.get(b)!.z);
  }
});

test('四盏灯对应四间房，只有点亮的发光', () => {
  expect(shore.LAMPS).toEqual(content.places.filter((p) => p.id !== 'shore').map((p) => p.id));
  const glowing = (lit: string[]) => { const out: string[] = []; shore.buildShore(lit).scene.traverse((o) => { if (o.userData.glow) out.push(o.userData.glow); }); return out; };
  expect(glowing([])).toEqual([]);
  expect(glowing(['record-shop'])).toEqual(['record-shop']);
});

test('dispose 释放全部几何体和材质', () => {
  const r = shore.buildShore(['record-shop']), left = trackDisposals(r.scene);
  r.dispose();
  expect(left()).toEqual([]);
});
