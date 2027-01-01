// The record shop: one room, four fixed views. North is the bow, so the west lamp is red and the east one green.
import * as THREE from 'three';
import { grained } from './surface.ts';
import { buildHeadphones } from './headphones.ts';
import { bent, cushion, cut, own, panelled } from './shapes.ts';
import type { Work } from '../content/types.ts';
import { cover } from './covers.ts';
import { PAPERS } from './papers.ts';
import { abstract, dressing, mergeInto, seascape } from './dressing.ts';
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
  const kit = makeKit(scene, 7), d = dressing(kit), { paint } = d;
  const { mat, stuff, add, box, cyl, ball, rod, hotspot, sideLamp, pendant, under, inside } = kit;

  const wood = paint('wood', '#6d4a35', { foot: 0.25, worn: 0.5 }), deep = paint('wood', '#4a3224', { foot: 0.2 }), pale = paint('wood', '#8c6243', { worn: 0.8, under: '#c9a06e' }), dark = paint('plain', '#2d2a2b');
  const brass = paint('brass', '#b58a45'), dull = paint('brass', '#8f7440', { worn: 0.15 }), bright = paint('brass', '#cfa455', { worn: 0.95, roughness: 0.3 });
  const X = 3.6, Z = 3.4, H = 3.1;
  /** Parts of one thing that is clicked as a whole: built apart, then put in as a handful of pieces. */
  const put = (into: THREE.Object3D, build: (g: THREE.Group) => void) => { const g = new THREE.Group(); build(g); mergeInto(into, g); };

  const R = 0.95, WY = 1.65, round = new THREE.Path();
  round.absarc(0, WY, R, 0, Math.PI * 2, true);
  const floor = stuff('boards', '#6e4e39', { under: '#a07a55', worn: 0.45, relief: 0.6 });
  buildShell(kit, { x: X, z: Z, h: H, wall: stuff('plaster', '#4f7069', { under: '#a08d68', worn: 0.45 }), floor, ceiling: '#33424a', trim: wood, eastHoles: [round], hatch: HATCH });

  const sea = kit.sea(26, 13, [X + 6, 1.6, 0], -Math.PI / 2);

  const porthole = hotspot('record-shop:window', 1, [X - 0.04, WY, 0], -Math.PI / 2);
  put(porthole, (g) => {
    add(g, new THREE.TorusGeometry(R + 0.05, 0.085, 9, 44), brass, 0, 0, 0); add(g, new THREE.TorusGeometry(R + 0.14, 0.03, 6, 44), dull, 0, 0, -0.01); add(g, new THREE.TorusGeometry(R - 0.035, 0.024, 6, 44), bright, 0, 0, 0.055);
    box(g, 0.055, R * 2, 0.05, brass, 0, 0, 0); box(g, R * 2, 0.055, 0.05, brass, 0, 0, 0); cyl(g, 0.055, 0.055, 0.03, bright, 0, 0, 0.03, 20).rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.4, x = Math.cos(a) * (R + 0.05), y = Math.sin(a) * (R + 0.05); cyl(g, 0.046, 0.05, 0.02, dull, x, y, 0.08, 6).rotation.x = Math.PI / 2; ball(g, 0.036, brass, x, y, 0.092); }
    const deepness = new THREE.CylinderGeometry(R, R, 0.2, 48, 1, true); add(g, deepness, paint('iron', '#5b5a48', { side: THREE.DoubleSide }), 0, 0, -0.08).rotation.x = Math.PI / 2;
  });
  const hit = new THREE.Mesh(new THREE.CircleGeometry(R, 24), new THREE.MeshBasicMaterial({ visible: false }));
  porthole.add(hit);

  // NORTH: stock shelves, counter, turntable, keeper
  const spineColors = ['#a8492f', '#d8b46a', '#37585c', '#c9c4ae', '#7d8f6b', '#24343c', '#8a5a6a', '#d07f45', '#4f7480', '#e2dac2', '#e2dac2', '#1d2226', '#6d2b2b'];
  const records = new THREE.InstancedMesh(grained(new THREE.BoxGeometry(1, 1, 0.31), 'y'), mat('#ffffff'), 2600), dice = own(71), one = <T,>(a: readonly T[]) => a[Math.floor(dice() * a.length)]!;
  records.userData.part = 'records'; let n = 0; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), place = new THREE.Vector3(), size = new THREE.Vector3(), tint = new THREE.Color();
  /** A run of records on edge: all of one height and thin as they are, in batches that lean together, with a card between some of them. */
  const run = (x0: number, x1: number, y: number, z: number) => {
    for (let x = x0; x < x1 - 0.05;) {
      const many = 9 + Math.floor(dice() * 16), lean = dice() < 0.3 ? (dice() - 0.5) * 0.16 : 0, family = [one(spineColors), one(spineColors), one(spineColors)]; if (lean > 0) x += 0.31 * lean;
      for (let k = 0; k < many && x < x1 - 0.02 && n < 2600; k++) {
        const card = k === 0 && dice() < 0.4, w = card ? 0.015 : 0.007 + dice() * 0.0055, h = card ? 0.345 : 0.31 + dice() * 0.008;
        records.setMatrixAt(n, m4.compose(place.set(x + w / 2 - lean * h / 2, y + h / 2, z + (dice() < 0.05 ? 0.045 : (dice() - 0.5) * 0.016)), q.setFromEuler(e.set(0, 0, lean)), size.set(w, h, 1)));
        records.setColorAt(n++, tint.set(card ? '#cbb98a' : dice() < 0.75 ? one(family) : one(spineColors)).multiplyScalar(0.75 + dice() * 0.4)); x += w + 0.0015;
      }
      x += lean < 0 ? 0.31 * -lean : dice() * 0.02; if (dice() < 0.12) x += 0.07;
    }
  };
  for (const s of [-1, 1]) {
    const g = d.spot(s * 2.025, 0, -Z + 0.24), high = 1.44; box(g, 2.2, high, 0.02, deep, 0, 1.24 + high / 2, -0.19);
    for (const y of [1.28, 1.74, 2.2]) {
      box(g, 2.19, 0.045, 0.4, wood, 0, y - 0.022, 0); for (const r of [0.075]) rod(g, [-1.09, y + r, 0.195], [1.09, y + r, 0.195], 0.011, brass);
      run(s * 2.025 - 1.05, s * 2.025 - 0.02, y, -Z + 0.24); run(s * 2.025 + 0.02, s * 2.025 + 1.05, y, -Z + 0.24);
      for (const t of [-1, 1]) { const bay = new THREE.Group(); bay.position.set(s * 2.025 + t * 0.535, y + 0.205, -Z + 0.24); inside(bay, 1.03, 0.41, 0.38, 0.7); }
    }
    for (const x of [-1.095, 0, 1.095]) box(g, 0.045, high + 0.02, x ? 0.42 : 0.36, wood, x, 1.24 + high / 2, 0);
    box(g, 2.3, 0.05, 0.47, wood, 0, 2.7, 0.015); box(g, 2.24, 0.04, 0.43, deep, 0, 2.66, 0.005);
    for (const x of [-0.95, 0, 0.95]) { const b = cut([[-0.18, 0], [0.13, 0], [0.13, -0.03], [-0.04, -0.09], [-0.13, -0.22], [-0.18, -0.22]], 0.05); add(g, b, deep, x, 1.236, 0); }
  }
  records.count = n; records.castShadow = records.receiveShadow = true; scene.add(records);

  {   // the counter: panels, a moulding under the top, and a brass rail that boots have kept bright
    const g = d.spot(0, 0, -2.1), field = paint('wood', '#7f5538', { foot: 0.3, worn: 0.75, under: '#b58a5c' }); box(g, 4.3, 0.95, 0.6, wood, 0, 0.475, 0); const front = new THREE.Group(); front.position.set(0, 0.06, 0.3); g.add(front); panelled(kit, front, { w: 4.3, h: 0.83, n: 7, frame: wood, field });
    for (const s of [-1, 1]) { cyl(g, 0.05, 0.05, 0.9, wood, s * 2.14, 0.47, 0.3, 14); for (const y of [0.08, 0.88]) cyl(g, 0.062, 0.062, 0.04, deep, s * 2.14, y, 0.3, 16); }
    box(g, 4.42, 0.03, 0.7, deep, 0, 0.935, 0.0); box(g, 4.5, 0.06, 0.78, pale, 0, 0.98, 0); box(g, 4.36, 0.08, 0.64, dark, 0, 0.03, 0);
    rod(g, [-2.0, 0.17, 0.42], [2.0, 0.17, 0.42], 0.018, bright); for (let i = 0; i < 6; i++) { const x = -1.9 + i * 0.76; rod(g, [x, 0.17, 0.33], [x, 0.17, 0.42], 0.013, brass); cyl(g, 0.03, 0.03, 0.012, brass, x, 0.17, 0.345, 14).rotation.x = Math.PI / 2; } for (const s of [-1, 1]) ball(g, 0.026, bright, s * 2.0, 0.17, 0.42);
    const worn = add(g, new THREE.RingGeometry(0.2, 0.31, 28, 1, Math.PI * 1.15, Math.PI * 0.7), paint('wood', '#b98d5f', { worn: 0.9 }), 1.12, 1.0112, 0.13); worn.rotation.x = -Math.PI / 2; worn.castShadow = false;                      // where hands rest, changing the record
    under(0, -2.02, 4.4, 0.9, 0.75);
  }

  const deck = hotspot('record-shop:turntable', 0, [1.15, 1.01, -2.05]), steel = paint('iron', '#a9aaa4', { metalness: 0.5, roughness: 0.35, worn: 0.2, under: '#6b655c' });
  put(deck, (g) => {
    box(g, 0.72, 0.1, 0.52, paint('wood', '#5a3a28', { worn: 0.6 }), 0, 0.08, 0); box(g, 0.68, 0.008, 0.48, paint('iron', '#3a3a38', { worn: 0.4 }), 0, 0.133, 0); box(g, 0.73, 0.014, 0.53, brass, 0, 0.042, 0);
    for (const x of [-0.3, 0.3]) for (const z of [-0.2, 0.2]) { cyl(g, 0.036, 0.042, 0.032, paint('plain', '#1a1917'), x, 0.016, z, 16); }
    for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) { box(g, 0.07, 0.008, 0.05, steel, s * 0.385, 0.005, z); ball(g, 0.012, bright, s * 0.4, 0.01, z); }           // four screws, right into the counter
    cyl(g, 0.225, 0.23, 0.018, steel, -0.08, 0.143, 0, 56);
    cyl(g, 0.046, 0.05, 0.05, steel, 0.27, 0.16, -0.14, 24); cyl(g, 0.02, 0.02, 0.05, bright, 0.27, 0.205, -0.14, 16);
    add(g, bent([[0.29, 0.222, -0.2], [0.27, 0.222, -0.14], [0.262, 0.215, 0.0], [0.225, 0.205, 0.08], [0.155, 0.19, 0.12]], 0.009, 30), bright, 0, 0, 0);
    const weight = cyl(g, 0.026, 0.026, 0.05, steel, 0.295, 0.222, -0.215, 18); weight.rotation.set(Math.PI / 2, 0, 0.3); box(g, 0.026, 0.02, 0.05, paint('plain', '#1a1917'), 0.14, 0.18, 0.13, 1.1);
    for (const [x, r] of [[0.2, 0.016], [0.26, 0.012]] as const) cyl(g, r, r, 0.022, bright, x, 0.147, 0.2, 14);
  });
  const platter = new THREE.Group(); platter.position.set(-0.08, 0.153, 0); deck.add(platter);
  cyl(platter, 0.21, 0.21, 0.01, mat('#15171a', { roughness: 0.35 }), 0, 0.005, 0, 48);
  cyl(platter, 0.07, 0.07, 0.013, mat('#d8a24a'), 0, 0.005, 0);
  box(platter, 0.03, 0.015, 0.05, mat('#a03d2c'), 0.04, 0.005, 0); cyl(platter, 0.006, 0.006, 0.03, bright, 0, 0.012, 0, 8);

  const jazzySpot = hotspot('record-shop:keeper', 0, [-0.78, 0, -1.05], 0.2);
  jazzySpot.scale.setScalar(0.92);
  const jazzy = buildJazzy(kit, jazzySpot);

  buildHatch(kit, hotspot('record-shop:hatch', 0, [HATCH[0], 0, HATCH[1]]), { x: X, z: Z, floor }, '#b06cff');

  // WEST: the featured sleeves above browsing bins
  works.filter((w) => w.featured).slice(0, SHELVES).forEach((w, i) => {
    const g = hotspot(`work:${w.id}`, 3, [-X + 0.14, 1.72, 1.05 - i * 1.05], Math.PI / 2);
    cover(kit, g, w, { w: 0.82, h: 0.82 }, papers[i]!, dark).rotation.x = -0.07;
    box(g, 0.96, 0.04, 0.17, wood, 0, -0.44, 0.03);
    box(g, 0.96, 0.05, 0.02, brass, 0, -0.39, 0.12);
  });
  const bins = hotspot('record-shop:bins', 3, [-X + 0.36, 0, 0]), field = paint('wood', '#7f5538', { foot: 0.3, worn: 0.75, under: '#b58a5c' }), PER = 21;
  const sleeves = new THREE.InstancedMesh(grained(new THREE.BoxGeometry(0.42, 0.36, 1), 'x'), mat('#ffffff'), SHELVES * PER * 2); sleeves.castShadow = sleeves.receiveShadow = true; let k = 0;
  put(bins, (g) => {
    for (let i = 0; i < SHELVES; i++) {
      const z = 1.05 - i * 1.05, W = 0.98;
      box(g, 0.56, 0.03, W - 0.04, deep, 0, 0.33, z); box(g, 0.035, 0.42, W, wood, -0.285, 0.53, z); box(g, 0.035, 0.36, W, wood, 0.27, 0.49, z); for (const s of [-1, 1]) box(g, 0.6, 0.42, 0.035, wood, 0, 0.53, z + s * (W / 2 - 0.018));
      const front = new THREE.Group(); front.position.set(0.287, 0.31, z); front.rotation.y = Math.PI / 2; g.add(front); panelled(kit, front, { w: W, h: 0.36, n: 1, frame: wood, field, bar: 0.06 }); box(g, 0.075, 0.028, W + 0.01, pale, 0.285, 0.683, z);
      box(front, 0.17, 0.065, 0.012, brass, 0, 0.18, 0.026); box(front, 0.13, 0.036, 0.008, paint('plain', '#d9cda6'), 0, 0.18, 0.033); const pull = add(front, new THREE.TorusGeometry(0.045, 0.009, 6, 14, Math.PI), bright, 0, 0.105, 0.03); pull.rotation.set(0.5, 0, Math.PI);
      for (const x of [-0.26, 0.26]) for (const s of [-1, 1]) box(g, 0.055, 0.34, 0.055, wood, x, 0.17, z + s * (W / 2 - 0.05)); box(g, 0.03, 0.05, W - 0.1, deep, 0.26, 0.12, z);
      under(-X + 0.36, z, 0.56, W, 0.7);
      for (let j = 0; j < PER; j++) for (const cork of [0, 1]) {                       // and a strip of cork between each and the next
        const at = z - 0.43 + (j + cork * 0.45) * 0.0415; sleeves.setMatrixAt(k, m4.compose(place.set(cork ? 0.0 : (dice() - 0.5) * 0.02, cork ? 0.615 : 0.7 + dice() * 0.012, at), q.setFromEuler(e.set(0.16 + (dice() - 0.5) * 0.03, 0, 0)), size.set(1, cork ? 0.9 : 1, cork ? 0.01 : 0.013)));
        sleeves.setColorAt(k++, tint.set(cork ? '#a57b4d' : one(spineColors)).multiplyScalar(0.8 + dice() * 0.3));
      }
    }
  });
  bins.add(sleeves);

  // EAST: the listening chair, with the shape of one person in it, and the headphones
  const chair = hotspot('record-shop:chair', 1, [2.3, 0, 1.35], -2.25), hide = paint('leather', '#7e3527', { worn: 0.6, under: '#b7805c', scale: 2.6, relief: 0.45 }), seam = paint('leather', '#a35c44', { worn: 0.8, under: '#c99a72', scale: 2.6, relief: 0.45 });
  put(chair, (g) => {
    box(g, 0.76, 0.15, 0.72, hide, 0, 0.29, 0); add(g, cushion(0.7, 0.19, 0.7, { puff: 0.035, sag: 0.075 }), hide, 0, 0.44, 0.05);
    const grid = [-0.52, 0, 0.52].flatMap((x) => [-0.45, 0.1, 0.62].map((y) => [x, y] as const)), stuffed = cushion(0.72, 0.17, 0.84, { puff: 0.03, buttons: grid }); stuffed.rotateX(Math.PI / 2);          // good side to the front, top of it down
    const back = new THREE.Group(); back.position.set(0, 0.84, -0.33); back.rotation.x = -0.16; g.add(back); add(back, stuffed, hide, 0, 0, 0); for (const [x, y] of grid) ball(back, 0.014, bright, x * 0.36, -y * 0.42, 0.085);
    box(back, 0.74, 0.86, 0.06, hide, 0, -0.03, -0.08); const top = cyl(back, 0.082, 0.082, 0.78, hide, 0, 0.42, -0.02, 22); top.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { cyl(back, 0.06, 0.06, 0.012, seam, s * 0.393, 0.42, -0.02, 20).rotation.z = Math.PI / 2; }
    for (const s of [-1, 1]) {
      box(g, 0.125, 0.4, 0.74, hide, s * 0.43, 0.43, 0); const roll = cyl(g, 0.084, 0.084, 0.76, hide, s * 0.435, 0.64, 0.0, 22); roll.rotation.x = Math.PI / 2;
      const face = cyl(g, 0.066, 0.066, 0.012, seam, s * 0.435, 0.64, 0.384, 22); face.rotation.x = Math.PI / 2; ball(g, 0.014, bright, s * 0.435, 0.64, 0.392); for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; ball(g, 0.0095, bright, s * 0.435 + Math.cos(a) * 0.073, 0.64 + Math.sin(a) * 0.073, 0.381); }
      rod(g, [s * 0.368, 0.55, -0.3], [s * 0.368, 0.55, 0.37], 0.009, seam);
    }
    rod(g, [-0.37, 0.362, 0.362], [0.37, 0.362, 0.362], 0.01, seam); for (let i = 0; i < 17; i++) ball(g, 0.0085, brass, -0.36 + i * 0.045, 0.232, 0.362);
    for (const x of [-0.38, 0.38]) for (const z of [-0.3, 0.3]) { d.lathe(g, [[0, 0], [0.018, 0], [0.018, 0.03], [0.026, 0.045], [0.022, 0.08], [0.036, 0.15], [0.03, 0.2], [0, 0.2]], deep, x, 0.015, z, 14); cyl(g, 0.02, 0.02, 0.03, bright, x, 0.015, z, 12); }
    add(g, bent([[0.558, 0.64, 0.27], [0.572, 0.45, 0.2], [0.56, 0.25, 0.13], [0.565, 0.03, 0.2], [0.58, 0.012, 0.36], [0.44, 0.012, 0.5], [0.6, 0.012, 0.62], [0.74, 0.012, 0.52]], 0.0065, 70), dark, 0, 0, 0);
  });
  const phones = new THREE.Group(); phones.position.set(0.435, 0.623, 0.24); phones.rotation.set(-0.2, -0.25, 0); phones.scale.setScalar(0.35); phones.userData.thing = true; chair.add(phones); buildHeadphones(kit, phones, false);      // astride the arm, a cup on each side and the band standing over it
  under(2.3, 1.35, 1.0, 1.0, 0.7);

  // SOUTH: door, clock
  const door = hotspot('record-shop:door', 2, [0.5, 0, Z - 0.06], Math.PI);
  buildDoor(kit, door, '#7c3f2f', wood);
  const clock = hotspot('record-shop:clock', 2, [-1.35, 1.75, Z - 0.08], Math.PI);
  buildClock(kit, clock);

  // What a shop gathers over the years
  d.wainscot(X, Z, 0.92, '#4a5c52', '#7a5238', 1.16); d.doormat(0.5, Z - 0.5); d.rug(0.1, 1.15, 2.2, 1.5, ['#6d3528', '#c79a5e', '#2f5a5c'], 0.04);
  d.umbrellas(1.38, Z - 0.26); d.floorLamp(3.1, 2.3, '#c98d4e', '#ffb866', 1.62); d.plant(3.05, 0, -1.05, 1.15); under(3.05, -1.05, 0.36, 0.36); under(1.38, Z - 0.26, 0.3, 0.3);
  d.picture(1.75, 1.66, Z - 0.03, Math.PI, 0.62, 0.46, seascape(kit, '#b98a6e', '#2c5564', '#f0c377')); d.picture(2.4, 1.62, Z - 0.03, Math.PI, 0.3, 0.42, abstract('#d8c9a2', ['#a8492f', '#24343c', '#37585c']));
  {   // under the clock, a low cabinet full of records with a wireless on it
    const g = d.spot(-1.55, 0, Z - 0.27, Math.PI), cloth = paint('cloth', '#b79a68'), black = paint('plain', '#1d1a19');
    box(g, 1.74, 0.05, 0.47, pale, 0, 0.74, 0); box(g, 1.68, 0.025, 0.44, deep, 0, 0.705, 0); box(g, 1.62, 0.05, 0.42, wood, 0, 0.14, 0); box(g, 1.62, 0.6, 0.02, deep, 0, 0.42, -0.19); for (const x of [-0.81, -0.27, 0.27, 0.81]) box(g, 0.045, 0.58, 0.42, wood, x, 0.43, 0);
    for (const x of [-0.76, 0.76]) for (const z of [-0.15, 0.15]) d.lathe(g, [[0, 0], [0.026, 0], [0.03, 0.016], [0.022, 0.03], [0.046, 0.066], [0.044, 0.09], [0.03, 0.12], [0, 0.12]], pale, x, 0, z * 1.15, 14); rod(g, [-0.8, 0.24, 0.2], [0.8, 0.24, 0.2], 0.009, brass);
    for (const x of [-0.54, 0, 0.54]) { run(-1.55 + x - 0.245, -1.55 + x + 0.24, 0.165, Z - 0.27); const bay = new THREE.Group(); bay.position.set(-1.55 + x, 0.43, Z - 0.27); bay.rotation.y = Math.PI; inside(bay, 0.49, 0.52, 0.38, 0.65); }
    records.count = n; under(-1.55, Z - 0.27, 1.7, 0.36, 0.6);
    // The wireless: round shoulders, cloth behind slats, a dial that still comes on
    const shell = cut([[-0.12, 0], [0.12, 0], [0.12, 0.28], [0.09, 0.335], [0.04, 0.35], [-0.12, 0.35]], 0.64); add(g, shell, paint('wood', '#6b3f28', { worn: 0.5, roughness: 0.45 }), 0.3, 0.768, 0); box(g, 0.36, 0.23, 0.012, cloth, 0.19, 0.925, 0.124); for (let i = 0; i < 6; i++) box(g, 0.016, 0.23, 0.016, deep, 0.04 + i * 0.06, 0.925, 0.132); for (const y of [0.808, 1.042]) box(g, 0.39, 0.016, 0.018, brass, 0.19, y, 0.132);
    const dial = cyl(g, 0.05, 0.05, 0.012, kit.glow({ color: '#8a6a34', emissive: '#e0a24a', emissiveIntensity: 0.55 }), 0.5, 1.0, 0.126, 26); dial.rotation.x = Math.PI / 2; dial.castShadow = false; add(g, new THREE.TorusGeometry(0.053, 0.008, 6, 26), brass, 0.5, 1.0, 0.13); box(g, 0.004, 0.04, 0.004, black, 0.508, 1.01, 0.135).rotation.z = -0.5;
    for (const x of [0.46, 0.545]) { cyl(g, 0.026, 0.03, 0.03, brass, x, 0.87, 0.135, 16).rotation.x = Math.PI / 2; } for (const x of [0.03, 0.57]) box(g, 0.05, 0.014, 0.2, black, x, 0.768, 0); rod(g, [0.57, 1.09, -0.09], [0.66, 1.62, -0.13], 0.0045, steel);
  }
  d.plant(-1.02, 0.765, Z - 0.28, 0.62, '#37585c');
  for (const [x, y, c] of [[-0.42, 1.95, '#c79a4e'], [0, 2.02, '#c9c4ae'], [0.42, 1.95, '#a8492f']] as const) { const g = d.spot(x, y, -Z + 0.03), vinyl = paint('plain', '#15171a', { roughness: 0.62 }); cyl(g, 0.17, 0.17, 0.012, vinyl, 0, 0, 0.02, 40).rotation.x = Math.PI / 2; cyl(g, 0.06, 0.06, 0.016, paint('plain', c), 0, 0, 0.022, 24).rotation.x = Math.PI / 2; for (const r of [0.095, 0.13]) add(g, new THREE.TorusGeometry(r, 0.003, 6, 40), paint('plain', '#4a4d50'), 0, 0, 0.028); ball(g, 0.009, bright, 0, 0, 0.032); }
  {   // the till: a cast front, a drawer that never quite shuts, keys on stalks
    const g = d.spot(0.28, 1.01, -2.12, -0.1), body = paint('iron', '#8a6a3a', { metalness: 0.45, roughness: 0.45, under: '#5b4a2c', stain: '#3b3a22', worn: 0.5 }), key = paint('plain', '#e2dabf');
    box(g, 0.46, 0.13, 0.4, wood, 0, 0.068, 0); box(g, 0.4, 0.09, 0.03, field, 0, 0.07, 0.212); box(g, 0.47, 0.014, 0.41, brass, 0, 0.139, 0); ball(g, 0.014, bright, 0, 0.07, 0.236);
    add(g, cut([[0.17, 0], [0.16, 0.05], [0.04, 0.13], [0.0, 0.2], [0.0, 0.33], [-0.03, 0.37], [-0.1, 0.38], [-0.16, 0.3], [-0.17, 0.16], [-0.17, 0]], 0.42), body, 0, 0.145, 0);
    for (let i = 0; i < 15; i++) { const row = Math.floor(i / 5), x = -0.13 + (i % 5) * 0.065, z = 0.135 - row * 0.045, y = 0.2 + row * 0.032; rod(g, [x, y, z - 0.012], [x, y + 0.035, z], 0.004, steel); cyl(g, 0.017, 0.017, 0.01, key, x, y + 0.04, z, 12).rotation.x = 0.4; }
    box(g, 0.34, 0.085, 0.012, dark, 0, 0.43, 0.008); for (let i = 0; i < 4; i++) box(g, 0.05, 0.06, 0.012, key, -0.09 + i * 0.06, 0.43, 0.014); for (const y of [0.38, 0.482]) box(g, 0.38, 0.016, 0.02, bright, 0, y, 0.012);
    for (const s of [-1, 1]) add(g, new THREE.TorusGeometry(0.05, 0.011, 7, 18, Math.PI), bright, s * 0.052, 0.52, -0.06); ball(g, 0.024, bright, 0, 0.545, -0.06); const hub = cyl(g, 0.026, 0.026, 0.03, brass, 0.225, 0.27, 0, 14); hub.rotation.z = Math.PI / 2; rod(g, [0.236, 0.27, 0], [0.236, 0.17, 0.075], 0.009, steel); const grip = cyl(g, 0.015, 0.015, 0.06, deep, 0.265, 0.17, 0.075, 12); grip.rotation.z = Math.PI / 2;
  }
  {   // somewhere to put a cup, beside the chair
    const g = d.spot(2.55, 0, 0.42), mark = paint('plain', '#4f3020'); d.lathe(g, [[0, 0], [0.235, 0], [0.245, 0.012], [0.235, 0.026], [0, 0.026]], pale, 0, 0.488, 0, 36); d.lathe(g, [[0, 0], [0.15, 0], [0.155, 0.018], [0.06, 0.04], [0.025, 0.08], [0.022, 0.2], [0.036, 0.26], [0.022, 0.32], [0.026, 0.46], [0.09, 0.488], [0, 0.488]], deep, 0, 0, 0, 22);
    for (const [x, z] of [[-0.1, 0.1], [-0.045, 0.14], [0.13, -0.07]] as const) { const o = add(g, new THREE.RingGeometry(0.031, 0.037, 26), mark, x, 0.5148, z); o.rotation.x = -Math.PI / 2; o.castShadow = false; }
    cyl(g, 0.045, 0.036, 0.09, paint('plain', '#dcd6bf'), 0.06, 0.56, 0.05, 20); add(g, new THREE.TorusGeometry(0.026, 0.006, 6, 16), paint('plain', '#dcd6bf'), 0.108, 0.56, 0.05); cyl(g, 0.04, 0.04, 0.004, dark, 0.06, 0.594, 0.05, 20); box(g, 0.16, 0.012, 0.2, paint('cloth', '#37585c'), -0.08, 0.52, -0.04, 0.4); under(2.55, 0.42, 0.26, 0.26);
  }
  { const l = new THREE.PointLight('#ffd2a0', 2.6, 5, 1.5); l.position.set(0, 2.5, 1.7); scene.add(l); }
  d.done();

  // light
  scene.add(new THREE.HemisphereLight('#8fb3bd', '#3a2a22', 0.8));
  const swing = pendant([0, H, -1.1]);
  sideLamp('west', hotspot('record-shop:redlamp', 3, [-X + 0.05, 2.5, 0], Math.PI / 2), 1.6);
  sideLamp('east', hotspot('record-shop:greenlamp', 1, [X - 0.05, 2.5, -1.75], -Math.PI / 2), 3.2, { glass: 'clean', age: 0.8 });
  kit.daylight({ window: new THREE.Vector3(X, WY, 0), toward: new THREE.Vector3(-0.3, 0, -0.75), color: '#ff9a5c', power: 95, width: R * 2 });
  const wash = new THREE.SpotLight('#ffe2b8', 16, 6, 0.75, 0.8, 1.2);   // picture light on the sleeves
  wash.position.set(-0.9, 2.85, 0); wash.target.position.set(-X, 1.5, 0); scene.add(wash, wash.target);
  const fill = new THREE.PointLight('#d8a878', 2.4, 7, 1.5); fill.position.set(-0.6, 2.3, 1.6); scene.add(fill);

  kit.dropSmallShadows(); kit.fill('indoors');
  return {
    scene, views, hotspots: kit.hotspots,
    update(t, mood) {
      const k = mood.calm ? 0 : 1;
      sea.update(t * k, mood.spare);
      platter.rotation.y = -t * 1.6 * k;
      swing(t, mood.calm);
      jazzy.update(t, mood);
    },
    where: 'indoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
