// Where you wake: the island's south edge, facing open water. The island itself is behind you.
import * as THREE from 'three';
import { dressing } from './dressing.ts';
import { makeKit } from './kit.ts';
import { SUN } from './sea.ts';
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
const FOOT = 4.3;                                                 // where the shelf ends and the ground begins

/** Height of the ground: a gentle rise to the north, falling into the water on both sides. */
function ground(x: number, z: number): number {
  const s = Math.min(1, Math.max(0, (z - FOOT) / 17)), side = Math.max(0, Math.abs(x) - 8.6 + s * 1.6);
  return s * s * (3 - 2 * s) * 1.9 + Math.min(1, s * 6) * (Math.sin(x * 0.9 + z * 0.4) * 0.09 + Math.sin(z * 0.8 - x * 0.3) * 0.07)
    - Math.min(4, side * side * 0.5) - Math.max(0, z - 23) ** 2 * 0.25;
}

export function buildShore({ lit, bottles }: Outside): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c1a20');
  const kit = makeKit(scene, 23);
  const { mat, add, box, cyl, ball, rod, hotspot, texture, strokes, rnd, pick } = kit;

  const sea = kit.openSea();
  const water = hotspot('shore:sea', SEA, [0, -7.4, -15.9]);
  water.add(new THREE.Mesh(new THREE.PlaneGeometry(72, 18), new THREE.MeshBasicMaterial({ visible: false })));

  // The shelf: big slabs with a dead straight edge towards the water
  const rocks = hotspot('shore:rocks', SEA, [0, 0, 0]);
  const stone = ['#5d6a68', '#4d5b5c', '#6d7369', '#465457'].map((c, i) =>
    mat('#ffffff', { map: texture(512, 512, strokes(c, ['#7d8478', '#39484b', '#8c8a76', '#2f3e43'], 260, 170), [1 + i * 0.2, 1]) }));
  const EDGE = -2.6;
  for (let row = 0; row < 4; row++) {
    for (let x = -9 - row * 0.7; x < 9;) {
      const w = 1.6 + rnd() * 1.9, d = 1.75;
      box(rocks, w - 0.035, 0.5, d - 0.035, pick(stone), x + w / 2, -0.26 + rnd() * 0.05, EDGE + d * (row + 0.5));
      x += w;
    }
  }
  box(rocks, 20, 3, 0.4, stone[3]!, 0, -1.72, EDGE + 0.25);
  for (let i = 0; i < 16; i++) {                                 // loose stones the water left behind
    const s = ball(rocks, 0.05 + rnd() * 0.1, pick(stone), (rnd() - 0.5) * 7, 0.03, EDGE + 0.3 + rnd() * 2.4);
    s.scale.set(1.3, 0.6, 1); s.rotation.y = rnd() * 3;
  }

  // One small patch of sand between the shelf and the water, and what the sea has left on it
  const beach = hotspot('shore:bottles', SEA, [0, 0, 0]);
  const patch = (grow: number, tint: [string, string[]], y: number) => {
    const edge = new THREE.Shape(), N = 40;
    for (let i = 0; i <= N; i++) {                                // straight along the shelf, ragged towards the sea
      const k = i / N, x = -3.7 - grow + k * (6.7 + grow * 2);
      const far = (1.9 + 2.6 * Math.sin(Math.PI * Math.min(1, k * 1.04)) ** 0.7) + Math.sin(k * 19) * 0.16 + Math.sin(k * 43 + 1) * 0.07 + grow;
      if (!i) edge.moveTo(x, -EDGE - 0.1);
      edge.lineTo(x, -EDGE + (k === 0 || k === 1 ? 0 : far));
    }
    edge.lineTo(3 + grow, -EDGE - 0.1);
    const g = new THREE.ShapeGeometry(edge), at = g.attributes.position!, uv = g.attributes.uv!;
    for (let i = 0; i < at.count; i++) { uv.setXY(i, at.getX(i) / 4, at.getY(i) / 4); at.setZ(i, y - Math.max(0, at.getY(i) + EDGE) * 0.05); }
    const map = texture(512, 512, strokes(tint[0], tint[1], 300, 130), [1, 1]);
    const m = add(beach, g, mat('#ffffff', { map, side: THREE.DoubleSide }), 0, 0, 0); m.rotation.x = -Math.PI / 2; m.castShadow = false;
  };
  patch(0.42, ['#6d6350', ['#7d7059', '#4f4d45', '#8a7a5e', '#3f4844']], -0.13);
  patch(0, ['#c9ae7c', ['#dcc491', '#b0925f', '#e6d2a2', '#a98f66']], -0.1);

  const cork = mat('#9a6b3f'), paper = mat('#efe2bd'), soot = mat('#1b1817');
  const glow = kit.glow({ color: '#ffd592', emissive: '#ffb347', emissiveIntensity: 2.6 });
  const outline = [[0, 0], [0.092, 0.004], [0.1, 0.03], [0.1, 0.32], [0.086, 0.38], [0.04, 0.44], [0.034, 0.47], [0.034, 0.55], [0.045, 0.555], [0.045, 0.585]].map(([x, y]) => new THREE.Vector2(x, y));
  /** x, z, which way it points, how far it leans over (0 = upright), its glass, and whether its mouth is blackened. */
  const heap = ([
    [-0.75, -4.2, 0.7, 0.5, '#4d8a5e', false], [0.75, -4.75, 1.1, 1.5, '#8a5526', true], [-1.95, -4.9, 0, 0.06, '#7fa9a0', false],
    [1.75, -4.15, -0.6, 0.62, '#7fa9a0', false], [-0.35, -5.7, 2.4, 1.5, '#4d8a5e', true], [-2.05, -3.75, -1.2, 1.5, '#8a5526', false],
  ] as const).map(([x, z, turn, lean, tint, burnt]) => {
    const g = new THREE.Group(), glass = mat(tint, { transparent: true, opacity: 0.72, roughness: 0.18, side: THREE.DoubleSide });
    g.position.set(x, lean > 1 ? -0.05 : -0.2, z); g.rotation.set(0, turn, lean, 'YXZ'); g.scale.setScalar(1.25); beach.add(g);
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
  const grass = mat('#ffffff', { map: texture(1024, 1024, strokes('#4c6450', ['#5f7a58', '#3a5148', '#7b8258', '#33483f', '#8a8a5c'], 900, 120), [2, 2]) });
  const hill = add(scene, new THREE.PlaneGeometry(36, 26, 90, 65), grass, 0, 0, FOOT + 12.9);
  const p = hill.geometry.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getY(i);
    p.setXYZ(i, x, ground(-x, z + FOOT + 12.9), z);               // turned over below, so the upper side faces up
  }
  hill.geometry.scale(-1, 1, 1); hill.geometry.computeVertexNormals();
  (grass as THREE.MeshStandardMaterial).side = THREE.DoubleSide;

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
  const paths = hotspot('shore:path', ISLAND, [0, 0, 0]), dirt = mat('#a48e6a', { side: THREE.DoubleSide });
  for (const { x, z } of HOMES) {
    const end = z - 1.3, at = (k: number) => new THREE.QuadraticBezierCurve(new THREE.Vector2(0, FOOT - 0.1), new THREE.Vector2(x * 0.12, FOOT + (end - FOOT) * 0.6), new THREE.Vector2(x, end)).getPoint(k);
    const corners: number[] = [], faces: number[] = [], N = 60;
    for (let i = 0; i <= N; i++) {
      const c = at(i / N), a = at(Math.max(0, i / N - 0.01)), b = at(Math.min(1, i / N + 0.01)), len = a.distanceTo(b), half = 0.42 - 0.1 * i / N;
      for (const side of [-1, 1]) {
        const px = c.x + side * half * (b.y - a.y) / len, pz = c.y - side * half * (b.x - a.x) / len;
        corners.push(px, Math.max(0.03, ground(px, pz) + 0.05), pz);
      }
      if (i < N) faces.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const strip = new THREE.BufferGeometry();
    strip.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3)); strip.setIndex(faces); strip.computeVertexNormals();
    add(paths, strip, dirt, 0, 0, 0).castShadow = false;
  }
  // Right at the front the ground swells up: something round lies under the grass, kerbed with stone
  const bow = hotspot('shore:bow', ISLAND, [0.1, ground(0.1, 21.4) - 0.25, 21.4]), turf = mat('#ffffff', { map: texture(512, 512, strokes('#5d7450', ['#748a5e', '#4b6248', '#8e9462', '#435a47'], 300, 60), [2, 1]) });
  const swell = add(bow, new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), turf, 0, 0, 0); swell.scale.set(2.5, 1.45, 1.9);
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI + (i / 14) * Math.PI;                       // the side towards the shore
    const s = box(bow, 0.5, 0.34, 0.3, pick(stone), Math.cos(a) * 2.56, 0.26 + rnd() * 0.04, Math.sin(a) * 1.96, -a + Math.PI / 2); s.rotation.x = 0;
  }
  const bush = mat('#35503f');
  for (const [x, z, r] of [[7, 7.6, 0.5], [-7, 7.2, 0.42], [6.4, 15, 0.6], [-6.8, 14, 0.55], [0.4, 14.8, 0.34], [-7.4, 9.4, 0.34], [7.6, 9.6, 0.36], [3.6, 21.2, 0.5]] as const)
    for (let i = 0; i < 4; i++) ball(scene, r * (0.6 + rnd() * 0.5), bush, x + (rnd() - 0.5) * r * 2, ground(x, z) + r * 0.3, z + (rnd() - 0.5) * r).scale.y = 0.75;

  // What grows here, and what somebody put up. Everything that stands leans away from the sea
  const d = dressing(kit), on = (x: number, z: number, yaw = 0) => d.spot(x, ground(x, z) - 0.03, z, yaw), bark = d.paint('plain', '#4a382e'), needles = [d.paint('plain', '#2f4d40'), d.paint('plain', '#3c5c46'), d.paint('plain', '#26413a')], plank = d.paint('plain', '#8a7558'), bloom = ['#e6b84f', '#d9705a', '#e8dcc0', '#b98ac0'];
  for (const [x, z, s] of [[8.3, 14.6, 1.25], [-8.0, 12.6, 1.1], [6.6, 20.5, 1.45], [-6.6, 20.2, 1.3], [0.9, 23.6, 1.2], [-1.2, 23.9, 1.05], [8.6, 9.2, 0.9]] as const) {
    const g = on(x, z, x); g.scale.setScalar(s); rod(g, [0, 0, 0], [0.12, 2.3, 0.2], 0.1, bark, 0.03);
    for (let i = 0; i < 5; i++) { const c = add(g, new THREE.ConeGeometry(0.85 - i * 0.14, 0.75, 9, 1), needles[i % 3]!, 0.03 + i * 0.03, 0.85 + i * 0.4, 0.06 + i * 0.045, i); c.rotation.x = 0.1; }
  }
  const tuft = (x: number, z: number, s: number, m: THREE.Material) => { const g = on(x, z, rnd() * 6); for (let i = 0; i < 7; i++) { const a = i * 0.9; add(g, new THREE.ConeGeometry(0.022 * s, 0.34 * s, 4, 1), m, Math.sin(a) * 0.07 * s, 0.15 * s, Math.cos(a) * 0.07 * s, a).rotation.x = 0.35; } };
  const reeds = [d.paint('plain', '#7d8a55'), d.paint('plain', '#98955f'), d.paint('plain', '#5d7450')], clear = (x: number, z: number) => HOMES.every((h) => { const k = (z - FOOT) / (h.z - 1.3 - FOOT); return Math.hypot(x - h.x, z - h.z) > 2.3 && (k < 0 || k > 1.1 || Math.abs(x - (2 * k * (1 - k) * h.x * 0.12 + k * k * h.x)) > 0.75); });
  for (let i = 0; i < 90; i++) { const x = (rnd() - 0.5) * 15, z = FOOT + 0.7 + rnd() * 15; if (clear(x, z)) tuft(x, z, 0.8 + rnd() * 0.7, reeds[i % 3]!); }
  for (let i = 0; i < 34; i++) { const x = (rnd() - 0.5) * 13, z = FOOT + 1 + rnd() * 9; if (!clear(x, z)) continue; const g = on(x, z), h = 0.2 + rnd() * 0.12; rod(g, [0, 0, 0], [0.02, h, 0], 0.008, reeds[2]!); ball(g, 0.045, d.paint('plain', bloom[i % 4]!), 0.02, h, 0); }
  for (let i = 0; i < 14; i++) { const x = (rnd() - 0.5) * 14, z = FOOT + 0.4 + rnd() * 12; if (!clear(x, z)) continue; const s = ball(on(x, z), 0.12 + rnd() * 0.2, d.paint('plain', i % 2 ? '#7d8478' : '#5d6a68'), 0, 0.04, 0); s.scale.set(1.3, 0.65, 1); }
  for (const [x0, z0, x1, z1] of [[-8.2, 7.6, -3.2, 6.5], [3.0, 6.7, 8.4, 8.2]] as const) {   // two runs of fence, neither of which keeps anything in
    const n = 6; for (let i = 0; i <= n; i++) { const k = i / n, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k, g = on(x, z); box(g, 0.09, 0.82, 0.09, plank, 0, 0.36, 0).rotation.z = (i % 3 - 1) * 0.05; if (i < n) for (const y of [0.34, 0.62]) { const xx = x0 + (x1 - x0) * (i + 1) / n, zz = z0 + (z1 - z0) * (i + 1) / n; rod(d.root, [x, ground(x, z) + y, z], [xx, ground(xx, zz) + y - (i === 3 && y > 0.5 ? 0.3 : 0), zz], 0.03, plank); } }
  }
  { const g = on(-1.35, 6.2, 0.35); rod(g, [0, 0, 0], [0.03, 1.35, 0], 0.045, plank); for (const [y, a, w] of [[1.2, 0.5, 0.75], [0.98, -0.45, 0.68], [0.76, 0.2, 0.6]] as const) { const b = new THREE.Group(); b.position.set(0.02, y, -0.05); b.rotation.y = a; g.add(b); box(b, w, 0.15, 0.03, plank, w * 0.2 * Math.sign(a), 0, 0); } }   // a signpost: the words have worn off
  { const g = on(1.5, 8.9, 0.5); box(g, 1.2, 0.05, 0.34, plank, 0, 0.42, 0); for (const s of [-1, 1]) box(g, 0.08, 0.42, 0.3, plank, s * 0.45, 0.2, 0); }                                           // a bench facing the water
  // Down by the water: a post with a rope round it and nothing on the end, a log, some shells
  { const g = d.spot(3.15, 0, -1.9), rope = d.paint('plain', '#c2a97a', { roughness: 1 }); cyl(g, 0.13, 0.15, 0.62, bark, 0, 0.3, 0, 18); cyl(g, 0.17, 0.17, 0.07, bark, 0, 0.62, 0, 18); for (let i = 0; i < 4; i++) add(g, new THREE.TorusGeometry(0.155, 0.022, 8, 28), rope, 0, 0.26 + i * 0.042, 0).rotation.x = Math.PI / 2 + 0.04 * (i % 2 ? 1 : -1); for (let i = 0; i < 3; i++) add(g, new THREE.TorusGeometry(0.2 - i * 0.045, 0.022, 8, 30), rope, -0.42, 0.03 + i * 0.03, 0.12).rotation.x = Math.PI / 2; }
  { const g = d.spot(-3.0, -0.02, -3.35, 0.5), log = d.paint('plain', '#a08e74'); rod(g, [-0.75, 0, 0], [0.75, 0.05, 0], 0.11, log, 0.075); rod(g, [0.2, 0.05, 0], [0.5, 0.36, 0.12], 0.035, log, 0.015); rod(g, [-0.2, 0.04, 0], [-0.32, 0.3, -0.16], 0.03, log, 0.012); }
  for (let i = 0; i < 12; i++) { const g = d.spot(-2.6 + rnd() * 4.8, -0.13 - 0.02, -3.0 - rnd() * 1.6, rnd() * 6), s = add(g, new THREE.ConeGeometry(0.05, 0.07, 9, 1), d.paint('plain', ['#efe2cc', '#e2b9a0', '#cfd4cc'][i % 3]!), 0, 0.03, 0); s.scale.z = 0.45; s.rotation.x = -1.2; }
  d.done();

  scene.add(new THREE.HemisphereLight('#8fb0bd', '#2c2a2c', 1.6));
  const sun = new THREE.DirectionalLight('#ff9f63', 3.2);
  sun.position.copy(SUN).add(new THREE.Vector3(0, 0, 6)); sun.target.position.set(0, 0, 6);
  kit.still(sun, { size: 2048 }); sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 40 });
  scene.add(sun, sun.target);

  kit.fill('outdoors');
  return {
    scene, hotspots: kit.hotspots,
    views: [{ name: 'sea', yaw: 0, eye: [0, 1.6, 1.5] }, { name: 'island', yaw: Math.PI, eye: [0, 1.6, -0.6] }],
    update(t, { calm }) { sea(calm ? 0 : t); },
    sync: (now) => lay(now.bottles),
    where: 'outdoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
