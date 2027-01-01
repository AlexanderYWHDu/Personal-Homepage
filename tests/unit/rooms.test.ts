import * as THREE from 'three';
import { beforeAll, describe, expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Work } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';
import { KINDS } from '../../src/rooms/surface.ts';
import { UNTOUCHED, type Room } from '../../src/rooms/types.ts';
import { hidden, onScreen, stubDocument, trackDisposals, written } from './scene.ts';
import { ALL, SCENES } from './scenes.ts';

const content = validate(readContentDir('content')).content!;
const builders: Record<string, () => Promise<(works: Work[]) => Room>> = {
  'record-shop': async () => (await import('../../src/rooms/record-shop.ts')).buildRecordShop,
  bookshop: async () => (await import('../../src/rooms/bookshop.ts')).buildBookshop,
  'screening-room': async () => (await import('../../src/rooms/screening-room.ts')).buildScreeningRoom,
  workshop: async () => (await import('../../src/rooms/workshop.ts')).buildWorkshop,
  arcade: async () => (await import('../../src/rooms/arcade.ts')).buildArcade,
  'anime-room': async () => (await import('../../src/rooms/anime-room.ts')).buildAnimeRoom,
  contemplation: async () => (await import('../../src/rooms/contemplation.ts')).buildContemplation,
  'composition-room': async () => (await import('../../src/rooms/composition-room.ts')).buildCompositionRoom,
};
/** Which way you face to see each wall. */
const WALLS: Record<string, Record<string, number>> = {
  'record-shop': { west: 3 }, bookshop: { west: 3 }, 'screening-room': { west: 3 }, workshop: { west: 3 },
  arcade: { novels: 3, games: 1 }, 'anime-room': { west: 3 }, contemplation: { west: 3 }, 'composition-room': {},
};

/** The side of a thing on the west or east wall that faces into the room. */
const front = (box: THREE.Box3, view: number) => (view === 3 ? box.max.x : box.min.x);
/** Where the corners of every featured cover on that side land on screen (−1…1) when facing the wall. */
function coverCorners(room: Room, view: number, aspect: number, fov: number): THREE.Vector3[] {
  const v = room.views[view]!, cam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 60);
  cam.position.set(...v.eye); cam.rotation.y = v.yaw; cam.updateMatrixWorld(true); room.scene.updateMatrixWorld(true);
  return room.hotspots.filter((h) => h.userData.talk.startsWith('work:') && h.userData.view === view).flatMap((h) => {
    const box = new THREE.Box3().setFromObject(h, true);
    return [box.min.y, box.max.y].flatMap((y) => [box.min.z, box.max.z].map((z) => new THREE.Vector3(front(box, view), y, z).project(cam)));
  });
}

