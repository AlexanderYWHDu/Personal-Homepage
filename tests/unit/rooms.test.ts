import * as THREE from 'three';
import { beforeAll, describe, expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Work } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';
import type { Room } from '../../src/rooms/types.ts';
import { hidden, onScreen, stubDocument, trackDisposals, written } from './scene.ts';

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
