import * as THREE from 'three';
import { beforeAll, expect, test } from 'vitest';
import { dressing } from '../../src/rooms/dressing.ts';
import { makeKit } from '../../src/rooms/kit.ts';
import { buildDoor, buildHatch, buildShell } from '../../src/rooms/shell.ts';
import { ALL, SCENES, STATES } from './scenes.ts';
import { stubDocument, trackDisposals } from './scene.ts';

beforeAll(stubDocument);
const kit = () => makeKit(new THREE.Scene(), 3), at = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
const meshes = (o: THREE.Object3D) => { const out: THREE.Mesh[] = []; o.traverse((m) => { if (m instanceof THREE.Mesh) out.push(m); }); return out; };

/** How much light of one lamp falls on a point of a surface, by three's own sums. */
function lux(l: THREE.PointLight | THREE.SpotLight, p: THREE.Vector3, n: THREE.Vector3): number {
  const v = at(l).sub(p), d = v.length(), fade = d ** -l.decay * Math.max(0, 1 - (d / l.distance) ** 4) ** 2, facing = Math.max(0, v.normalize().dot(n));
  if (l instanceof THREE.PointLight) return l.intensity * fade * facing;
  const axis = at(l).sub(at(l.target)).normalize(); return l.intensity * fade * facing * THREE.MathUtils.smoothstep(v.dot(axis), Math.cos(l.angle), Math.cos(l.angle * (1 - l.penumbra)));
}
const sideLamps = (scene: THREE.Object3D) => { scene.updateMatrixWorld(true); const out: THREE.SpotLight[] = []; scene.traverse((o) => { if (o instanceof THREE.SpotLight && o.userData.part === 'side') out.push(o); }); return out; };

