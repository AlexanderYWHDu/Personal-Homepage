import * as THREE from 'three';
import { beforeAll, expect, test } from 'vitest';
import { dressing, mergeInto } from '../../src/rooms/dressing.ts';
import { grained } from '../../src/rooms/surface.ts';
import { makeKit } from '../../src/rooms/kit.ts';
import { stubDocument, trackDisposals } from './scene.ts';

beforeAll(stubDocument);
const box = (o: THREE.Object3D) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o, true); };

test('同一种材质并成一个网格，位置、大小、朝向都不变', () => {
  const red = new THREE.MeshStandardMaterial(), blue = new THREE.MeshStandardMaterial(), from = new THREE.Group(), to = new THREE.Group();
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 0.2), i % 2 ? red : blue); m.position.set(i, i * 0.3, -i); m.rotation.y = i; m.scale.setScalar(1 + i / 4); from.add(m); }
  from.position.set(3, 1, 2); from.rotation.y = 0.7; const was = box(from); mergeInto(to, from); const now = box(to);
  expect(to.children).toHaveLength(2); expect(now.min.distanceTo(was.min)).toBeLessThan(1e-4); expect(now.max.distanceTo(was.max)).toBeLessThan(1e-4);
  const g = (to.children[0] as THREE.Mesh).geometry, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < g.index!.count; i += 3) { const [x, y, z] = [0, 1, 2].map((k) => g.index!.getX(i + k)) as [number, number, number]; a.fromBufferAttribute(g.attributes.position!, x); b.fromBufferAttribute(g.attributes.position!, y).sub(a); c.fromBufferAttribute(g.attributes.position!, z).sub(a); expect(b.cross(c).normalize().dot(n.fromBufferAttribute(g.attributes.normal!, x))).toBeCloseTo(1, 3); }
});
test('并起来以后，每个零件仍记得自己表面上的位置，按它真实的大小', () => {
  const m = new THREE.MeshStandardMaterial(), from = new THREE.Group(), to = new THREE.Group(), want: number[][] = [];
  for (let i = 0; i < 4; i++) { const g = grained(new THREE.BoxGeometry(1, 0.5, 0.2)), o = new THREE.Mesh(g, m); o.position.set(i, 0, 0); o.rotation.y = i; o.scale.setScalar(1 + i / 4); from.add(o); const k = g.attributes.grain!; for (let j = 0; j < k.count; j++) want.push([k.getX(j), k.getY(j), k.getZ(j), k.getW(j)].map((v) => v * (1 + i / 4))); }
  const long = grained(new THREE.BoxGeometry(1, 1, 1)), o = new THREE.Mesh(long, m); o.scale.set(0.1, 2, 0.1); from.add(o);
  mergeInto(to, from); const k = (to.children[0] as THREE.Mesh).geometry.attributes.grain!, n = (to.children[0] as THREE.Mesh).geometry.attributes.normal!;
  want.forEach((w, j) => [k.getX(j), k.getY(j), k.getZ(j), k.getW(j)].forEach((v, c) => expect(v).toBeCloseTo(w[c]!, 5)));
  for (let j = want.length; j < k.count; j++) expect([Math.abs(k.getZ(j)), Math.abs(k.getW(j))].sort((a, b) => a - b).map((v) => +v.toFixed(3))).toEqual(Math.abs(n.getY(j)) > 0.9 ? [0.05, 0.05] : [0.05, 1]);
});
test('陈设点不到，画的次数很少，全部释放', () => {
  const scene = new THREE.Scene(), kit = makeKit(scene, 5), d = dressing(kit);
  d.wainscot(3.6, 3.4, 0.9, '#223344', '#443322', 1.2); d.plant(0, 0, 0); d.umbrellas(1, 1); d.valves(0, -3, 0, 2.7, '#884422', ['#aa3322', '#ccaa44']); d.claw(2, 2, 0, '#cc4488', '#ffd0ea'); d.fan(1, 0, 0, '#aabbcc'); d.done();
  expect(kit.hotspots).toHaveLength(0); expect(scene.children.length).toBeLessThan(40); expect(box(scene).min.y).toBeGreaterThan(-0.02);
  const left = trackDisposals(scene); kit.dispose(); expect(left()).toEqual([]);
});
