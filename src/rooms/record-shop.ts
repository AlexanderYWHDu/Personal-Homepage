// The record shop: one room, four fixed views. North is the bow, so the west lamp is red and the east one green.
import * as THREE from 'three';
import { grained } from './surface.ts';
import type { Work } from '../content/types.ts';
import { cover } from './covers.ts';
import { PAPERS } from './papers.ts';
import { abstract, dressing, seascape } from './dressing.ts';
import { buildJazzy } from './jazzy.ts';
import { makeKit } from './kit.ts';
import { buildClock, buildDoor, buildHatch, buildShell } from './shell.ts';
import type { Room, View } from './types.ts';

/** Where the hatch is in the floor. */
const HATCH: [number, number] = [0.42, -1.14];
const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 2] },
  { name: 'east', yaw: -Math.PI / 2, eye: [-1.15, 1.6, 0] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.15] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [-0.6, 1.6, 0] },
];
const SHELVES = 3;
const papers = PAPERS['record-shop:west']!;

export function buildRecordShop(works: Work[]): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c1a20');
  const kit = makeKit(scene, 7);
  const { rnd, pick, mat, add, box, cyl, rod, hotspot, texture, strokes, planks, sideLamp, pendant } = kit;

  const wood = mat('#6d4a35'), dark = mat('#2d2a2b'), brass = mat('#b58a45', { roughness: 0.4, metalness: 0.5 });
  const wallMat = mat('#ffffff', { map: texture(1024, 512, strokes('#3f6060', ['#2f4f54', '#4f7069', '#5f7f70', '#2b454b', '#6a6a58'], 900, 190)) });
  const floorMat = mat('#ffffff', { map: texture(1024, 1024, planks, [1.4, 1.4]) });
  const X = 3.6, Z = 3.4, H = 3.1;

  const R = 0.95, WY = 1.65, round = new THREE.Path();
  round.absarc(0, WY, R, 0, Math.PI * 2, true);
  buildShell(kit, { x: X, z: Z, h: H, wall: wallMat, floor: floorMat, ceiling: '#33424a', trim: wood, eastHoles: [round], hatch: HATCH });

  const sea = kit.sea(26, 13, [X + 6, 1.6, 0], -Math.PI / 2);

  const porthole = hotspot('record-shop:window', 1, [X - 0.04, WY, 0], -Math.PI / 2);
  add(porthole, new THREE.TorusGeometry(R + 0.04, 0.09, 12, 48), brass, 0, 0, 0);
  box(porthole, 0.05, R * 2, 0.05, brass, 0, 0, 0); box(porthole, R * 2, 0.05, 0.05, brass, 0, 0, 0);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.283 + 0.4;
    add(porthole, new THREE.SphereGeometry(0.035, 10, 8), brass, Math.cos(a) * (R + 0.04), Math.sin(a) * (R + 0.04), 0.09);
  }
  const hit = new THREE.Mesh(new THREE.CircleGeometry(R, 24), new THREE.MeshBasicMaterial({ visible: false }));
  porthole.add(hit);

  // NORTH: stock shelf, counter, turntable, keeper
  const spineColors = ['#a8492f', '#d8b46a', '#37585c', '#c9c4ae', '#7d8f6b', '#24343c', '#8a5a6a', '#d07f45', '#4f7480'];
  const spines = new THREE.InstancedMesh(grained(new THREE.BoxGeometry(1, 1, 0.3), 'y'), mat('#ffffff'), 900);
  let n = 0; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const shelf = (x0: number, x1: number, y: number, z: number) => {
    box(scene, x1 - x0 + 0.08, 0.05, 0.4, wood, (x0 + x1) / 2, y - 0.025, z);
    box(scene, x1 - x0 + 0.08, 0.03, 0.03, brass, (x0 + x1) / 2, y + 0.09, z + 0.2); // fiddle rail
    for (let x = x0; x < x1 - 0.03 && n < 900;) {
      if (rnd() < 0.03) { x += 0.12; continue; }
      const w = 0.014 + rnd() * 0.026, h = 0.32 + rnd() * 0.035;
      q.setFromEuler(e.set(0, 0, rnd() < 0.06 ? 0.14 : 0));
      m4.compose(new THREE.Vector3(x + w / 2, y + h / 2, z), q, new THREE.Vector3(w, h, 1));
      spines.setMatrixAt(n, m4);
      spines.setColorAt(n++, new THREE.Color(pick(spineColors)));
      x += w + 0.002;
    }
  };
  for (const y of [1.28, 1.74, 2.2]) { shelf(-3.1, -0.95, y, -Z + 0.24); shelf(0.95, 3.1, y, -Z + 0.24); }
  spines.count = n; spines.castShadow = spines.receiveShadow = true; scene.add(spines);

  box(scene, 4.3, 0.95, 0.62, wood, 0, 0.475, -2.1);
  box(scene, 4.5, 0.06, 0.78, mat('#8c6243'), 0, 0.98, -2.1);
  for (let i = -3; i <= 3; i++) box(scene, 0.04, 0.8, 0.02, dark, i * 0.6, 0.48, -1.78);

  const deck = hotspot('record-shop:turntable', 0, [1.15, 1.01, -2.05]);
  box(deck, 0.72, 0.12, 0.52, mat('#40302a'), 0, 0.06, 0);
  const platter = new THREE.Group(); platter.position.set(-0.08, 0.135, 0); deck.add(platter);
  cyl(platter, 0.21, 0.21, 0.02, mat('#15171a', { roughness: 0.35 }), 0, 0, 0, 48);
  cyl(platter, 0.07, 0.07, 0.024, mat('#d8a24a'), 0, 0, 0);
  box(platter, 0.03, 0.026, 0.05, mat('#a03d2c'), 0.04, 0, 0);
  box(deck, 0.018, 0.018, 0.3, brass, 0.2, 0.19, 0.03, 0.45);
  cyl(deck, 0.04, 0.04, 0.09, brass, 0.27, 0.16, -0.12);

  const jazzySpot = hotspot('record-shop:keeper', 0, [-0.78, 0, -1.05], 0.2);
  jazzySpot.scale.setScalar(0.92);
  const jazzy = buildJazzy(kit, jazzySpot);

  buildHatch(kit, hotspot('record-shop:hatch', 0, [HATCH[0], 0, HATCH[1]]), { x: X, z: Z, floor: floorMat }, '#b06cff');

  // WEST: the featured sleeves above browsing bins
  works.filter((w) => w.featured).slice(0, SHELVES).forEach((w, i) => {
    const g = hotspot(`work:${w.id}`, 3, [-X + 0.14, 1.72, 1.05 - i * 1.05], Math.PI / 2);
    cover(kit, g, w, { w: 0.82, h: 0.82 }, papers[i]!, dark).rotation.x = -0.07;
    box(g, 0.96, 0.04, 0.17, wood, 0, -0.44, 0.03);
    box(g, 0.96, 0.05, 0.02, brass, 0, -0.39, 0.12);
  });
  const bins = hotspot('record-shop:bins', 3, [-X + 0.36, 0, 0]);
  for (let i = 0; i < SHELVES; i++) {
    const z = 1.05 - i * 1.05;
    box(bins, 0.6, 0.42, 0.98, wood, 0, 0.52, z);
    for (let k = 0; k < 15; k++) box(bins, 0.42, 0.36, 0.018, mat(pick(spineColors)), 0, 0.72, z - 0.42 + k * 0.06).rotation.x = 0.16;
  }

  // EAST: listening chair and headphones
  const chair = hotspot('record-shop:chair', 1, [2.3, 0, 1.35], -2.25);
  const cloth = mat('#8a4a3a');
  box(chair, 0.8, 0.24, 0.76, cloth, 0, 0.36, 0);
  const back = box(chair, 0.8, 0.85, 0.18, cloth, 0, 0.82, -0.36); back.rotation.x = -0.16;
  for (const x of [-0.44, 0.44]) box(chair, 0.14, 0.42, 0.78, cloth, x, 0.5, 0);
  for (const x of [-0.36, 0.36]) for (const z of [-0.3, 0.3]) cyl(chair, 0.03, 0.02, 0.24, dark, x, 0.12, z, 10);
  const band = add(chair, new THREE.TorusGeometry(0.13, 0.016, 8, 24, Math.PI), dark, 0.44, 0.76, 0.1);
  band.rotation.y = 0.5;
  for (const x of [-0.12, 0.12]) add(chair, new THREE.SphereGeometry(0.055, 12, 10), brass, 0.44 + x, 0.76, 0.1 - x * 0.5);

  // SOUTH: door, clock
  const door = hotspot('record-shop:door', 2, [0.5, 0, Z - 0.06], Math.PI);
  buildDoor(kit, door, '#7c3f2f', wood);
  const clock = hotspot('record-shop:clock', 2, [-1.35, 1.75, Z - 0.08], Math.PI);
  buildClock(kit, clock);

  // What a shop gathers over the years
  const d = dressing(kit);
  d.wainscot(X, Z, 0.92, '#4a5c52', '#7a5238', 1.16); d.doormat(0.5, Z - 0.5); d.rug(0.1, 1.15, 2.2, 1.5, ['#6d3528', '#c79a5e', '#2f5a5c'], 0.04);
  d.umbrellas(1.38, Z - 0.26); d.floorLamp(3.1, 2.3, '#c98d4e', '#ffb866', 1.62); d.plant(3.05, 0, -1.05, 1.15);
  d.picture(1.75, 1.66, Z - 0.03, Math.PI, 0.62, 0.46, seascape(kit, '#b98a6e', '#2c5564', '#f0c377')); d.picture(2.4, 1.62, Z - 0.03, Math.PI, 0.3, 0.42, abstract('#d8c9a2', ['#a8492f', '#24343c', '#37585c']));
  {   // under the clock, a low cabinet full of records with a wireless on it
    const g = d.spot(-1.55, 0, Z - 0.27, Math.PI), top = d.paint('plain', '#8c6243'), side = d.paint('plain', '#6d4a35'); box(g, 1.7, 0.05, 0.46, top, 0, 0.74, 0); box(g, 1.62, 0.04, 0.42, side, 0, 0.14, 0); box(g, 1.62, 0.6, 0.02, d.paint('plain', '#2d2a2b'), 0, 0.42, -0.19); for (const x of [-0.81, -0.27, 0.27, 0.81]) box(g, 0.04, 0.62, 0.42, side, x, 0.43, 0); for (const x of [-0.76, 0.76]) for (const z of [-0.15, 0.15]) cyl(g, 0.022, 0.016, 0.13, d.paint('plain', '#2d2a2b'), x, 0.065, z, 10);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 17; i++) box(g, 0.017, 0.44 - (i % 4) * 0.012, 0.36, d.paint('plain', spineColors[(i * 5 + k * 3) % 9]!), -0.77 + k * 0.54 + i * 0.027, 0.38, 0.0).rotation.z = i === 16 ? -0.12 : 0;
    box(g, 0.62, 0.34, 0.24, side, 0.3, 0.935, 0); box(g, 0.34, 0.24, 0.01, d.paint('plain', '#c9b184'), 0.18, 0.935, 0.122); for (let i = 0; i < 6; i++) box(g, 0.34, 0.008, 0.014, side, 0.18, 0.84 + i * 0.038, 0.124); for (const y of [1.0, 0.88]) cyl(g, 0.036, 0.036, 0.03, d.paint('plain', '#b58a45'), 0.48, y, 0.13, 20).rotation.x = Math.PI / 2; box(g, 0.66, 0.02, 0.27, top, 0.3, 1.112, 0);
  }
  d.plant(-1.9, 0.765, Z - 0.28, 0.62, '#37585c');
  for (const [x, y, c] of [[-0.42, 1.95, '#c79a4e'], [0, 2.02, '#c9c4ae'], [0.42, 1.95, '#a8492f']] as const) { const g = d.spot(x, y, -Z + 0.03); cyl(g, 0.17, 0.17, 0.012, d.paint('plain', '#15171a', { roughness: 0.35 }), 0, 0, 0.02, 40).rotation.x = Math.PI / 2; cyl(g, 0.06, 0.06, 0.016, d.paint('plain', c), 0, 0, 0.022, 24).rotation.x = Math.PI / 2; for (const r of [0.095, 0.13]) add(g, new THREE.TorusGeometry(r, 0.003, 6, 40), d.paint('plain', '#4a4d50'), 0, 0, 0.028); }
  {   // the till
    const g = d.spot(0.28, 1.01, -2.12, -0.1), m = d.paint('plain', '#7c4a2c'), b = d.paint('plain', '#b58a45'); box(g, 0.4, 0.14, 0.34, m, 0, 0.07, 0); box(g, 0.36, 0.2, 0.18, m, 0, 0.24, -0.06); box(g, 0.28, 0.09, 0.02, d.paint('plain', '#dcd6bf'), 0, 0.29, 0.035); box(g, 0.3, 0.02, 0.02, b, 0, 0.07, 0.175); for (let i = 0; i < 12; i++) cyl(g, 0.014, 0.014, 0.03, b, -0.12 + (i % 4) * 0.08, 0.15 + Math.floor(i / 4) * 0.012, 0.13 - Math.floor(i / 4) * 0.04, 10); box(g, 0.4, 0.03, 0.2, b, 0, 0.35, -0.06);
  }
  {   // somewhere to put a cup, beside the chair
    const g = d.spot(2.55, 0, 0.42); cyl(g, 0.24, 0.24, 0.03, d.paint('plain', '#8c6243'), 0, 0.5, 0, 32); rod(g, [0, 0, 0], [0, 0.5, 0], 0.022, d.paint('plain', '#2d2a2b')); cyl(g, 0.13, 0.15, 0.02, d.paint('plain', '#2d2a2b'), 0, 0.01, 0); cyl(g, 0.045, 0.036, 0.09, d.paint('plain', '#dcd6bf'), 0.06, 0.56, 0.05, 20); box(g, 0.16, 0.012, 0.2, d.paint('plain', '#37585c'), -0.08, 0.52, -0.04, 0.4);
  }
  { const l = new THREE.PointLight('#ffd2a0', 4.5, 5, 1.5); l.position.set(0, 2.5, 1.7); scene.add(l); }
  d.done();

  // light
  scene.add(new THREE.HemisphereLight('#8fb3bd', '#3a2a22', 0.85));
  const swing = pendant([0, H, -1.1]);
  sideLamp('west', hotspot('record-shop:redlamp', 3, [-X + 0.05, 2.5, 0], Math.PI / 2), 1.6);
  sideLamp('east', hotspot('record-shop:greenlamp', 1, [X - 0.05, 2.5, -1.75], -Math.PI / 2), 3.2);
  const dusk = new THREE.SpotLight('#ff9a5c', 26, 12, 0.5, 0.5, 1.2);
  dusk.position.set(X + 3, 2.6, 0.3); dusk.target.position.set(-1, 0.2, 0); scene.add(dusk, dusk.target); kit.still(dusk);
  const wash = new THREE.SpotLight('#ffe2b8', 16, 6, 0.75, 0.8, 1.2);   // picture light on the sleeves
  wash.position.set(-0.9, 2.85, 0); wash.target.position.set(-X, 1.5, 0); scene.add(wash, wash.target);
  const fill = new THREE.PointLight('#d8a878', 4, 7, 1.5); fill.position.set(-0.6, 2.3, 1.6); scene.add(fill);

  kit.fill('indoors');
  return {
    scene, views, hotspots: kit.hotspots,
    update(t, mood) {
      const k = mood.calm ? 0 : 1;
      sea(t * k);
      platter.rotation.y = -t * 1.6 * k;
      swing(t, mood.calm);
      jazzy.update(t, mood);
    },
    where: 'indoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