test('壁灯不再把梁照得发亮', () => {
  const k = kit(), power = 1.5, y = 2.42, beam = new THREE.Vector3(3, 2.54, 0), up = new THREE.Vector3(0, -1, 0), g = k.hotspot('x', 1, [3.3, y, 0], -Math.PI / 2); k.sideLamp('east', g, power);
  const [l] = sideLamps(k.scene), wall = new THREE.Vector3(3.35, at(l!).y - 0.6, 0), old = new THREE.PointLight('#fff', power, 5, 1.6); old.position.set(2.8, y, 0);
  const nearest = Math.max(...Array.from({ length: 40 }, (_, i) => lux(l!, beam.clone().setX(3.3 - i * 0.08), up)));
  expect(nearest).toBeLessThan(lux(l!, wall, new THREE.Vector3(-1, 0, 0)) / 2); expect(nearest).toBeLessThan(lux(old, beam, up) / 3); expect(lux(l!, wall, new THREE.Vector3(-1, 0, 0))).toBeGreaterThan(0.3);
});
test('吊灯的罩子挡光：从灯往上 60 度以内每条线都碰到灯罩', () => {
  const k = kit(); k.pendant([0, 3, 0]); k.scene.updateMatrixWorld(true); let lamp!: THREE.PointLight; k.scene.traverse((o) => { if (o instanceof THREE.PointLight) lamp = o; });
  const shade = meshes(k.scene).filter((m) => m.castShadow), box = new THREE.Box3().setFromObject(lamp.parent!); expect(shade.length).toBeGreaterThan(0); expect(lamp.shadow.camera.near).toBe(0.05); expect(at(lamp).y).toBeGreaterThan(box.min.y);
  for (const tilt of [0, 20, 40, 60]) for (let a = 0; a < 360; a += 30) { const t = tilt * Math.PI / 180, r = a * Math.PI / 180, d = new THREE.Vector3(Math.sin(t) * Math.cos(r), Math.cos(t), Math.sin(t) * Math.sin(r)); const ray = new THREE.Raycaster(at(lamp), d); for (const m of shade) (m.material as THREE.Material).side = THREE.DoubleSide; expect(ray.intersectObjects(shade, false).length, `${tilt} ${a}`).toBeGreaterThan(0); }
});
test.each(ALL.filter((id) => id !== 'shore'))('%s：西红东绿没有变', (id) => {
  const r = SCENES[id]!(STATES[0]![1]), all = sideLamps(r.scene), red = all.filter((l) => `#${l.color.getHexString()}` === '#ff4a35'), green = all.filter((l) => `#${l.color.getHexString()}` === '#2fd08a');
  expect(all).toHaveLength(2); expect(red).toHaveLength(1); expect(green).toHaveLength(1); expect(at(red[0]!).x).toBeLessThan(0); expect(at(green[0]!).x).toBeGreaterThan(0); if (id === 'record-shop') { expect(at(red[0]!).x).toBeLessThan(-3); expect(at(green[0]!).x).toBeGreaterThan(3); }
});
test('门还是那扇门，门楣上没有缝', () => {
  const k = kit(), g = k.hotspot('door', 0, [0, 0, 0]); buildDoor(k, g, '#7c3f2f', k.mat('#6d4a35')); k.scene.updateMatrixWorld(true);
  const leaf = g.children.find((o) => o.userData.part === 'leaf')!; expect(g.userData.way.kind).toBe('door');
  for (let y = 1.9; y < 2.2; y += 0.01) for (const x of [-0.4, 0.05, 0.4]) { const hit = new THREE.Raycaster(new THREE.Vector3(x, y, 2), new THREE.Vector3(0, 0, -1)).intersectObject(g, true)[0]; expect(hit, `${y}`).toBeTruthy(); const kind = ((hit!.object as THREE.Mesh).material as THREE.Material).userData.kind; if (Math.abs(y - 2.04) > 0.012) expect(kind, `${x} ${y.toFixed(2)}`).not.toBe('glint'); }
  g.userData.way.open(1); expect(leaf.rotation.y).toBeCloseTo(-1.75); g.userData.way.open(0); expect(leaf.rotation.y).toBeCloseTo(0);
});
test('脚下和架子里的暗影点不到，也不挡东西', () => {
  const k = kit(), g = k.hotspot('case', 0, [1, 0.5, -2], 0.3); k.under(0, 0, 1, 0.6); k.under(2, 1, 0.5, 0.5, 0.7); k.inside(g, 1, 0.6, 0.4); k.scene.updateMatrixWorld(true);
  const shade = meshes(k.scene).filter((m) => m.userData.part === 'shade'); expect(shade).toHaveLength(1); const [m] = shade; expect(m!.castShadow).toBe(false); expect((m!.material as THREE.Material).depthWrite).toBe(false); expect(g.children).toHaveLength(0);
  expect(new THREE.Raycaster(new THREE.Vector3(0, 2, 0), new THREE.Vector3(0, -1, 0)).intersectObjects(k.scene.children, true)).toEqual([]);
  const b = new THREE.Box3().setFromBufferAttribute(m!.geometry.attributes.position as THREE.BufferAttribute); expect(b.min.y).toBeGreaterThan(0.004); expect(b.max.y).toBeLessThan(0.81); expect(b.max.x).toBeGreaterThan(1.9); const left = trackDisposals(k.scene); k.dispose(); expect(left()).toEqual([]);
});
test('窗光在窗外，影子不动；开了窗的墙挡得住它', () => {
  const k = kit(), wall = k.mat('#888'), hole = new THREE.Path(); hole.absarc(0, 1.6, 0.9, 0, Math.PI * 2, true); buildShell(k, { x: 3, z: 3, h: 3, wall, floor: k.mat('#777'), ceiling: '#333', trim: k.mat('#444'), eastHoles: [hole] });
  const l = k.daylight({ window: new THREE.Vector3(3, 1.6, 0), toward: new THREE.Vector3(-1, 0, 0), color: '#ff9a5c', power: 26, width: 1.9 }); k.scene.updateMatrixWorld(true);
  expect(at(l).x).toBeGreaterThan(4); expect(l.castShadow).toBe(true); expect(l.shadow.autoUpdate).toBe(false);
  const casts = meshes(k.scene).filter((m) => m.castShadow), clear = (p: THREE.Vector3) => { const d = at(l).sub(p); return !new THREE.Raycaster(p, d.clone().normalize(), 0.02, d.length()).intersectObjects(casts.map((m) => { (m.material as THREE.Material).side = THREE.DoubleSide; return m; }), false).length; };
  expect(clear(new THREE.Vector3(-1, 0.02, 0))).toBe(true); expect(clear(new THREE.Vector3(2.5, 1.6, 2.4))).toBe(false); expect(clear(new THREE.Vector3(2.7, 0.3, 0))).toBe(false);
});
test('墙角变暗靠材质，不加网格', () => {
  const k = kit(), wall = k.stuff('plaster', '#888'); buildShell(k, { x: 3, z: 2.5, h: 2.8, wall, floor: k.mat('#777'), ceiling: '#333', trim: k.mat('#444') });
  expect(wall.userData.uniforms.uRoom.value.toArray()).toEqual([3, 2.5, 2.8]); expect(k.mat('#fff').userData.uniforms.uRoom.value.z).toBe(0);
});
test('陈设都说得出是什么做的', () => {
  const k = kit(), d = dressing(k); d.wainscot(3.6, 3.4, 0.9, '#223344', '#443322'); d.stool(0, 0, '#aa3322'); d.lockers(1, 1, 0, 3, '#667766'); d.extinguisher(2, 0, 0); d.doormat(0, 2); d.plant(1, 0, 0); d.valves(0, -3, 0, 2.7, '#884422', ['#aa3322']); expect(d.paint('wood', '#5a3b29')).toBe(d.paint('wood', '#5a3b29')); expect(d.paint('wood', '#5a3b29')).not.toBe(d.paint('iron', '#5a3b29')); expect(d.paint('wood', '#5a3b29', { worn: 0.9 })).not.toBe(d.paint('wood', '#5a3b29')); d.done();
  const kinds = new Set(meshes(k.scene).map((m) => (m.material as THREE.Material).userData.kind)); for (const want of ['boards', 'wood', 'iron', 'brass', 'cloth', 'stone']) expect(kinds, want).toContain(want); expect(kinds.has('plain') && meshes(k.scene).filter((m) => (m.material as THREE.Material).userData.kind === 'plain').length > 4).toBe(false);
});
test.each([[3.6, 3.4, 0.42, -1.14], [3.2, 3.9, -0.6, 1.2]])('暗格合上时，地板的花纹接着过去（%s × %s）', (X, Z, x, z) => {
  const k = kit(), floor = k.stuff('boards', '#654'); buildShell(k, { x: X, z: Z, h: 3, wall: k.mat('#888'), floor, ceiling: '#333', trim: k.mat('#444'), hatch: [x, z] }); const g = k.hotspot('hatch', 0, [x, 0, z]); buildHatch(k, g, { x: X, z: Z, floor }, '#fff'); k.scene.updateMatrixWorld(true);
  /** Where on its pattern the floor is under a point, by the corners of whatever triangle is there. */
  const read = (o: THREE.Mesh, only: (i: number) => boolean) => { const p = o.geometry.attributes.position!, a = o.geometry.attributes.grain!, out: [THREE.Vector3, number, number][] = []; for (let i = 0; i < p.count; i++) if (only(i)) out.push([new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld), a.getX(i), a.getY(i)]); return out; };
  const ground = meshes(k.scene).find((o) => o.material === floor)!, slab = meshes(g).find((o) => Array.isArray(o.material))!, at = read(ground, () => true), [o, u0, v0] = at[0]!;
  const slope = (pick: 1 | 2, axis: 'x' | 'z') => { const other = axis === 'x' ? 'z' : 'x', b = at.find((q) => Math.abs(q[0][axis] - o[axis]) > 0.1 && Math.abs(q[0][other] - o[other]) < 1e-6)!; return (b[pick] - at[0]![pick]) / (b[0][axis] - o[axis]); };
  for (const [p, u, v] of read(slab, (i) => i >= 8 && i < 12)) { expect(u).toBeCloseTo(u0 + slope(1, 'x') * (p.x - o.x) + slope(1, 'z') * (p.z - o.z), 3); expect(v).toBeCloseTo(v0 + slope(2, 'x') * (p.x - o.x) + slope(2, 'z') * (p.z - o.z), 3); }
});
test('地上的活板门都一个样：只有一道缝和一线光，没有拉环', () => {
  const lids = ['record-shop', 'bookshop', 'screening-room', 'workshop'].map((id) => { const room = SCENES[id]!(STATES[0]![1]); let n = -1; room.scene.traverse((o) => { if (o.userData.part === 'hatch') n = o.children.length; }); room.dispose(); return n; });
  expect(lids[0]).toBeGreaterThan(0); expect(new Set(lids).size).toBe(1);
});