describe.each(Object.keys(builders))('%s', (id) => {
  const works = content.works.filter((w) => w.room === id && w.featured), place = content.places.find((p) => p.id === id)!, walls = WALLS[id]!, below = place.level === 'below';
  let build: (works: Work[]) => Room, room: Room;
  beforeAll(async () => { stubDocument(); build = await builders[id]!(); written.length = 0; room = build(works); });

  test('画里只写英文，中文名留给鼠标提示', () => expect(written.filter((s) => /\p{Script=Han}/u.test(s) && !works.some((w) => w.title.en.includes(s.trim())))).toEqual([]));

  test('四个朝向', () => expect(room.views.map((v) => v.name)).toEqual(['north', 'east', 'south', 'west']));

  test('每个热点都有对应的对话和名字', () => {
    for (const h of room.hotspots) {
      expect(content.talks).toHaveProperty([h.userData.talk]);
      if (!h.userData.talk.startsWith('work:') && h.userData.talk !== `${id}:keeper`) expect(content.ui).toHaveProperty([h.userData.talk]);
    }
  });

  test('墙上有红绿舷灯；除了机器人，还有东西自己跟着地板歪；calm 时不动', () => {
    const talks = room.hotspots.map((h) => h.userData.talk); expect(talks).toContain(`${id}:redlamp`); expect(talks).toContain(`${id}:greenlamp`);
    const keeper = room.hotspots.find((h) => h.userData.talk === `${id}:keeper`)!, tilt = () => { const out: number[] = [], walk = (o: THREE.Object3D) => { if (o === keeper) return; out.push(o.rotation.z); o.children.forEach(walk); }; walk(room.scene); return out; };
    const mood = (calm: boolean) => ({ calm, talking: false }); room.update(0, mood(false)); const a = tilt(); room.update(2, mood(false)); expect(tilt()).not.toEqual(a);
    room.update(0, mood(true)); const b = tilt(); room.update(2, mood(true)); expect(tilt()).toEqual(b);
  });

  test('写了对话的东西都摆出来了', () => {
    const placed = room.hotspots.map((h) => h.userData.talk);
    expect(Object.keys(content.talks).filter((k) => k.startsWith(`${id}:`) && k !== `${id}:lit` && !placed.includes(k)).filter((k) => k !== `${id}:frames` || works.length < place.walls[0]!.slots)).toEqual([]);
  });

  test('每个朝向至少两个热点', () => {
    for (let v = 0; v < 4; v++) expect(room.hotspots.filter((h) => h.userData.view === v).length).toBeGreaterThanOrEqual(2);
  });

  test('每面重点墙下面都有自己的展柜', () => {
    expect(place.walls.map((w) => w.id).sort()).toEqual(Object.keys(walls).sort()); room.scene.updateMatrixWorld(true);
    for (const wall of place.walls) {
      const h = room.hotspots.find((x) => x.userData.talk === `${id}:${wall.browse}`)!, view = walls[wall.id]!;
      expect(h.userData.view, wall.id).toBe(view);
      const lowest = Math.min(...room.hotspots.filter((x) => x.userData.talk.startsWith('work:') && x.userData.view === view).map((x) => new THREE.Box3().setFromObject(x, true).min.y));
      expect(new THREE.Box3().setFromObject(h, true).max.y, wall.id).toBeLessThan(lowest);
    }
  });

  test('只有重点藏品上墙，各在自己那面', () => {
    if (!works.length) return;
    const r = build([...works, { ...works[0]!, id: 'extra', featured: false }]);
    expect(Object.fromEntries(r.hotspots.filter((h) => h.userData.talk.startsWith('work:')).map((h) => [h.userData.talk, h.userData.view]))).toEqual(Object.fromEntries(works.map((w) => [`work:${w.id}`, walls[w.wall]])));
  });

  test('墙上的藏品在手机和电脑上都完整入镜', () => {
    for (const view of Object.values(walls)) for (const [aspect, fov] of [[0.95, 68], [1.1, 58], [1.6, 58]] as const) for (const p of coverCorners(room, view, aspect, fov)) {
      expect(Math.abs(p.x)).toBeLessThan(0.98); expect(Math.abs(p.y)).toBeLessThan(0.98);
    }
  });

  test('没有东西挡在墙上的藏品前面', () => {
    room.scene.updateMatrixWorld(true);
    for (const h of room.hotspots.filter((x) => x.userData.talk.startsWith('work:'))) {
      const b = new THREE.Box3().setFromObject(h, true), view = h.userData.view as number, x = front(b, view) + (view === 3 ? 0.01 : -0.01), at = [0.05, 0.27, 0.5, 0.73, 0.95];
      const grid = at.flatMap((y) => at.map((z) => new THREE.Vector3(x, b.min.y + (b.max.y - b.min.y) * y, b.min.z + (b.max.z - b.min.z) * z)));
      expect(hidden(room, view, h, grid), h.userData.talk).toBe(0);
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

  test('下面那间开着，暗格就在一进门看得见的地方', () => {
    if (!content.places.some((p) => p.over === id && p.open)) return;
    room.scene.updateMatrixWorld(true);
    const h = room.hotspots.find((x) => x.userData.talk === `${id}:hatch`)!, b = new THREE.Box3().setFromObject(h, true); expect(h.userData.view).toBe(0);
    for (const aspect of [0.95, 1.1, 1.6]) for (const x of [b.min.x, b.max.x]) for (const z of [b.min.z, b.max.z]) { const p = onScreen(room, 0, new THREE.Vector3(x, b.max.y, z), aspect); expect(Math.abs(p.x)).toBeLessThan(0.98); expect(p.y).toBeGreaterThan(-0.98); }
    const at = [0.15, 0.5, 0.85], grid = at.flatMap((u) => at.map((v) => new THREE.Vector3(b.min.x + (b.max.x - b.min.x) * u, b.max.y + 0.01, b.min.z + (b.max.z - b.min.z) * v)));
    expect(hidden(room, 0, h, grid)).toBeLessThan(0.2);
  });

  test('地下的房间有梯子和通走廊的门，没有窗', () => {
    const at = (thing: string) => room.hotspots.find((h) => h.userData.talk === `${id}:${thing}`)?.userData.view, leads = JSON.stringify(content.talks[`${id}:door`]);
    if (!below) { expect(leads).toContain('"enter":"shore"'); return; }
    expect(at('ladder')).toBe(2); expect(at('door')).toBe(2); expect(at('window')).toBeUndefined();
    expect(leads).toContain('"enter":"corridor"'); expect(JSON.stringify(content.talks[`${id}:ladder`])).toContain(`"enter":"${place.over}"`);
  });

  test('开了减弱动态效果，时间过去画面不动', () => {
    const pose = () => { const out: number[] = []; room.scene.updateMatrixWorld(true); room.scene.traverse((o) => out.push(...o.matrixWorld.elements)); return out; };
    room.update(1.3, { calm: true, talking: false }); const a = pose();
    for (const t of [3.5, 6.2, 9.1]) { room.update(t, { calm: true, talking: false }); expect(pose(), `${t}`).toEqual(a); }
  });

  test('dispose 释放全部几何体和材质', () => {
    const left = trackDisposals(room.scene);
    room.dispose();
    expect(left()).toEqual([]);
  });
});

test('放映室的海报按实际数量居中', async () => {
  stubDocument();
  const { buildScreeningRoom } = await import('../../src/rooms/screening-room.ts'), one = content.works.find((w) => w.room === 'screening-room')!;
  for (const n of [1, 2, 5]) {
    const r = buildScreeningRoom(Array.from({ length: n }, (_, i) => ({ ...one, id: `film-${i}` }))), z = r.hotspots.filter((h) => h.userData.talk.startsWith('work:')).map((h) => h.position.z);
    expect(z).toHaveLength(n); expect((Math.min(...z) + Math.max(...z)) / 2).toBeCloseTo(0.5);
  }
});

test('空画框跟着论文变少', async () => {
  stubDocument();
  const { buildContemplation } = await import('../../src/rooms/contemplation.ts'), one = { ...content.works[0]!, kind: 'paper' as const, room: 'contemplation', image: undefined, title: { zh: '一篇论文', en: 'A paper' } };
  for (const n of [0, 1, 3, 4]) {
    const r = buildContemplation(Array.from({ length: n }, (_, i) => ({ ...one, id: `paper-${i}` }))), papers = r.hotspots.filter((h) => h.userData.talk.startsWith('work:')); r.scene.updateMatrixWorld(true);
    expect(papers).toHaveLength(n); expect(r.hotspots.filter((h) => h.userData.talk === 'contemplation:frames')).toHaveLength(n < 4 ? 1 : 0);
    for (const [aspect, fov] of [[0.95, 68], [1.1, 58], [1.6, 58]] as const) for (const p of coverCorners(r, 3, aspect, fov)) { expect(Math.abs(p.x)).toBeLessThan(0.98); expect(Math.abs(p.y)).toBeLessThan(0.98); }
    for (const h of papers) { const b = new THREE.Box3().setFromObject(h, true); expect(hidden(r, 3, h, [0.1, 0.5, 0.9].map((k) => new THREE.Vector3(b.max.x + 0.01, b.min.y + (b.max.y - b.min.y) * k, (b.min.z + b.max.z) / 2)))).toBe(0); }
  }
});

test('反问说话时沙子往上走，不说就往下漏；减弱动态效果时停在一半', async () => {
  stubDocument();
  const { buildWhether } = await import('../../src/rooms/whether.ts'), { makeKit } = await import('../../src/rooms/kit.ts');
  const scene = new THREE.Scene(), w = buildWhether(makeKit(scene, 3), scene), run = (from: number, talking: boolean, calm = false) => { for (let i = 1; i <= 60; i++) w.update(from + i / 30, { calm, talking }); return w.sand(); };
  const start = w.sand(), up = run(0, true), down = run(2, false); expect(up).toBeGreaterThan(start); expect(down).toBeLessThan(up); expect(down).toBeGreaterThan(0);
  expect(run(4, true, true)).toBe(0.5);
});

test('电脑一进门就完整入镜，屏幕前没有东西挡着', async () => {
  stubDocument();
  const { buildCompositionRoom } = await import('../../src/rooms/composition-room.ts'), r = buildCompositionRoom([]); r.scene.updateMatrixWorld(true);
  const pc = r.hotspots.find((h) => h.userData.talk === 'composition-room:computer')!, all = new THREE.Box3().setFromObject(pc, true); expect(pc.userData.view).toBe(0);
  for (const aspect of [0.95, 1.1, 1.6]) for (const x of [all.min.x, all.max.x]) for (const y of [all.min.y, all.max.y]) { const p = onScreen(r, 0, new THREE.Vector3(x, y, all.max.z), aspect); expect(Math.abs(p.x)).toBeLessThan(0.9); expect(Math.abs(p.y)).toBeLessThan(0.9); }
  let glass: THREE.Object3D | undefined; pc.traverse((o) => { if (o.userData.part === 'screen') glass = o; });
  const b = new THREE.Box3().setFromObject(glass!, true), at = [0.05, 0.35, 0.65, 0.95];
  expect(hidden(r, 0, pc, at.flatMap((u) => at.map((v) => new THREE.Vector3(b.min.x + (b.max.x - b.min.x) * u, b.min.y + (b.max.y - b.min.y) * v, b.max.z + 0.02))))).toBe(0);
});
test('放曲子时屏幕上的波形和摆杆在动，停了波形就平了；减弱动态效果时都不动', async () => {
  stubDocument();
  const { buildCompositionRoom } = await import('../../src/rooms/composition-room.ts'), r = buildCompositionRoom([]), now = (playing: boolean) => ({ lit: [], bottles: [], holes: [], playing, ready: [] });
  const parts = (name: string) => { const out: THREE.Object3D[] = []; r.scene.traverse((o) => { if (o.userData.part === name) out.push(o); }); return out; };
  const at = (t: number, calm = false) => { r.update(t, { calm, talking: false }); return { wave: parts('wave').map((o) => o.scale.y), arm: parts('arm')[0]!.rotation.z }; };
  const high = (w: number[]) => Math.max(...w), swing = (from: number) => Math.max(...Array.from({ length: 60 }, (_, i) => Math.abs(at(from + i / 10).arm)));
  expect(parts('wave').length).toBeGreaterThan(8); expect(at(1).wave).toEqual(at(2).wave); const quiet = high(at(2).wave), slow = swing(3);
  r.sync!(now(true)); expect(at(11).wave).not.toEqual(at(11.3).wave); expect(high(at(12).wave)).toBeGreaterThan(quiet * 2); expect(swing(13)).toBeGreaterThan(slow * 1.3);
  expect(at(20, true)).toEqual(at(27, true)); r.sync!(now(false)); expect(high(at(28).wave)).toBe(quiet);
});
test('休止说梦话时，摆杆停在正中间', async () => {
  stubDocument();
  const { buildRest } = await import('../../src/rooms/rest.ts'), { makeKit } = await import('../../src/rooms/kit.ts');
  const scene = new THREE.Scene(), rest = buildRest(makeKit(scene, 3), scene); let arm: THREE.Object3D | undefined; scene.traverse((o) => { if (o.userData.part === 'arm') arm = o; });
  for (let i = 0; i < 90; i++) rest.update(i / 30, { calm: false, talking: true }, false); expect(Math.abs(arm!.rotation.z)).toBeLessThan(0.02);
});
test('钥匙拿走以后，第七个键和别的一样平', async () => {
  stubDocument();
  const { buildCompositionRoom } = await import('../../src/rooms/composition-room.ts'), found = { lit: ['composition-room'], bottles: [], holes: [], playing: false, ready: [] };
  const whites = (r: Room) => { const out: THREE.Object3D[] = []; r.scene.traverse((o) => { if (o.userData.part === 'white') out.push(o); }); return out.map((o) => o.position.y); };
  const r = buildCompositionRoom([]), before = whites(r); expect(before.filter((y) => y !== before[0])).toEqual([before[6]]);
  r.sync!(found); expect(new Set(whites(r)).size).toBe(1); expect(new Set(whites(buildCompositionRoom([], found))).size).toBe(1);
});

test('钥匙拿走以后，娃娃坐正了', async () => {
  stubDocument();
  const { buildAnimeRoom } = await import('../../src/rooms/anime-room.ts'), works = content.works.filter((w) => w.room === 'anime-room');
  const lean = (r: Room) => Math.abs(r.hotspots.find((h) => h.userData.talk === 'anime-room:kotori')!.rotation.z), found = { lit: ['anime-room'], bottles: [], holes: [], playing: false, ready: [] };
  const r = buildAnimeRoom(works); expect(lean(r)).toBeGreaterThan(0.08); r.sync!(found); expect(lean(r)).toBe(0); expect(lean(buildAnimeRoom(works, found))).toBe(0);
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
  const r = buildWorkshop(works, { lit: [], bottles: [], holes: [], playing: false, ready: [] });
  expect(bump(r)).toBeGreaterThan(0.015);
  r.sync!({ lit: ['workshop'], bottles: [], holes: [], playing: false, ready: [] }); expect(bump(r)).toBe(0);
  expect(bump(buildWorkshop(works, { lit: ['workshop'], bottles: [], holes: [], playing: false, ready: [] }))).toBe(0);
});

const every = (o: THREE.Object3D, see: (m: THREE.Mesh) => void) => o.traverse((m) => { if (m instanceof THREE.Mesh) see(m); });
test.each(ALL)('%s：每样东西都说得出是什么做的', async (id) => {
  stubDocument(); const room = SCENES[id]!(UNTOUCHED), kinds: string[] = [];
  const thing = (o: THREE.Object3D | null): boolean => !!o && (o.userData.thing === true || thing(o.parent));      // the car, the piano, the headphones and the bird are the same here as in your hands
  every(room.scene, (o) => { for (const m of [o.material].flat() as THREE.Material[]) if (m.visible && !thing(o)) { expect(m.userData.kind, `${o.geometry.type} ${JSON.stringify(o.userData)}`).toBeTruthy(); if ((KINDS as readonly string[]).includes(m.userData.kind)) kinds.push(m.userData.kind); } });
  expect(kinds.filter((k) => k === 'plain').length / kinds.length).toBeLessThanOrEqual(0.3); expect(new Set(kinds).size).toBeGreaterThanOrEqual(5); room.dispose();
});

/** Rooms the low sun comes into, and where in the east wall. */
const SUNNY: Record<string, { hole: [number, number][]; wall: [number, number][] }> = {
  'record-shop': { hole: [[1.65, 0]], wall: [[1.65, 1.6], [1.65, -1.6], [0.35, 0]] },
  bookshop: { hole: [[1.7, -0.78], [1.7, 0], [1.7, 0.78]], wall: [[1.7, 0.39], [1.7, -0.39], [1.7, 1.4], [0.5, 0]] },
  workshop: { hole: [[1.88, -1.08], [1.88, 0], [1.88, 1.08]], wall: [[1.88, 2], [1.88, -2], [0.6, 0], [2.8, 0]] },
};
test.each(Object.keys(SUNNY))('%s：窗光从窗洞进来，落在地板和家具上，不落在封面上', async (id) => {
  stubDocument(); const room = SCENES[id]!(UNTOUCHED); room.scene.updateMatrixWorld(true); const at = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
  const suns: THREE.SpotLight[] = [], casts: THREE.Mesh[] = [], stand: THREE.Mesh[] = []; room.scene.traverse((o) => { if (o instanceof THREE.SpotLight && o.userData.part === 'sun') suns.push(o); });
  every(room.scene, (o) => { if (o.castShadow) casts.push(o); if (o.material instanceof THREE.Material && (KINDS as readonly string[]).includes(o.material.userData.kind)) stand.push(o); });
  expect(suns).toHaveLength(1); const [sun] = suns as [THREE.SpotLight]; expect(sun.castShadow).toBe(true); expect(at(sun).x).toBeGreaterThan(4);
  const axis = at(sun.target).sub(at(sun)).normalize();
  /** Only what throws a shadow counts, and the ray goes from the point to the lamp: the walls are seen from inside only. */
  const lit = (p: THREE.Vector3) => { const d = at(sun).sub(p), way = d.clone().normalize(); return way.clone().negate().dot(axis) > Math.cos(sun.angle) && !new THREE.Raycaster(p, way, 0.02, d.length()).intersectObjects(casts, false).length; };
  let bright = 0; for (let x = -3.3; x < 3.3; x += 0.3) for (let z = -3; z < 3; z += 0.3) { const hit = new THREE.Raycaster(new THREE.Vector3(x, 1.4, z), new THREE.Vector3(0, -1, 0)).intersectObjects(stand, false)[0]; if (hit && lit(hit.point)) bright++; }
  expect(bright).toBeGreaterThanOrEqual(30);
  const { hole, wall } = SUNNY[id]!, X = Math.max(...casts.map((o) => at(o).x).filter((x) => x < 4)), step = (y: number, z: number) => { const p = new THREE.Vector3(X, y, z), d = p.clone().sub(at(sun)).normalize(); return p.addScaledVector(d, 0.35); };
  for (const [y, z] of hole) expect([-0.15, 0.15].some((s) => lit(step(y + s, z + s))), `${y} ${z}`).toBe(true); for (const [y, z] of wall) expect(lit(step(y, z)), `${y} ${z}`).toBe(false);
  for (const h of room.hotspots.filter((x) => x.userData.talk.startsWith('work:'))) every(h, (o) => {
    if (![o.material].flat().some((m) => m.userData.kind === 'print')) return; const b = new THREE.Box3().setFromObject(o, true), x = b.max.x + 0.005;
    for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) expect(lit(new THREE.Vector3(x, b.min.y + (b.max.y - b.min.y) * (0.03 + i * 0.235), b.min.z + (b.max.z - b.min.z) * (0.03 + k * 0.235)))).toBe(false);
  });
  room.dispose();
});

test('架上是唱片：一样高、很薄，不是书', () => {
  stubDocument(); const room = SCENES['record-shop']!(UNTOUCHED), m = new THREE.Matrix4(), size = new THREE.Vector3(), all: THREE.Vector3[] = [];
  room.scene.traverse((o) => { if (o instanceof THREE.InstancedMesh && o.userData.part === 'records') for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); all.push(size.setFromMatrixScale(m).clone()); } });
  expect(all.length).toBeGreaterThan(400); const thin = all.filter((s) => s.x <= 0.013); expect(thin.length / all.length).toBeGreaterThan(0.9); expect(Math.max(...thin.map((s) => s.y)) - Math.min(...thin.map((s) => s.y))).toBeLessThan(0.02); room.dispose();
});

