import * as THREE from 'three';
import { beforeAll, expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import type * as Shore from '../../src/rooms/shore.ts';
import { SUN_SEEN } from '../../src/rooms/sky.ts';
import { coast, height, LEVEL, sand, wet } from '../../src/rooms/water.ts';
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

test('水退下去的时候，沙和水之间不漏出天', () => {
  const r = shore.buildShore(none), eye = new THREE.Vector3(...r.views[0]!.eye), solid: THREE.Object3D[] = []; r.scene.updateMatrixWorld(true); r.scene.traverse((o) => { if (['beach', 'slab'].includes(o.userData.part as string)) solid.push(o); });
  const run = (x: number, z: number, t: number) => 0.2 + 0.25 * Math.sin(t * 0.55 + Math.sin(x * 0.8) * 0.7 + z * 0.2) + 0.1 * Math.sin(x * 2.1 + t * 0.2);       // as the painter has it: no water nearer the land than this
  const open: string[] = []; let met = 0;
  for (let u = -0.48; u <= 0.48; u += 0.04) for (let v = -0.34; v <= -0.1; v += 0.004) {
    const way = new THREE.Vector3(u, v, -1), at = new THREE.Vector3(); let s = 3; do { s += 0.01; at.copy(way).multiplyScalar(s).add(eye); } while (s < 16 && at.y > (coast(at.x, at.z) < 1 ? sand(at.x, at.z) : LEVEL) + 0.008 && at.y > LEVEL);
    const c = coast(at.x, at.z); if (c < -0.2 || c > 0.6) continue; met++;
    if (!new THREE.Raycaster(eye, way.clone().normalize()).intersectObjects(solid, false).length) for (const t of [0, 2, 4, 5.4, 7, 9]) if (c < run(at.x, at.z, t)) open.push(`${u.toFixed(2)} ${v.toFixed(3)} ${t}`);
  }
  expect(met).toBeGreaterThan(50); expect(open).toEqual([]);
});
test('指着近处的水，点到的就是那片水，不是远处的一块板；瓶子和沙还是瓶子和沙', () => {
  const r = shore.buildShore({ ...none, bottles: Array(6).fill(true) } as typeof none), eye = new THREE.Vector3(...r.views[0]!.eye); r.scene.updateMatrixWorld(true);
  const hit = (to: THREE.Vector3) => { const h = new THREE.Raycaster(eye, to.clone().sub(eye).normalize()).intersectObjects(r.hotspots, true)[0]; let o: THREE.Object3D | null = h?.object ?? null; while (o && !o.userData.talk) o = o.parent; return [o?.userData.talk as string, h?.point] as const; };
  for (const [x, z] of [[0, -9.5], [-5, -7], [5, -6], [-12, -12], [3, -25], [-30, -60], [60, -200]] as const) {
    const [talk, at] = hit(new THREE.Vector3(x, LEVEL, z)); expect(talk, `${x} ${z}`).toBe('shore:sea'); expect(Math.abs(at!.y - LEVEL), `${x} ${z}`).toBeLessThan(0.3);
    for (let t = 0; t < 12; t += 1.5) expect(new THREE.Raycaster(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0)).intersectObject(r.hotspots[0]!, true)[0]!.point.y, '水面不高过它').toBeGreaterThan(LEVEL + height(x, z, t, -1));
  }
  for (const [x, z] of [[0, -4.2], [-1.5, -5], [1, -5.4]] as const) expect(hit(new THREE.Vector3(x, sand(x, z), z))[0]).toBe('shore:bottles');
});

