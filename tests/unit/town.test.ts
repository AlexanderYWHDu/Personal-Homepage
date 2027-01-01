import * as THREE from 'three';
import { beforeAll, expect, test, vi } from 'vitest';
import { makeKit } from '../../src/rooms/kit.ts';
import { signature } from '../../src/rooms/surface.ts';
import { buildHouse, HOMES } from '../../src/rooms/town/index.ts';
import { buildLamp } from '../../src/rooms/town/lamp.ts';
import { stubDocument } from './scene.ts';

const IDS = HOMES.map((h) => h.id);
beforeAll(stubDocument);
const build = (id: string, lit = false) => { const scene = new THREE.Scene(), kit = makeKit(scene, 5), texture = vi.spyOn(kit, 'texture'), house = buildHouse(kit, id, lit); scene.add(house.group); scene.updateMatrixWorld(true); return { ...house, house, texture }; };
const meshes = (o: THREE.Object3D) => { const out: THREE.Mesh[] = []; o.traverse((m) => { if (m instanceof THREE.Mesh) out.push(m); }); return out; };
const part = (o: THREE.Object3D, name: string) => { const out: THREE.Object3D[] = []; o.traverse((m) => { if (m.userData.part === name) out.push(m); }); return out; };
const glowing = (m: THREE.Mesh) => { const s = m.material as THREE.MeshStandardMaterial; return s.emissive ? new THREE.Color(s.color.r + s.emissive.r * s.emissiveIntensity, s.color.g + s.emissive.g * s.emissiveIntensity, s.color.b + s.emissive.b * s.emissiveIntensity) : s.color; };

test('四栋是同一扇门', () => {
  const doors = IDS.map((id) => { const all = part(build(id).group, 'door'); expect(all, id).toHaveLength(1); return all[0]!; });
  const shape = (d: THREE.Object3D) => meshes(d).map((m) => [...(m.geometry.attributes.position!.array as Float32Array)].map((v) => v.toFixed(4)).join()).sort(), color = (d: THREE.Object3D) => meshes(d).map((m) => [...(m.geometry.attributes.color?.array ?? []) as Float32Array].join()).join();
  for (const d of doors) expect(shape(d)).toEqual(shape(doors[0]!)); expect(new Set(doors.map(color)).size).toBe(4);
});
test('点亮只改亮度，不换材质', () => {
  for (const id of IDS) {
    const { group, light } = build(id), look = () => meshes(group).map((m) => [(m.material as THREE.Material).uuid, signature(m.material as THREE.Material, m)]), before = look(), bright = () => meshes(group).map((m) => { const c = glowing(m); return c.r + c.g + c.b; }), dim = bright();
    light(1); expect(look()).toEqual(before); expect(Math.max(...bright().map((b, i) => b - dim[i]!)), id).toBeGreaterThan(0.8); light(0); bright().forEach((b, i) => expect(b).toBeCloseTo(dim[i]!, 5));
  }
});
test('窗凹进墙里至少 0.1，点亮的比墙亮，也比墙黄', () => {
  for (const id of ['record-shop', 'bookshop', 'workshop']) {
    const { group, light } = build(id), windows = group.userData.windows as [number, number, number, number][]; expect(windows.length, id).toBe({ 'record-shop': 1, bookshop: 3, workshop: 6 }[id]);
    for (const [x, y, z, yaw] of windows) {
      const into = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), from = new THREE.Vector3(x, y, z).addScaledVector(into, -0.01), hit = new THREE.Raycaster(group.localToWorld(from), into.transformDirection(group.matrixWorld)).intersectObject(group, true)[0];      // from just in front of the wall
      expect(hit?.object.userData.part, `${id} ${x}`).toBe('pane'); expect(hit!.distance).toBeGreaterThan(0.11); expect(hit!.distance).toBeLessThan(0.3);
      light(0); const cold = glowing(hit!.object as THREE.Mesh); expect(cold.b).toBeGreaterThan(cold.r); expect(cold.r + cold.g + cold.b).toBeLessThan(0.15); light(1); const warm = glowing(hit!.object as THREE.Mesh); expect(warm.r).toBeGreaterThan(0.6); expect(warm.b).toBeLessThan(warm.r * 0.5);
    }
  }
});
test('放映室：灯泡有三个坏的，牌子上一个字也没有', () => {
  const { group, light, texture } = build('screening-room'), good = part(group, 'bulb') as THREE.InstancedMesh[], dead = part(group, 'bulb-dead') as THREE.InstancedMesh[];
  expect(good.map((o) => o.count)).toEqual([14]); expect(dead.map((o) => o.count)).toEqual([3]); const before = glowing(dead[0]!).clone(); light(1); expect(glowing(dead[0]!)).toEqual(before); expect(glowing(good[0]!).r).toBeGreaterThan(1);
  expect(texture).not.toHaveBeenCalled(); for (const id of IDS) expect(build(id).texture).not.toHaveBeenCalled();
});
test('每栋画的次数不多', () => { for (const id of IDS) { const { group } = build(id), door = part(group, 'door')[0]!; expect(meshes(door).length).toBeLessThanOrEqual(4); expect(meshes(group).length, `${id}: ${meshes(group).map((m) => `${(m.material as THREE.Material).userData.kind} ${m.userData.part}`)}`).toBeLessThanOrEqual(16); } });
test('不许出现的东西', () => {
  for (const id of IDS) for (const m of meshes(build(id, true).group)) { const s = m.material as THREE.MeshStandardMaterial; if (s.emissiveIntensity > 0 && s.emissive?.getHex()) { const c = s.emissive; expect(c.g, `${id} 不要绿灯`).toBeLessThanOrEqual(c.r); expect(c.g, `${id} 不要红灯`).toBeGreaterThan(c.r * 0.15); } }
  for (const id of IDS) expect((build(id).group.userData.windows as unknown[]).length === 3 && id !== 'bookshop').toBe(false);
});
test('烟只往岸边飘；减少动态时不动', () => {
  const { group, update } = build('workshop'), veil = part(group, 'smoke')[0] as THREE.Mesh, p = veil.geometry.attributes.position!, z = () => Array.from({ length: p.count }, (_, i) => p.getZ(i)), still = [...p.array];
  for (const t of [0, 7, 31, 88]) { update!(t, false); expect(Math.max(...z())).toBeLessThanOrEqual(0.1 + 1e-6); expect(Math.min(...z())).toBeLessThan(-0.8); }
  expect([...p.array]).not.toEqual(still); update!(50, true); expect([...p.array]).toEqual(still);
});