/** Everything under `o` that has this name. */
const named = (o: THREE.Object3D, name: string) => { const out: THREE.Object3D[] = []; o.traverse((x) => { if (x.userData.part === name) out.push(x); }); return out; };
const kindsOf = (o: THREE.Object3D) => { const out: string[] = []; every(o, (m) => { for (const x of [m.material].flat() as THREE.Material[]) out.push(x.userData.kind); }); return out; };
const thingIn = (id: string, talk: string) => { stubDocument(); const room = SCENES[id]!(UNTOUCHED); room.scene.updateMatrixWorld(true); return { room, it: room.hotspots.find((h) => h.userData.talk === `${id}:${talk}`)! }; };

test('书店的绿灯底座上贴着一张小标签', () => {
  const { room, it } = thingIn('bookshop', 'greenlamp'), label = named(it, 'label'); expect(label).toHaveLength(1); expect(kindsOf(label[0]!)).toEqual(['print']);
  const b = new THREE.Box3().setFromObject(label[0]!, true), at = [0.1, 0.5, 0.9].map((k) => new THREE.Vector3(b.min.x - 0.005, (b.min.y + b.max.y) / 2, b.min.z + (b.max.z - b.min.z) * k)); expect(hidden(room, 1, it, at)).toBe(0); room.dispose();
});
test('工作室的绿灯旁边有铅笔标的高度，没有字', () => {
  const { room, it } = thingIn('workshop', 'greenlamp'); expect(named(it, 'mark').length).toBeGreaterThan(0); expect(kindsOf(it)).not.toContain('print'); room.dispose();
});
test('放映室的光从银幕来，四把座椅里只有第三把磨秃了', () => {
  const { room, it } = thingIn('screening-room', 'seats'), light = named(room.scene, 'screen').filter((o): o is THREE.SpotLight => o instanceof THREE.SpotLight); expect(light).toHaveLength(1);
  const at = light[0]!.getWorldPosition(new THREE.Vector3()), to = light[0]!.target.getWorldPosition(new THREE.Vector3()); expect(light[0]!.castShadow).toBe(true); expect(light[0]!.shadow.autoUpdate).toBe(false); expect(at.z).toBeLessThan(-2); expect(to.z).toBeGreaterThan(at.z + 1); expect(light[0]!.color.b).toBeGreaterThan(light[0]!.color.r);
  const seats = named(it, 'seat'); expect(seats).toHaveLength(4); expect(seats.map((s) => named(s, 'bald').length > 0)).toEqual([false, false, true, false]); room.dispose();
});