test('石台朝海的边是直的', () => {
  const r = shore.buildShore(none), at: THREE.Vector3[] = []; r.scene.updateMatrixWorld(true);
  r.scene.traverse((o) => { if (o.userData.part !== 'slab') return; const p = (o as THREE.Mesh).geometry.attributes.position!; for (let i = 0; i < p.count; i++) at.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); });
  const z = Math.min(...at.map((p) => p.z)), edge = at.filter((p) => p.z < z + 0.1), top = Math.max(...edge.map((p) => p.y));
  for (const p of edge) expect(Math.abs(p.z - z)).toBeLessThan(1e-6);
  const line = edge.filter((p) => p.y > top - 0.1).map((p) => p.x).sort((a, b) => a - b); for (const p of edge.filter((q) => q.y > top - 0.1)) expect(Math.abs(p.y - top)).toBeLessThan(1e-6);      // straight from above and from the front
  expect(line[0]).toBeLessThan(-8.9); expect(line.at(-1)).toBeGreaterThan(8.9); for (let i = 1; i < line.length; i++) expect(line[i]! - line[i - 1]!).toBeLessThan(0.5);
});
test('影子和碎光在同一个方向', () => {
  const r = shore.buildShore(none), suns: THREE.DirectionalLight[] = []; r.scene.traverse((o) => { if (o instanceof THREE.DirectionalLight && o.castShadow) suns.push(o); }); expect(suns).toHaveLength(1);
  const v = suns[0]!.position.clone().sub(suns[0]!.target.position), high = (d: THREE.Vector3) => THREE.MathUtils.radToDeg(Math.atan2(d.y, Math.hypot(d.x, d.z)));
  expect(Math.atan2(v.x, v.z)).toBeCloseTo(Math.atan2(SUN_SEEN.x, SUN_SEEN.z), 5); expect(high(v)).toBeGreaterThan(12); expect(high(v)).toBeLessThan(16); expect(high(SUN_SEEN)).toBeGreaterThan(6); expect(high(SUN_SEEN)).toBeLessThan(8);
});
test('湿的一圈跟着水走，不碰瓶子', () => {
  const r = shore.buildShore({ ...none, bottles: Array(6).fill(true) } as typeof none), lowest: number[] = []; r.scene.updateMatrixWorld(true);
  for (const b of bottles(r)) { const box = new THREE.Box3().setFromObject(b, true); for (const x of [box.min.x, box.max.x]) for (const z of [box.min.z, box.max.z]) lowest.push(sand(x, z)); }
  const lines = Array.from({ length: 61 }, (_, i) => wet(i / 2)); expect(Math.max(...lines)).toBeLessThan(Math.min(...lowest)); expect(Math.max(...lines) - Math.min(...lines)).toBeGreaterThan(0.01);
  let z = -9; while (coast(0, z) > -0.15) z += 0.01; expect(Math.min(...lines)).toBeGreaterThan(sand(0, z) - 0.002);          // never lower than the water has been
  let beach: THREE.Mesh | undefined; r.scene.traverse((o) => { if (o.userData.part === 'beach') beach = o as THREE.Mesh; }); const line = () => ((beach!.material as THREE.Material).userData.uniforms.uDirt.value as THREE.Vector3).y;
  r.update(3, { calm: false, talking: false }); expect(line()).toBeCloseTo(wet(3), 6); r.update(9, { calm: true, talking: false }); expect(line()).toBeCloseTo(wet(0), 6);
});
test('瓶子变了，影子重画', () => {
  const r = shore.buildShore(none), sun: THREE.DirectionalLight[] = []; r.scene.traverse((o) => { if (o instanceof THREE.DirectionalLight && o.castShadow) sun.push(o); });
  sun[0]!.shadow.needsUpdate = false; r.sync!({ ...none, bottles: [true] } as never); expect(sun[0]!.shadow.needsUpdate).toBe(true);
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

/** How bright the panes of one house and the light of its lamp are. */
const shining = (r: ReturnType<typeof shore.buildShore>, id: string) => {
  const home = r.hotspots.find((h) => h.userData.talk === `place:${id}`)!; let pane = 0, lamp = 0; home.traverse((o) => { if (o.userData.part === 'pane') pane = Math.max(pane, ((o as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity); });
  r.scene.traverse((o) => { if (o instanceof THREE.PointLight && o.userData.lamp === id) lamp = o.intensity; }); return [pane, lamp] as const;
};
const all = { ...none, lit: ['record-shop', 'bookshop'], fresh: ['bookshop'] };
test('刚点亮的演一次，早就亮着的不演', () => {
  const r = shore.buildShore(all), full = shining(shore.buildShore({ ...all, fresh: [] }), 'bookshop'), dark = shining(shore.buildShore(none), 'bookshop'), mood = { calm: false, talking: false, dim: 0 };
  expect(full[1]).toBeGreaterThan(dark[1]); expect(dark[1]).toBe(0); const old = shining(r, 'record-shop'); expect(old[1]).toBeGreaterThan(1);
  for (let t = 0; t <= 5; t += 0.1) { r.update(t, { ...mood, view: 0 }); expect(shining(r, 'bookshop')).toEqual(dark); }
  r.update(5.5, { ...mood, view: -1 }); r.update(5.6, { ...mood, view: 1, dim: 0.6 }); expect(shining(r, 'bookshop')).toEqual(dark);        // still turning, or still in the dark
  const seen: number[] = []; for (let t = 6; t <= 6.9; t += 0.02) { r.update(t, { ...mood, view: 1 }); seen.push(shining(r, 'bookshop')[1]); expect(shining(r, 'record-shop')).toEqual(old); }
  expect(seen[0]).toBeLessThan(full[1] * 0.1); expect(seen.some((v, i) => i > 0 && v < seen[i - 1]! - 0.01), '中间暗一下').toBe(true); expect(Math.max(...seen)).toBeLessThanOrEqual(full[1] + 1e-6); expect(shining(r, 'bookshop')).toEqual(full);
  for (const [t, view] of [[8, 0], [12, -1], [17, 1]] as const) { r.update(t, { ...mood, view }); expect(shining(r, 'bookshop')).toEqual(full); }
});
test('减少动态：刚点亮的第一帧就是亮的', () => {
  const r = shore.buildShore(all), full = shining(shore.buildShore({ ...all, fresh: [] }), 'bookshop'); r.update(0, { calm: true, talking: false, view: 0, dim: 0 }); expect(shining(r, 'bookshop')).toEqual(full);
});
