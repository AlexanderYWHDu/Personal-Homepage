// The screening room: wine red and dark, no windows, and a screen that somebody insists is one.
import * as THREE from 'three';
import type { Work } from '../content/types.ts';
import { cover } from './covers.ts';
import { dressing } from './dressing.ts';
import { makeKit } from './kit.ts';
import { buildDoor, buildHatch, buildShell } from './shell.ts';
import { buildTwentyFour } from './twenty-four.ts';
import type { Room, View } from './types.ts';

/** Where the hatch is in the floor. */
const HATCH: [number, number] = [-1.08, -1.15];
/** The posters hang a little south of the middle, so that Twenty-Four, by the screen, never stands in front of one. */
const SHIFT = 0.5;
const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 2] },
  { name: 'east', yaw: -Math.PI / 2, eye: [-1.15, 1.6, 0] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.15] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [0.9, 1.6, SHIFT] },
];
const FRAMES = 5, GAP = 1.02;
const papers = [
  { paper: '#a56e1f', tint: '#83481f', ink: '#fbf0d2' },
  { paper: '#4c6470', tint: '#33454f', ink: '#ece6d2' },
  { paper: '#3c706c', tint: '#56805f', ink: '#f2f1da' },
  { paper: '#a93c30', tint: '#6e2a2c', ink: '#f4e6c8' },
  { paper: '#6b6350', tint: '#54604f', ink: '#f6ecd2' },
];