test('四盏灯是同一只手做的：一样的提灯，步调一致，减少动态时不动', () => {
  const lamps = IDS.map((id) => buildLamp(makeKit(new THREE.Scene(), 5), id, true)), hung = lamps.map((l) => part(l.group, 'lantern')[0]!), turned = () => hung.map((o) => o.rotation.z);
  const shape = (o: THREE.Object3D) => meshes(o).map((m) => m.geometry.attributes.position!.count).join(); for (const o of hung) expect(shape(o)).toBe(shape(hung[0]!));
  let most = 0; for (let t = 0; t < 20; t += 0.7) { for (const l of lamps) l.swing(t, false); const [a, ...rest] = turned(); for (const b of rest) expect(b).toBeCloseTo(a!, 9); most = Math.max(most, Math.abs(a!)); }
  expect(THREE.MathUtils.radToDeg(most)).toBeGreaterThan(1.5); expect(THREE.MathUtils.radToDeg(most)).toBeLessThan(2.5); for (const l of lamps) l.swing(3, true); expect(turned()).toEqual([0, 0, 0, 0]);
});
test('灯顶上的剪影各是各的，高约 2.6 米，亮不亮都是同样的材质', () => {
  const tops = IDS.map((id) => { const { group, light } = buildLamp(makeKit(new THREE.Scene(), 5), id, true), box = new THREE.Box3().setFromObject(group, true), tall = box.max.y - group.position.y; expect(tall).toBeGreaterThan(2.5); expect(tall).toBeLessThan(3); const look = () => meshes(group).map((m) => signature(m.material as THREE.Material, m)), lit = look(), lights = () => { let n = 0; group.traverse((o) => { if (o instanceof THREE.PointLight) n = o.intensity; }); return n; }; light(1); expect(lights()).toBeGreaterThan(1); light(0); expect(lights()).toBe(0); expect(look()).toEqual(lit); let n = 0; for (const m of meshes(group)) { const p = m.geometry.attributes.position!; for (let i = 0; i < p.count; i++) if (p.getY(i) > 2.55) n++; } return n; });
  expect(new Set(tops).size).toBe(4);
});
