// Where you wake: the island's south edge, facing open water. The island itself is behind you.
import * as THREE from 'three';
import { dressing } from './dressing.ts';
import { buildBeach, buildGrowth, buildHill, buildPaths, buildShelf, ground } from './ground.ts';
import { makeKit } from './kit.ts';
import { SUN_LIGHT } from './sky.ts';
import { LEVEL, sand, wet } from './water.ts';
import type { Outside, Room } from './types.ts';

/** Whose lamp is whose, in the order of places.yaml. */
export const LAMPS = ['record-shop', 'bookshop', 'screening-room', 'workshop'];

const SEA = 0, ISLAND = 1;
/** Laid out as on the map: north is +z here, and west is on your left as you face it. `post`: which side the lamp stands, 1 = west. */
const HOMES = [
  { id: 'record-shop', x: 3.1, z: 18.5, w: 2.7, h: 1.9, post: -1 },
  { id: 'bookshop', x: -3.2, z: 17.2, w: 2.3, h: 2.5, post: -1 },
  { id: 'screening-room', x: 4.7, z: 11.6, w: 3.2, h: 2, post: 1 },
  { id: 'workshop', x: -4.6, z: 10.6, w: 2.7, h: 1.8, post: -1 },
] as const;
export function buildShore({ lit, bottles }: Outside): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c1a20');
  const kit = makeKit(scene, 23);
  const { mat, add, box, cyl, ball, rod, hotspot, texture, strokes, rnd, pick } = kit;

  const sea = kit.openSea({ astern: -1, level: LEVEL, coast: true });
  const water = hotspot('shore:sea', SEA, [0, -7.4, -15.9]);
  water.add(new THREE.Mesh(new THREE.PlaneGeometry(72, 18), new THREE.MeshBasicMaterial({ visible: false })));

  // The shelf: big slabs with a dead straight edge towards the water
  const rocks = hotspot('shore:rocks', SEA, [0, 0, 0]); buildShelf(kit, rocks);

  // One small patch of sand between the shelf and the water, and what the sea has left on it
  const beach = hotspot('shore:bottles', SEA, [0, 0, 0]);
  const shore = buildBeach(kit, beach).userData.uniforms as { uDirt: { value: THREE.Vector3 } };

  const cork = mat('#9a6b3f'), paper = mat('#efe2bd'), soot = mat('#1b1817');
  const glow = kit.glow({ color: '#ffd592', emissive: '#ffb347', emissiveIntensity: 2.6 });
  const outline = [[0, 0], [0.092, 0.004], [0.1, 0.03], [0.1, 0.32], [0.086, 0.38], [0.04, 0.44], [0.034, 0.47], [0.034, 0.55], [0.045, 0.555], [0.045, 0.585]].map(([x, y]) => new THREE.Vector2(x, y));
  /** x, z, which way it points, how far it leans over (0 = upright), its glass, and whether its mouth is blackened. */
  const heap = ([
    [-0.75, -4.2, 0.7, 0.5, '#4d8a5e', false], [0.75, -4.75, 1.1, 1.5, '#8a5526', true], [-1.95, -4.9, 0, 0.06, '#7fa9a0', false],
    [1.75, -4.15, -0.6, 0.62, '#7fa9a0', false], [-0.35, -5.7, 2.4, 1.5, '#4d8a5e', true], [-2.05, -3.75, -1.2, 1.5, '#8a5526', false],
  ] as const).map(([x, z, turn, lean, tint, burnt]) => {
    const g = new THREE.Group(), glass = kit.stuff('glass', tint, { transparent: true, opacity: 0.74, side: THREE.DoubleSide });
    g.position.set(x, sand(x, z) + (lean > 1 ? 0.1 : -0.06), z); g.rotation.set(0, turn, lean, 'YXZ'); g.scale.setScalar(1.25); beach.add(g);
    add(g, new THREE.LatheGeometry(outline, 20), glass, 0, 0, 0);
    const scroll = cyl(g, 0.045, 0.045, 0.26, paper, 0, 0.17, 0, 14), light = new THREE.Group();
    cyl(g, 0.036, 0.03, 0.09, burnt ? soot : cork, 0, 0.6, 0, 12);
    if (burnt) cyl(g, 0.047, 0.043, 0.09, soot, 0, 0.51, 0, 16).userData.part = 'soot';
    cyl(light, 0.05, 0.05, 0.035, glow, 0, 0.45, 0, 14).castShadow = false; ball(light, 0.062, glow, 0, 0.4, 0).castShadow = false;
    g.add(light); g.userData = { bottle: true };
    return { g, sealed: [scroll, light] };
  });
  const lay = (all: boolean[]) => heap.forEach(({ g, sealed }, i) => {
    g.visible = i < all.length; g.userData.unread = all[i] ?? false;
    for (const o of sealed) o.visible = all[i] ?? false;
  });
  lay(bottles);

  // The island: a grassy rise with four houses on it
  buildHill(kit, HOMES);

  const roof = mat('#5b3b35'), slate = mat('#3b4a50'), door = mat('#3a2a26'), post = mat('#1a2529'), dim = mat('#8fa39c', { roughness: 0.4 });
  const pane = mat('#22343a', { roughness: 0.35 });
  const flame = (k: number) => kit.glow({ color: '#ffbf6b', emissive: '#ffa034', emissiveIntensity: k });
  const walls: Record<string, string> = { 'record-shop': '#5f7f78', bookshop: '#a08d6c', 'screening-room': '#7a5450', workshop: '#8c9088' };
  const lamps: THREE.Group[] = [];
  for (const { id, x, z, w, h, post: hand } of HOMES) {
    const g = hotspot(`place:${id}`, ISLAND, [x, ground(x, z) - 0.12, z], Math.atan2(x, z) * 0.7), stand = new THREE.Group(), on = lit.includes(id), glass = on ? flame(1.5) : pane, d = 2.2, front = -d / 2;
    g.userData.way = { kind: 'door' };
    g.userData.home = id; stand.position.copy(g.position); stand.rotation.copy(g.rotation); lamps.push(stand);
    const wall = mat('#ffffff', { map: texture(256, 256, strokes(walls[id]!, ['#c2b79a', '#3f5254', walls[id]!], 60, 90)) });
    box(g, w, h, d, wall, 0, h / 2, 0);
    const gable = (rise: number, m: THREE.Material) => {
      const half = w / 2 + 0.2, shape = new THREE.Shape([[-half, 0], [half, 0], [0, rise]].map(([a, b]) => new THREE.Vector2(a, b)));
      add(g, new THREE.ExtrudeGeometry(shape, { depth: d + 0.4, bevelEnabled: false }), m, 0, h, front - 0.2);
    };
    const opening = (ox: number, oy: number, ow: number, oh: number) => { box(g, ow + 0.14, oh + 0.14, 0.05, door, ox, oy, front - 0.02); box(g, ow, oh, 0.06, glass, ox, oy, front - 0.03); };
    let doorX = 0;
    if (id === 'record-shop') {                                    // a round window, like the one inside
      gable(1, roof); doorX = -0.65;
      const ring = add(g, new THREE.TorusGeometry(0.42, 0.07, 10, 32), post, 0.6, 1.1, front - 0.03); ring.castShadow = false;
      add(g, new THREE.CircleGeometry(0.4, 28), glass, 0.6, 1.1, front - 0.02, Math.PI);
    } else if (id === 'bookshop') {                                // tall and narrow, windows like spines
      gable(1.35, slate); doorX = 0.55;
      for (const ox of [-0.75, -0.4, -0.05]) opening(ox, 1.25, 0.17, 1.1);
    } else if (id === 'screening-room') {                          // no windows, a board above the door
      box(g, w + 0.24, 0.2, d + 0.24, slate, 0, h + 0.08, 0);
      box(g, 1.9, 0.42, 0.28, on ? flame(1.1) : mat('#c9bfa0'), 0, h - 0.1, front - 0.14);
    } else {                                                       // one big window and a chimney
      gable(0.7, roof); doorX = 0.75;
      for (const ox of [-0.95, -0.5, -0.05]) opening(ox, 1.05, 0.32, 0.8);
      cyl(g, 0.12, 0.15, 1.1, post, 0.8, h + 0.75, 0.3, 12);
    }
    box(g, 0.72, 1.4, 0.08, door, doorX, 0.72, front - 0.03);
    ball(g, 0.045, dim, doorX + 0.24, 0.72, front - 0.09);
    const lampX = hand * (w / 2 + 0.45), lampZ = front - 0.35;
    cyl(stand, 0.035, 0.05, 2, post, lampX, 1, lampZ, 8);
    const lamp = ball(stand, 0.19, on ? flame(3) : dim, lampX, 2.12, lampZ);
    lamp.castShadow = false;
    if (!on) continue;
    lamp.userData.glow = id;
    const light = new THREE.PointLight('#ffb25e', 16, 7, 1.5); light.position.set(lampX, 2, lampZ - 0.5); stand.add(light);
  }
  hotspot('shore:lamps', ISLAND, [0, 0, 0]).add(...lamps);

  // One path from the shelf, soon four
  buildPaths(kit, hotspot('shore:path', ISLAND, [0, 0, 0]), HOMES);
  // Right at the front the ground swells up: something round lies under the grass, kerbed with stone
  const bow = hotspot('shore:bow', ISLAND, [0.1, ground(0.1, 21.4) - 0.25, 21.4]), turf = kit.stuff('grass', '#6b7d50', { stain: '#2c3a2c' }), stone = ['#6c7672', '#5a676b', '#7b7f73'].map((c) => kit.stuff('stone', c, { under: '#8f8d7a', stain: '#26302f', worn: 0.5 }));
  const swell = add(bow, new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), turf, 0, 0, 0); swell.scale.set(2.5, 1.45, 1.9);
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI + (i / 14) * Math.PI;                       // the side towards the shore
    const s = box(bow, 0.5, 0.34, 0.3, pick(stone), Math.cos(a) * 2.56, 0.26 + rnd() * 0.04, Math.sin(a) * 1.96, -a + Math.PI / 2); s.rotation.x = 0;
  }
  // What grows here, and what somebody put up
  buildGrowth(kit, HOMES);
  const d = dressing(kit), on = (x: number, z: number, yaw = 0) => d.spot(x, ground(x, z) - 0.03, z, yaw), bark = d.paint('wood', '#4f3f33', { worn: 0.6, foot: 0.2 }), plank = d.paint('wood', '#93826a', { worn: 0.7, under: '#b9ad97', stain: '#4a3a2c' });
  for (const [x0, z0, x1, z1] of [[-8.2, 7.6, -3.2, 6.5], [3.0, 6.7, 8.4, 8.2]] as const) {   // two runs of fence, neither of which keeps anything in
    const n = 6; for (let i = 0; i <= n; i++) { const k = i / n, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k, g = on(x, z); box(g, 0.09, 0.82, 0.09, plank, 0, 0.36, 0).rotation.z = (i % 3 - 1) * 0.05; if (i < n) for (const y of [0.34, 0.62]) { const xx = x0 + (x1 - x0) * (i + 1) / n, zz = z0 + (z1 - z0) * (i + 1) / n; rod(d.root, [x, ground(x, z) + y, z], [xx, ground(xx, zz) + y - (i === 3 && y > 0.5 ? 0.3 : 0), zz], 0.03, plank); } }
  }
  { const g = on(-1.35, 6.2, 0.35); rod(g, [0, 0, 0], [0.03, 1.35, 0], 0.045, plank); for (const [y, a, w] of [[1.2, 0.5, 0.75], [0.98, -0.45, 0.68], [0.76, 0.2, 0.6]] as const) { const b = new THREE.Group(); b.position.set(0.02, y, -0.05); b.rotation.y = a; g.add(b); box(b, w, 0.15, 0.03, plank, w * 0.2 * Math.sign(a), 0, 0); } }   // a signpost: the words have worn off
  { const g = on(1.5, 8.9, 0.5); box(g, 1.2, 0.05, 0.34, plank, 0, 0.42, 0); for (const s of [-1, 1]) box(g, 0.08, 0.42, 0.3, plank, s * 0.45, 0.2, 0); }                                           // a bench facing the water
  // Down by the water: a post with a rope round it and nothing on the end, a log, some shells
  { const g = d.spot(3.15, 0, -1.9), rope = d.paint('cloth', '#c2a97a'); cyl(g, 0.13, 0.15, 0.62, bark, 0, 0.3, 0, 18); cyl(g, 0.17, 0.17, 0.07, bark, 0, 0.62, 0, 18); for (let i = 0; i < 4; i++) add(g, new THREE.TorusGeometry(0.155, 0.022, 8, 28), rope, 0, 0.26 + i * 0.042, 0).rotation.x = Math.PI / 2 + 0.04 * (i % 2 ? 1 : -1); for (let i = 0; i < 3; i++) add(g, new THREE.TorusGeometry(0.2 - i * 0.045, 0.022, 8, 30), rope, -0.42, 0.03 + i * 0.03, 0.12).rotation.x = Math.PI / 2; }
  { const g = d.spot(-3.0, sand(-3.0, -3.35) + 0.08, -3.35, 0.5), log = d.paint('wood', '#a5937a', { worn: 0.8, under: '#c9bca4' }); rod(g, [-0.75, 0, 0], [0.75, 0.05, 0], 0.11, log, 0.075); rod(g, [0.2, 0.05, 0], [0.5, 0.36, 0.12], 0.035, log, 0.015); rod(g, [-0.2, 0.04, 0], [-0.32, 0.3, -0.16], 0.03, log, 0.012); }
  for (let i = 0; i < 12; i++) { const x = -2.6 + rnd() * 4.8, z = -3.0 - rnd() * 1.6, g = d.spot(x, sand(x, z) - 0.005, z, rnd() * 6), s = add(g, new THREE.ConeGeometry(0.05, 0.07, 9, 1), d.paint('plain', ['#efe2cc', '#e2b9a0', '#cfd4cc'][i % 3]!), 0, 0.03, 0); s.scale.z = 0.45; s.rotation.x = -1.2; }
  d.done();

  scene.add(new THREE.HemisphereLight('#8fb0bd', '#2c2a2c', 1.6));
  const sun = new THREE.DirectionalLight('#ff9f63', 3.2);
  sun.position.copy(SUN_LIGHT).add(new THREE.Vector3(0, 0, 6)); sun.target.position.set(0, 0, 6);
  kit.still(sun, { size: 2048 }); sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 40 });
  scene.add(sun, sun.target);

  kit.fill('outdoors');
  return {
    scene, hotspots: kit.hotspots,
    views: [{ name: 'sea', yaw: 0, eye: [0, 1.6, 1.5] }, { name: 'island', yaw: Math.PI, eye: [0, 1.6, -0.6] }],
    update(t, { calm, spare }) { const s = calm ? 0 : t; sea.update(s, spare); shore.uDirt.value.y = wet(s); },
    sync(now) { lay(now.bottles); kit.redraw(); },
    where: 'outdoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