export function buildScreeningRoom(works: Work[]): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#120a10');
  const kit = makeKit(scene, 24);
  const { mat, add, box, cyl, ball, rod, hotspot, texture, strokes, planks, sideLamp, pendant } = kit;

  const wood = mat('#33211f'), rail = mat('#4a2f29'), dark = mat('#211c20'), brass = mat('#b58a45', { roughness: 0.4, metalness: 0.5 });
  const wall = mat('#ffffff', { map: texture(1024, 512, strokes('#6a2735', ['#521c2c', '#86353f', '#742c40', '#48182a', '#8f4540'], 900, 190)) });
  const floor = mat('#a08a86', { map: texture(1024, 1024, planks, [1.4, 1.4]) });
  const velvet = mat('#ffffff', { side: THREE.DoubleSide, map: texture(256, 512, strokes('#7d2231', ['#5d1626', '#98303b', '#6b1c2c'], 160, 160)) });
  const X = 3.6, Z = 3.4, H = 3.1;
  buildShell(kit, { x: X, z: Z, h: H, wall, floor, ceiling: '#2a1d25', trim: wood, hatch: HATCH });

  /** Hanging velvet, `w` wide and `h` tall, its folds running from the top; x is measured along the wall. */
  const curtain = (p: THREE.Object3D, w: number, h: number, folds: number, x: number, y: number, z: number, ry = 0) => {
    const g = new THREE.PlaneGeometry(w, h, folds * 8, 6), at = g.attributes.position!;
    for (let i = 0; i < at.count; i++) {
      const k = (at.getX(i) / w + 0.5) * folds * Math.PI * 2, low = 0.5 - at.getY(i) / h;
      at.setZ(i, Math.sin(k) * (0.05 + low * 0.025) + Math.sin(k * 0.37 + 1) * 0.03 * low);
    }
    g.computeVertexNormals();
    return add(p, g, velvet, x, y, z, ry);
  };

  // NORTH: the screen, or the window
  const SW = 3.5, SH = 1.96, SY = 1.72;
  const sea = kit.sea(SW, SH, [0, SY, -Z + 0.13], 0);
  const screen = hotspot('screening-room:screen', 0, [0, SY, -Z + 0.14]);
  screen.add(new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ visible: false })));
  for (const s of [-1, 1]) { box(screen, 0.12, SH + 0.24, 0.12, dark, s * (SW / 2 + 0.06), 0, 0); box(screen, SW + 0.24, 0.12, 0.12, dark, 0, s * (SH / 2 + 0.06), 0); }
  for (const s of [-1, 1]) curtain(screen, 1.35, 2.72, 7, s * (SW / 2 + 0.72), -0.32, 0.16);
  curtain(screen, X * 2, 0.4, 26, 0, SH / 2 + 0.22, 0.24); box(screen, X * 2, 0.05, 0.05, brass, 0, SH / 2 + 0.03, 0.3);
  box(scene, 4.6, 0.3, 0.7, wood, 0, 0.15, -Z + 0.4); box(scene, 4.7, 0.05, 0.78, rail, 0, 0.32, -Z + 0.42);   // a low stage

  // Four folding seats, bolted down. The third is worn.
  const seats = hotspot('screening-room:seats', 0, [0.87, 0, -1]);
  const plush = mat('#8c2a36', { roughness: 0.9 }), worn = mat('#cf9f94', { roughness: 0.75 }), iron = mat('#2a2a2e', { roughness: 0.5 });
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(), m = i === 2 ? worn : plush; g.position.x = (i - 1.5) * 0.66; seats.add(g);
    const back = add(g, new THREE.CapsuleGeometry(0.17, 0.3, 6, 18), m, 0, 0.74, 0.2); back.scale.set(1.62, 1, 0.4); back.rotation.x = 0.16;
    const shell = add(g, new THREE.CapsuleGeometry(0.18, 0.3, 6, 18), m, 0, 0.735, 0.235); shell.scale.set(1.62, 1, 0.34); shell.rotation.x = 0.16;
    const pad = box(g, 0.52, 0.09, 0.42, m, 0, 0.45, -0.05); if (i !== 2) { pad.rotation.x = 1.15; pad.position.set(0, 0.58, 0.05); }   // three are folded up
    for (const s of i === 3 ? [-1, 1] : [-1]) {
      box(g, 0.05, 0.6, 0.12, iron, s * 0.33, 0.3, 0.06); box(g, 0.07, 0.045, 0.42, rail, s * 0.33, 0.62, 0);
      box(g, 0.14, 0.03, 0.34, iron, s * 0.33, 0.015, 0.06);
      for (const z of [-0.07, 0.19]) for (const e of [-0.045, 0.045]) ball(g, 0.013, brass, s * 0.33 + e, 0.034, z);
    }
  }

  buildHatch(kit, hotspot('screening-room:hatch', 0, [HATCH[0], 0, HATCH[1]]), { x: X, z: Z, floor }, '#ff9a45');

  const spot = hotspot('screening-room:keeper', 0, [-1.74, 0, -1.9], 0.45);
  spot.scale.setScalar(0.92);
  const keeper = buildTwentyFour(kit, spot);

  // EAST: the film cabinet, one can apart from the rest, and a bench for winding
  const cabinet = hotspot('screening-room:cabinet', 1, [X - 0.24, 0, 0.35], -Math.PI / 2);
  const steel = mat('#4a5a5c', { roughness: 0.5 }), tin = mat('#9a9c94', { roughness: 0.35, metalness: 0.45 }), strap = mat('#7a4a2a'), tag = mat('#e6dcc0');
  const COLS = 5, ROWS = 4, CW = 0.44, CH = 0.42;
  box(cabinet, COLS * CW + 0.12, ROWS * CH + 0.14, 0.03, dark, 0, (ROWS * CH) / 2 + 0.1, -0.18);
  for (let c = 0; c <= COLS; c++) box(cabinet, 0.035, ROWS * CH + 0.1, 0.42, steel, (c - COLS / 2) * CW, (ROWS * CH) / 2 + 0.1, 0);
  for (let r = 0; r <= ROWS; r++) box(cabinet, COLS * CW + 0.1, 0.035, 0.42, steel, 0, r * CH + 0.1, 0);
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
    const x = (c + 0.5 - COLS / 2) * CW, y = (r + 0.5) * CH + 0.1;
    const can = cyl(cabinet, 0.165, 0.165, 0.07, tin, x, y - 0.02, 0.1, 32); can.rotation.x = Math.PI / 2;
    const lip = add(cabinet, new THREE.TorusGeometry(0.15, 0.01, 6, 32), steel, x, y - 0.02, 0.137); lip.castShadow = false;
    box(cabinet, 0.045, CH - 0.04, 0.012, strap, x, y, 0.158); box(cabinet, 0.07, 0.05, 0.016, brass, x, y - 0.02, 0.166);
    box(cabinet, 0.17, 0.05, 0.01, tag, x + 0.02, r * CH + 0.1, 0.214);
  }
  const lone = hotspot('screening-room:can', 1, [X - 0.24, ROWS * CH + 0.13, -0.15], -Math.PI / 2 + 0.22);
  const can = new THREE.Group(); can.position.set(0, 0.19, -0.03); can.rotation.x = -0.24; lone.add(can);
  const shiny = mat('#d3cfbf', { roughness: 0.25, metalness: 0.4 });
  const drum = cyl(can, 0.2, 0.2, 0.085, shiny, 0, 0, 0, 40); drum.rotation.x = Math.PI / 2;
  for (const r of [0.185, 0.11]) add(can, new THREE.TorusGeometry(r, 0.011, 8, 40), tin, 0, 0, 0.044).castShadow = false;
  const bench = new THREE.Group(); bench.position.set(X - 0.36, 0, 2.3); bench.rotation.y = -Math.PI / 2; scene.add(bench);
  box(bench, 1.35, 0.06, 0.6, rail, 0, 0.82, 0); for (const x of [-0.6, 0.6]) for (const z of [-0.24, 0.24]) box(bench, 0.06, 0.8, 0.06, wood, x, 0.4, z);
  box(bench, 0.3, 0.04, 0.24, new THREE.MeshStandardMaterial({ color: '#f1e2b4', emissive: '#ffd98a', emissiveIntensity: 0.8 }), 0, 0.86, 0.08);
  const winders = [-0.42, 0.42].map((x) => {
    box(bench, 0.05, 0.4, 0.05, brass, x, 1.02, 0.02);
    const g = new THREE.Group(); g.position.set(x, 1.2, 0.09); bench.add(g);
    const plate = new THREE.Shape(); plate.absarc(0, 0, 0.23, 0, Math.PI * 2, false);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + x, hole = new THREE.Path(); hole.absarc(Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0.07, 0, Math.PI * 2, true); plate.holes.push(hole); }
    add(g, new THREE.ExtrudeGeometry(plate, { depth: 0.015, bevelEnabled: false, curveSegments: 20 }), tin, 0, 0, 0.02);
    const roll = cyl(g, x < 0 ? 0.19 : 0.1, x < 0 ? 0.19 : 0.1, 0.04, dark, 0, 0, 0, 32); roll.rotation.x = Math.PI / 2;
    return g;
  });
  rod(bench, [-0.42, 1.01, 0.09], [0.42, 1.1, 0.09], 0.006, dark);

  // SOUTH: the door behind its curtain, and the box of stubs
  buildDoor(kit, hotspot('screening-room:door', 2, [0.5, 0, Z - 0.06], Math.PI), '#4b2432', rail);
  const hung = new THREE.Group(); hung.position.set(0.5, 0, Z - 0.24); hung.rotation.y = Math.PI; scene.add(hung);
  rod(hung, [-1.25, 2.5, 0], [1.25, 2.5, 0], 0.022, brass); for (const x of [-1.25, 1.25]) ball(hung, 0.045, brass, x, 2.5, 0);
  for (const s of [-1, 1]) { curtain(hung, 0.52, 2.4, 4, s * 0.92, 1.28, 0); box(hung, 0.5, 0.05, 0.13, brass, s * 0.92, 1.05, 0.02); }
  const stand = new THREE.Group(); stand.position.set(-1.35, 0, Z - 0.4); stand.rotation.y = Math.PI; scene.add(stand);
  box(stand, 0.95, 0.96, 0.5, wood, 0, 0.48, 0); box(stand, 1.05, 0.05, 0.6, rail, 0, 0.98, 0); box(stand, 0.72, 0.62, 0.02, mat('#6b2433'), 0, 0.5, 0.26);
  box(stand, 1.05, 0.045, 0.02, brass, 0, 1.03, 0.29);
  const tickets = hotspot('screening-room:tickets', 2, [-1.35, 1.005, Z - 0.42], Math.PI + 0.12);
  for (const s of [-1, 1]) { box(tickets, 0.46, 0.17, 0.02, rail, 0, 0.085, s * 0.14); box(tickets, 0.02, 0.17, 0.3, rail, s * 0.22, 0.085, 0); }
  box(tickets, 0.44, 0.02, 0.28, wood, 0, 0.01, 0);
  const stub = [mat('#e3b86a'), mat('#d9d0b4'), mat('#cf8a5a')];
  for (let i = 0; i < 46; i++) {
    const s = box(tickets, 0.085, 0.004, 0.05, stub[i % 3]!, (kit.rnd() - 0.5) * 0.36, 0.12 + kit.rnd() * 0.06, (kit.rnd() - 0.5) * 0.22, kit.rnd() * 3);
    s.rotation.x = (kit.rnd() - 0.5) * 0.9; s.rotation.z = (kit.rnd() - 0.5) * 0.7;
  }
  const spool = cyl(tickets, 0.1, 0.1, 0.05, stub[0]!, 0.4, 0.1, 0, 32); spool.rotation.x = Math.PI / 2;
  box(tickets, 0.085, 0.004, 0.2, stub[0]!, 0.4, 0.005, 0.12);

  // The rest of the house: panelling, a red carpet, two wall lamps, a rope nobody has to queue behind
  const d = dressing(kit);
  d.wainscot(X, Z, 0.92, '#3a1d26', '#241418'); d.rug(0.5, 1.75, 1.15, 2.5, ['#7a2430', '#c9983f', '#3a1420']); d.plant(3.05, 0, Z - 0.5, 1.25, '#8a6a30', '#48704a');
  for (const x of [2.15, -2.6]) { const g = d.spot(x, 1.72, Z - 0.03, Math.PI); box(g, 0.1, 0.26, 0.03, brass, 0, 0, 0.015); rod(g, [0, -0.04, 0.03], [0, -0.04, 0.13], 0.012, brass); add(g, new THREE.CylinderGeometry(0.11, 0.055, 0.2, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#f0c98a', emissive: '#ffb45c', emissiveIntensity: 1, side: THREE.DoubleSide }), 0, 0.07, 0.13).castShadow = false; const l = new THREE.PointLight('#ffae5e', 1.8, 2.6, 1.6); l.position.set(x, 2.0, Z - 0.3); scene.add(l); }
  for (const z of [-0.5, 0.9, 2.3]) { const g = d.spot(-2.3, 0, z + SHIFT - 0.9); d.lathe(g, [[0, 0], [0.15, 0], [0.15, 0.015], [0.04, 0.05], [0.02, 0.08], [0.02, 0.86], [0, 0.86]], brass); ball(g, 0.04, brass, 0, 0.89, 0); }
  for (const z of [-0.5, 0.9]) { const z0 = z + SHIFT - 0.9; let a: [number, number, number] = [-2.3, 0.82, z0]; for (let i = 1; i <= 10; i++) { const k = i / 10, b: [number, number, number] = [-2.3, 0.82 - Math.sin(Math.PI * k) * 0.24, z0 + k * 1.4]; rod(d.root, a, b, 0.022, d.paint('#8a2433', { roughness: 0.9 })); a = b; } }
  d.done();

  // WEST: up to five, framed, side by side round the middle however many there are
  works.filter((w) => w.featured).slice(0, FRAMES).forEach((w, i, all) => {
    const g = hotspot(`work:${w.id}`, 3, [-X + 0.09, 1.62, GAP * ((all.length - 1) / 2 - i) + SHIFT], Math.PI / 2);
    cover(kit, g, w, { w: 0.72, h: 1.07 }, papers[i]!, dark);
    for (const s of [-1, 1]) { box(g, 0.035, 1.14, 0.05, brass, s * 0.375, 0, 0); box(g, 0.785, 0.035, 0.05, brass, 0, s * 0.55, 0); }
  });
  // and under them the chest where the rest are kept flat, its drawers latched and its top edged
  const chest = hotspot('screening-room:chest', 3, [-X + 0.3, 0, SHIFT], Math.PI / 2), CHEST = 3.6, ACROSS = 3, DOWN = 4;
  box(chest, CHEST, 0.62, 0.4, wood, 0, 0.37, 0); box(chest, CHEST - 0.12, 0.08, 0.34, dark, 0, 0.04, 0); box(chest, CHEST + 0.05, 0.04, 0.44, rail, 0, 0.7, 0);
  for (let c = 0; c < ACROSS; c++) for (let r = 0; r < DOWN; r++) {
    const w = CHEST / ACROSS, x = (c + 0.5 - ACROSS / 2) * w, y = 0.145 + r * 0.147;
    box(chest, w - 0.05, 0.128, 0.03, rail, x, y, 0.205);
    for (const s of [-0.28, 0.28]) box(chest, 0.13, 0.03, 0.028, brass, x + s, y + 0.01, 0.23);
  }
  rod(chest, [-CHEST / 2, 0.765, 0.2], [CHEST / 2, 0.765, 0.2], 0.011, brass);
  for (let i = 0; i <= ACROSS; i++) box(chest, 0.02, 0.05, 0.02, brass, (i / ACROSS - 0.5) * (CHEST - 0.02), 0.742, 0.2);
  box(scene, 0.06, 0.05, Z * 2, rail, -X + 0.04, 0.92, 0);
  for (let i = 0; i < 9; i++) box(scene, 0.03, 0.62, 0.6, rail, -X + 0.03, 0.54, (i - 4) * 0.74);

  // light: most of it is the screen's
  scene.add(new THREE.HemisphereLight('#b0929f', '#2f1b1e', 0.85));
  const swing = pendant([0, H, 1.35], '#5c1f2c', 7);
  sideLamp('west', hotspot('screening-room:redlamp', 3, [-X + 0.05, 2.56, SHIFT], Math.PI / 2), 1.8);
  sideLamp('east', hotspot('screening-room:greenlamp', 1, [X - 0.05, 2.6, -1.5], -Math.PI / 2), 2.8);
  const glow = new THREE.SpotLight('#8fc0d0', 26, 9, 1.05, 0.7, 1.1);
  glow.position.set(0, 1.9, -Z + 0.5); glow.target.position.set(0, 0.4, 2); scene.add(glow, glow.target);
  const wash = new THREE.SpotLight('#ffe0b0', 10, 7.5, 0.85, 0.8, 1.2);  // picture light on the posters
  wash.position.set(-0.2, 2.95, SHIFT); wash.target.position.set(-X, 1.4, SHIFT); scene.add(wash, wash.target);
  const desk = new THREE.SpotLight('#ffd9a0', 14, 7, 0.8, 0.8, 1.2);     // and one on the cabinet
  desk.position.set(0.6, 2.95, 0.5); desk.target.position.set(X, 0.9, 0.3); scene.add(desk, desk.target);

  // Small parts throw no shadow anyone could see, and drawing them again for the lamp costs more than they do
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.computeBoundingSphere();
    if (o.geometry.boundingSphere!.radius < 0.2) o.castShadow = false;
  });

  return {
    scene, views, hotspots: kit.hotspots,
    update(t, mood) {
      const k = mood.calm ? 0 : 1;
      sea(t * k);
      swing(t, mood.calm);
      winders.forEach((g, i) => { g.rotation.z = Math.sin(t * 0.9 + i) * 0.05 * k; });   // slack film, rocking with the floor
      keeper.update(t, mood);
    },
    dispose: kit.dispose,
  };
}