const cast = (r: Room) => { const out: THREE.SpotLight[] = []; r.scene.traverse((o) => { if (o instanceof THREE.SpotLight && o.castShadow) out.push(o); }); return out; };
const sky = (r: Room) => { let h: THREE.HemisphereLight | undefined; r.scene.traverse((o) => { if (o instanceof THREE.HemisphereLight) h = o; }); return h!.intensity; };
const place = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

test('游戏厅的霓虹在墙上和地毯上都有光晕，两台机器高矮不同', () => {
  const { room, it } = thingIn('arcade', 'cabinets'), halo = named(room.scene, 'halo') as THREE.Mesh[]; for (const h of halo) { expect(kindsOf(h)).toEqual(['glint']); expect(h.castShadow).toBe(false); }
  /** Which ways the halos face. */
  const ways = halo.flatMap((h) => { const n = h.geometry.attributes.normal!, m = new THREE.Matrix3().getNormalMatrix(h.matrixWorld); return Array.from({ length: n.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(n, i).applyMatrix3(m).normalize().y); });
  expect(ways.some((y) => y > 0.9)).toBe(true); expect(ways.some((y) => Math.abs(y) < 0.1)).toBe(true);
  const tall = named(it, 'machine').map((m) => new THREE.Box3().setFromObject(m, true).max.y); expect(tall).toHaveLength(2); expect(Math.abs(tall[0]! - tall[1]!)).toBeGreaterThan(0.12); room.dispose();
});
test('沉思阁的灯有玻璃罩和火苗；只有一把椅子，木头的，坐垫和靠垫是布的', () => {
  const { room, it } = thingIn('contemplation', 'candle'), flame = named(it, 'flame'); expect(flame.length).toBeGreaterThan(0); expect(named(it, 'chimney')).toHaveLength(1); expect(flame.every((f) => new THREE.Box3().setFromObject(named(it, 'chimney')[0]!, true).containsPoint(new THREE.Box3().setFromObject(f, true).getCenter(new THREE.Vector3())))).toBe(true);
  const at = (t: number, calm: boolean) => { room.update(t, { calm, talking: false }); room.scene.updateMatrixWorld(true); return flame.map((f) => f.matrixWorld.toArray()); }; expect(at(1.3, false)).not.toEqual(at(2.1, false)); expect(at(3, true)).toEqual(at(9, true));
  const chair = room.hotspots.find((h) => h.userData.talk === 'contemplation:chair')!, kinds = kindsOf(chair); expect(kinds).toContain('wood'); const soft: THREE.Mesh[] = []; every(chair, (o) => { if ((o.material as THREE.Material).userData.kind === 'cloth') soft.push(o); }); expect(soft.length).toBeGreaterThan(0); expect(soft.every((o) => o.userData.part === 'cushion')).toBe(true); room.dispose();
});
test('动漫房有电视的蓝光和透写台的白光，别处暗下来', () => {
  const { room } = thingIn('anime-room', 'tv'), one = (part: string) => { const l = named(room.scene, part).filter((o): o is THREE.PointLight | THREE.SpotLight => o instanceof THREE.Light); expect(l, part).toHaveLength(1); return l[0]!; };
  const tv = one('tv'), box = one('lightbox'); expect(tv.color.b).toBeGreaterThan(tv.color.r * 1.25); expect(Math.min(box.color.r, box.color.g, box.color.b) / Math.max(box.color.r, box.color.g, box.color.b)).toBeGreaterThan(0.6); expect(sky(room)).toBeLessThanOrEqual(0.9); room.dispose();
});
test('编曲间的主角是屏幕的紫光，投影子；吊灯弱下去，还有人碰的地方没有灰', () => {
  const { room, it } = thingIn('composition-room', 'computer'), [light, ...more] = cast(room); expect(more).toHaveLength(0); expect(light!.userData.part).toBe('glow'); expect(light!.color.b).toBeGreaterThan(light!.color.g * 1.2); expect(place(light!).distanceTo(new THREE.Box3().setFromObject(it, true).getCenter(new THREE.Vector3()))).toBeLessThan(1);
  const lamp = named(room.scene, 'moving')[0] as THREE.PointLight; expect(lamp.intensity).toBeLessThanOrEqual(8); expect(sky(room)).toBeLessThanOrEqual(0.9);
  const greys = named(room.scene, 'dust'); expect(greys.length).toBeGreaterThan(0); room.dispose();
});

test('走廊两盏灯各投各的影子，中间是暗的', () => {
  const { room } = thingIn('corridor', 'aft'), over: THREE.Light[] = []; room.scene.traverse((o) => { if (o instanceof THREE.Light && o.castShadow) over.push(o); });
  const z = over.map((l) => place(l).z).sort((a, b) => a - b); expect(z).toHaveLength(2); expect(z[0]).toBeLessThan(-1.5); expect(z[1]).toBeGreaterThan(1.5); expect(sky(room)).toBeLessThanOrEqual(0.7); room.dispose();
});
test('走廊的扶栏在每扇房门旁边磨出了木头', () => {
  const { room } = thingIn('corridor', 'aft'), bare = named(room.scene, 'bare').map((o) => new THREE.Box3().setFromObject(o, true).getCenter(new THREE.Vector3()));
  for (const h of room.hotspots.filter((x) => x.userData.talk.startsWith('place:'))) { const at = place(h); expect(bare.filter((p) => Math.sign(p.x) === Math.sign(at.x) && Math.abs(p.z - at.z) < 1.2).length, h.userData.talk).toBeGreaterThan(0); } room.dispose();
});
test('动力室两个主角：炉火，和沙格里漏下来的冷光', () => {
  const { room, it } = thingIn('aft', 'chute'), [cold, ...more] = cast(room); expect(more).toHaveLength(0); expect(cold!.userData.part).toBe('grille'); expect(cold!.color.b).toBeGreaterThan(cold!.color.r); const g = new THREE.Box3().setFromObject(it, true).getCenter(new THREE.Vector3()), p = place(cold!); expect(Math.hypot(p.x - g.x, p.z - g.z)).toBeLessThan(1.6);
  const warm: THREE.PointLight[] = []; room.scene.traverse((o) => { if (o instanceof THREE.PointLight && o.intensity > 0) warm.push(o); }); const fire = named(room.scene, 'fire').find((o): o is THREE.PointLight => o instanceof THREE.PointLight)!; expect(Math.max(...warm.map((l) => l.intensity))).toBe(fire.intensity); expect(sky(room)).toBeLessThanOrEqual(0.7); room.dispose();
});
test('船长室的夕阳从西窗进来，落在地板和西边的柜子上', () => {
  const { room } = thingIn('fore', 'helm'), [sun, ...more] = cast(room); expect(more).toHaveLength(0); expect(sun!.userData.part).toBe('sun'); expect(place(sun!).x).toBeLessThan(-3); expect(sun!.color.r).toBeGreaterThan(sun!.color.b * 1.5); expect(sky(room)).toBeLessThanOrEqual(0.9);
  const casts: THREE.Mesh[] = [], stand: THREE.Mesh[] = [], axis = place(sun!.target).sub(place(sun!)).normalize(); every(room.scene, (o) => { if (o.castShadow) casts.push(o); if (o.material instanceof THREE.Material && (KINDS as readonly string[]).includes(o.material.userData.kind)) stand.push(o); });
  const lit = (p: THREE.Vector3) => { const d = place(sun!).sub(p), way = d.clone().normalize(); return way.clone().negate().dot(axis) > Math.cos(sun!.angle) && !new THREE.Raycaster(p, way, 0.02, d.length()).intersectObjects(casts, false).length; };
  let bright = 0, dark = 0; for (let x = -2.6; x < 2.4; x += 0.15) for (let z = -2.2; z < 2.2; z += 0.15) { const hit = new THREE.Raycaster(new THREE.Vector3(x, 1.5, z), new THREE.Vector3(0, -1, 0)).intersectObjects(stand, false)[0]; if (hit) if (lit(hit.point)) bright++; else dark++; }
  expect(bright).toBeGreaterThanOrEqual(30); expect(dark).toBeGreaterThan(bright); room.dispose();
});
