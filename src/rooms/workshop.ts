// The workshop: grey-white and daylit, everything clipped down, and one drawing that has never lain flat.
import * as THREE from 'three';
import type { Work } from '../content/types.ts';
import { buildCar } from './car.ts';
import { cover, type Paper } from './covers.ts';
import { buildDraft } from './draft.ts';
import { dressing } from './dressing.ts';
import { makeKit, type Draw } from './kit.ts';
import { buildDoor, buildHatch, buildShell } from './shell.ts';
import { UNTOUCHED, type Outside, type Room, type View } from './types.ts';

/** Where the hatch is in the floor. */
const HATCH: [number, number] = [-0.35, -1.14];
const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 2] },
  { name: 'east', yaw: -Math.PI / 2, eye: [-0.9, 1.6, 0] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.15] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [-0.35, 1.6, 0] },
];
const BOARDS = 3, GAP = 1.05;
/** Blueprint, graph paper, brown paper. */
const papers: Paper[] = [
  { paper: '#2f5d8a', tint: '#264d75', ink: '#eef4f4', grid: '#5f8ab0' },
  { paper: '#e6e4d6', tint: '#d6d9cf', ink: '#25323a', grid: '#a9c0c6' },
  { paper: '#bd9461', tint: '#a97f4f', ink: '#2b1d12' },
];

/** What is sketched under the title, by the id of the project. The canvas is 512 wide and 655 tall. */
const sketches: Record<string, Draw | undefined> = {
  // a home with three stations, and the way round them: B, then A, then C, then back
  'learning-ros2': (g) => {
    g.strokeStyle = '#eef4f4'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round';
    for (const wall of [[[60, 330], [452, 330], [452, 610], [230, 610]], [[150, 610], [60, 610], [60, 330]], [[220, 330], [220, 420]], [[340, 610], [340, 500]], [[340, 440], [452, 440]]]) {
      g.beginPath(); wall.forEach(([x, y], i) => (i ? g.lineTo(x!, y!) : g.moveTo(x!, y!))); g.stroke();
    }
    g.strokeStyle = '#f0a04a'; g.lineWidth = 5; g.setLineDash([15, 13]);
    g.beginPath(); g.moveTo(190, 600); g.bezierCurveTo(180, 500, 120, 480, 290, 460); g.bezierCurveTo(340, 440, 280, 380, 396, 386);   // to B
    g.bezierCurveTo(260, 390, 300, 470, 160, 470); g.bezierCurveTo(100, 460, 110, 420, 122, 396);                                   // back for A
    g.bezierCurveTo(140, 520, 300, 500, 300, 460); g.bezierCurveTo(330, 470, 400, 470, 398, 552); g.stroke(); g.setLineDash([]);      // on to C
    g.font = '700 40px "Source Serif 4 Variable", Georgia, serif'; g.textBaseline = 'middle'; g.textAlign = 'center';
    for (const [name, x, y] of [['A', 122, 384], ['B', 404, 384], ['C', 398, 560]] as const) { g.fillStyle = '#f0a04a'; g.beginPath(); g.arc(x, y, 27, 0, 6.3); g.fill(); g.fillStyle = '#23486c'; g.fillText(name, x, y + 2); }
    g.textAlign = 'left';
  },
  // a head with a cap on it, a wave, and the spine it is meant for
  bsi: (g) => {
    g.strokeStyle = g.fillStyle = '#25323a'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.arc(150, 400, 74, Math.PI * 0.72, Math.PI * 2.12); g.lineTo(236, 446); g.lineTo(216, 452); g.lineTo(214, 482); g.quadraticCurveTo(180, 492, 172, 482); g.lineTo(172, 520); g.stroke();
    g.beginPath(); g.moveTo(92, 446); g.lineTo(96, 520); g.stroke();
    g.fillStyle = '#c4552f'; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.0 + i * 0.155); g.beginPath(); g.arc(150 + Math.cos(a) * 84, 400 + Math.sin(a) * 84, 10, 0, 6.3); g.fill(); }
    g.strokeStyle = '#c4552f'; g.lineWidth = 5; g.beginPath();
    for (let x = 0; x <= 130; x++) g.lineTo(250 + x, 370 + Math.sin(x * 0.29) * 26 * Math.sin(x / 130 * Math.PI)); g.stroke();
    g.beginPath(); g.moveTo(376, 356); g.lineTo(394, 370); g.lineTo(376, 384); g.stroke();
    g.fillStyle = '#25323a'; for (let i = 0; i < 9; i++) { const x = 428 - Math.sin(i / 8 * Math.PI) * 16, y = 330 + i * 32; g.fillRect(x - 21, y, 42, 20); g.fillRect(x + 20, y + 6, 18, 8); }
    g.strokeStyle = '#c4552f'; for (const r of [20, 36]) { g.beginPath(); g.arc(356, 548, r, -0.8, 0.8); g.stroke(); }
    g.fillRect(338, 534, 10, 28);
  },
  // twelve layers of twelve heads, and the six that do the work
  'induction-heads': (g) => {
    const CELL = 23, X = 118, Y = 338, lit = [[5, 5], [5, 1], [6, 9], [7, 10], [7, 2]], centre = ([l, h]: number[]) => [X + h! * CELL + 9, Y + l! * CELL + 9] as const;
    for (let l = 0; l < 12; l++) for (let h = 0; h < 12; h++) { g.globalAlpha = 0.3; g.fillStyle = '#2b1d12'; g.fillRect(X + h * CELL, Y + l * CELL, 18, 18); }
    g.globalAlpha = 1; g.strokeStyle = '#8f2f22'; g.lineWidth = 3;
    for (const at of lit) { g.beginPath(); g.moveTo(...centre([4, 11])); g.lineTo(...centre(at)); g.stroke(); }
    g.fillStyle = '#c23a28'; for (const [l, h] of lit) g.fillRect(X + h! * CELL - 2, Y + l! * CELL - 2, 22, 22);
    g.fillStyle = '#1f5673'; g.fillRect(X + 11 * CELL - 2, Y + 4 * CELL - 2, 22, 22);
  },
};

export function buildWorkshop(works: Work[], now = UNTOUCHED): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1b2226');
  const kit = makeKit(scene, 31);
  const { mat, add, box, cyl, ball, rod, hotspot, texture, strokes, planks, sideLamp, pendant } = kit;

  const steel = mat('#47677f', { roughness: 0.5 }), deep = mat('#2f4759', { roughness: 0.5 }), orange = mat('#d9772e', { roughness: 0.5 }), ash = mat('#b9ab92', { roughness: 0.7 }), pale = mat('#cfc4ac', { roughness: 0.7 });
  const dark = mat('#2a2e31', { roughness: 0.6 }), brass = mat('#b58a45', { roughness: 0.4, metalness: 0.5 }), iron = mat('#8d979d', { roughness: 0.35, metalness: 0.4 }), white = mat('#e8e5da');
  const wall = mat('#ffffff', { map: texture(1024, 512, strokes('#a9b6bb', ['#96a6ad', '#bac4c5', '#a0aeb4', '#c5cbc8', '#8c9ca5', '#b5b8b2'], 900, 190)) });
  const boards: Draw = (g, w, h) => { planks(g, w, h); g.globalAlpha = 0.55; g.fillStyle = '#aeb3ad'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; };
  const floor = mat('#c3c9c8', { map: texture(1024, 1024, boards, [1.4, 1.4]) });
  const X = 3.6, Z = 3.4, H = 3.1;

  const LOW = 1.32, HIGH = 2.44, WIDE = 1.62, hole = new THREE.Path();
  hole.moveTo(-WIDE, LOW); hole.lineTo(-WIDE, HIGH); hole.lineTo(WIDE, HIGH); hole.lineTo(WIDE, LOW); hole.closePath();
  buildShell(kit, { x: X, z: Z, h: H, wall, floor, ceiling: '#6f7a7c', trim: steel, eastHoles: [hole], hatch: HATCH });

  // NORTH: the big desk with the drawing on it, a stool in front, Draft at its left
  const DX = 0.62, desk = new THREE.Group(); desk.position.set(DX, 0, -2.35); scene.add(desk);
  const TILT = 0.62, slope = new THREE.Group(); slope.position.set(0, 1.06, 0); slope.rotation.x = TILT; desk.add(slope);
  box(slope, 2.36, 0.06, 1.3, pale, 0, 0, 0); box(slope, 2.36, 0.07, 0.07, orange, 0, 0.05, 0.62);
  for (const s of [-1, 1]) {
    rod(desk, [s * 0.95, 0.02, 0.45], [s * 0.95, 1.2, -0.3], 0.036, steel); rod(desk, [s * 0.95, 0.02, -0.45], [s * 0.95, 0.88, 0.25], 0.036, steel);
    box(desk, 0.07, 0.05, 1.05, steel, s * 0.95, 0.03, 0); ball(desk, 0.045, brass, s * 0.95, 0.6, 0.06);
  }
  rod(desk, [-0.95, 0.32, 0.26], [0.95, 0.32, 0.26], 0.024, steel);
  for (const [x, m] of [[-1.0, orange], [-0.82, steel], [0.86, orange], [0.98, dark]] as const) { const p = cyl(slope, 0.013, 0.013, 0.2, m, x, 0.095, 0.575, 8); p.rotation.z = Math.PI / 2; }
  const TRI = new THREE.Shape([[0, 0], [0.34, 0], [0, 0.34]].map(([x, y]) => new THREE.Vector2(x, y))); TRI.holes.push(new THREE.Path([[0.06, 0.06], [0.06, 0.2], [0.2, 0.06]].map(([x, y]) => new THREE.Vector2(x, y))));
  const square = add(slope, new THREE.ExtrudeGeometry(TRI, { depth: 0.008, bevelEnabled: false }), mat('#6fa3b8', { roughness: 0.25 }), 0.8, 0.036, 0.42); square.rotation.set(-Math.PI / 2, 0, 0.15);

  const sheet = hotspot('workshop:sheet', 0, [DX - 0.05, 1.06, -2.35]); sheet.rotation.x = TILT;
  const SW = 1.62, SD = 1.02;
  const drawn: Draw = (g, w, h) => {
    g.fillStyle = '#efece0'; g.fillRect(0, 0, w, h);
    g.lineCap = 'round';
    /** The key once more, a little off from the last time. */
    const key = (x: number, y: number, r: number, turn: number, color: string, wide: number) => {
      g.save(); g.translate(x, y); g.rotate(turn); g.strokeStyle = color; g.lineWidth = wide; g.beginPath();
      for (let i = 0; i <= 8; i++) for (const [o, k] of [[-0.3, 0.78], [-0.2, 1], [0.2, 1], [0.3, 0.78]] as const) { const a = (i + o) / 8 * Math.PI * 2; g.lineTo(Math.sin(a) * r * k, Math.cos(a) * r * k); }
      g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.26, 0, 6.3); g.stroke();
      g.beginPath(); g.moveTo(r, -r * 0.13); g.lineTo(r * 3.5, -r * 0.13); g.lineTo(r * 3.5, r * 0.13); g.moveTo(r, r * 0.13); g.lineTo(r * 2.5, r * 0.13);
      for (let i = 0; i < 3; i++) { g.lineTo(r * (2.5 + i * 0.34), r * 0.5); g.lineTo(r * (2.7 + i * 0.34), r * 0.5); g.lineTo(r * (2.7 + i * 0.34), r * 0.13); } g.stroke(); g.restore();
    };
    for (let i = 0; i < 16; i++) { g.globalAlpha = 0.3; g.strokeStyle = '#c3c2b8'; g.lineWidth = 34; g.beginPath(); const x = kit.rnd() * w, y = kit.rnd() * h; g.moveTo(x, y); g.lineTo(x + 150, y - 50 + kit.rnd() * 100); g.stroke(); }
    g.globalAlpha = 0.38; for (let i = 0; i < 7; i++) key(w * 0.29 + (kit.rnd() - 0.5) * 70, h * 0.5 + (kit.rnd() - 0.5) * 70, h * 0.2, (kit.rnd() - 0.5) * 0.24, '#7d8a90', 3);
    g.globalAlpha = 0.6; key(w * 0.82, h * 0.2, h * 0.075, 1.1, '#6d7a80', 3); key(w * 0.14, h * 0.86, h * 0.07, -0.3, '#6d7a80', 3);
    g.globalAlpha = 1; key(w * 0.29, h * 0.5, h * 0.21, 0.02, '#25364a', 6);
    g.strokeStyle = '#c4552f'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.17, h * 0.8); g.lineTo(w * 0.72, h * 0.8); g.moveTo(w * 0.17, h * 0.77); g.lineTo(w * 0.17, h * 0.83); g.moveTo(w * 0.72, h * 0.77); g.lineTo(w * 0.72, h * 0.83); g.stroke();
  };
  // alpha .5 with NoBlending = "keep this sharp" for the paint filter
  const ink = mat('#cfd3d0', { map: texture(1024, 645, drawn), roughness: 0.95, transparent: true, opacity: 0.5, blending: THREE.NoBlending });
  const lay = (proud: number) => {
    const geo = new THREE.PlaneGeometry(SW, SD, proud ? 36 : 1, proud ? 24 : 1), at = geo.attributes.position!;
    if (proud) for (let i = 0; i < at.count; i++) { const x = at.getX(i) / 0.34, y = at.getY(i) / 0.13; at.setZ(i, proud * Math.exp(-(x * x + y * y))); }   // a key's length, crosswise
    geo.computeVertexNormals();
    const p = add(sheet, geo, ink, 0, 0.034, -0.04); p.rotation.x = -Math.PI / 2; return p;
  };
  const bulging = lay(0.1), flat = lay(0);
  for (const [x, z] of [[-0.76, -0.5], [0.76, -0.5], [-0.76, 0.42], [0.76, 0.42]] as const) box(sheet, 0.09, 0.012, 0.06, orange, x, 0.042, z, x * z);
  const sync = (o: Outside) => { flat.visible = o.lit.includes('workshop'); bulging.visible = !flat.visible; };
  sync(now);

  buildHatch(kit, hotspot('workshop:hatch', 0, [HATCH[0], 0, HATCH[1]]), { x: X, z: Z, floor }, '#c3a5ff');
  const stool = hotspot('workshop:stool', 0, [0.6, 0, -1.4]);
  cyl(stool, 0.2, 0.2, 0.05, orange, 0, 0.62, 0, 36); cyl(stool, 0.17, 0.2, 0.03, dark, 0, 0.585, 0, 36); cyl(stool, 0.032, 0.032, 0.56, iron, 0, 0.3, 0, 18);
  for (let i = 0; i < 6; i++) add(stool, new THREE.TorusGeometry(0.035, 0.007, 6, 18), dark, 0, 0.36 + i * 0.035, 0).rotation.x = Math.PI / 2 + 0.12;   // the thread
  add(stool, new THREE.TorusGeometry(0.17, 0.013, 8, 32), iron, 0, 0.24, 0).rotation.x = Math.PI / 2; for (const a of [0, 2.1, 4.2]) rod(stool, [0, 0.24, 0], [Math.cos(a) * 0.17, 0.24, Math.sin(a) * 0.17], 0.01, iron);
  cyl(stool, 0.2, 0.22, 0.03, dark, 0, 0.015, 0, 32); for (let i = 0; i < 6; i++) cyl(stool, 0.018, 0.018, 0.02, brass, Math.cos(i * 1.05) * 0.165, 0.038, Math.sin(i * 1.05) * 0.165, 6);

  const spot = hotspot('workshop:keeper', 0, [-1.34, 0, -1.5], 0.26);
  spot.scale.setScalar(0.96);
  const draft = buildDraft(kit, spot);

  // Earlier versions on a wire, and a rack of rolled sheets
  rod(scene, [-1.0, 2.52, -Z + 0.07], [2.9, 2.52, -Z + 0.07], 0.008, dark);
  for (let i = 0; i < 6; i++) {
    const p = add(scene, new THREE.PlaneGeometry(0.5, 0.31), ink, -0.6 + i * 0.6, 2.33, -Z + 0.085); p.rotation.z = (i % 3 - 1) * 0.035; p.castShadow = false;
    box(scene, 0.03, 0.05, 0.02, orange, -0.6 + i * 0.6, 2.5, -Z + 0.09);
  }
  const rack = new THREE.Group(); rack.position.set(-3.0, 0, -2.85); scene.add(rack);
  box(rack, 0.7, 0.5, 0.5, steel, 0, 0.25, 0); box(rack, 0.74, 0.04, 0.54, orange, 0, 0.51, 0);
  for (let i = 0; i < 9; i++) { const x = (i % 3 - 1) * 0.2, z = (Math.floor(i / 3) - 1) * 0.14, h = 0.7 + kit.rnd() * 0.5; cyl(rack, 0.045, 0.045, h, i % 4 === 1 ? mat('#5d86a8') : white, x, 0.45 + h / 2, z, 16).rotation.z = (kit.rnd() - 0.5) * 0.12; }

  // EAST: the big window over a bench, and the car on it
  const sea = kit.sea(26, 13, [X + 6, 1.6, 0], -Math.PI / 2);
  const panes = hotspot('workshop:window', 1, [X - 0.03, 0, 0], -Math.PI / 2);
  for (const s of [-1, 1]) box(panes, 0.08, HIGH - LOW + 0.16, 0.12, steel, s * (WIDE + 0.04), (HIGH + LOW) / 2, 0);
  for (const y of [LOW - 0.04, HIGH + 0.04]) box(panes, WIDE * 2 + 0.16, 0.08, 0.14, steel, 0, y, 0);
  for (const s of [-1, 1]) box(panes, 0.045, HIGH - LOW, 0.07, steel, s * WIDE / 3, (HIGH + LOW) / 2, 0);
  box(panes, WIDE * 2, 0.045, 0.07, steel, 0, (HIGH + LOW) / 2 + 0.1, 0);
  panes.add(new THREE.Mesh(new THREE.PlaneGeometry(WIDE * 2, HIGH - LOW).translate(0, (HIGH + LOW) / 2, 0), new THREE.MeshBasicMaterial({ visible: false })));
  const TOP = 0.86, bench = new THREE.Group(); bench.position.set(X - 0.44, 0, 0); bench.rotation.y = -Math.PI / 2; scene.add(bench);
  box(bench, 3.9, 0.07, 0.8, ash, 0, TOP - 0.035, 0); box(bench, 3.9, 0.05, 0.03, orange, 0, TOP + 0.01, 0.4);   // with a lip, so that nothing rolls off
  for (const x of [-1.8, 0, 1.8]) for (const z of [-0.3, 0.3]) box(bench, 0.08, TOP - 0.07, 0.08, steel, x, (TOP - 0.07) / 2, z);
  box(bench, 3.7, 0.04, 0.6, ash, 0, 0.22, 0);
  for (const [x, w, h, m] of [[-1.3, 0.5, 0.3, steel], [-0.55, 0.62, 0.24, dark], [0.6, 0.44, 0.34, orange], [1.25, 0.56, 0.26, steel]] as const) { box(bench, w, h, 0.42, m, x, 0.24 + h / 2, 0.02); box(bench, 0.12, 0.03, 0.02, brass, x, 0.24 + h * 0.62, 0.24); }
  // a vice, and a spare wheel leaning on a tin
  box(bench, 0.24, 0.1, 0.2, deep, 1.45, TOP + 0.05, 0.1); for (const x of [-0.07, 0.07]) box(bench, 0.045, 0.16, 0.22, deep, 1.45 + x, TOP + 0.16, 0.1); rod(bench, [1.52, TOP + 0.12, 0.1], [1.72, TOP + 0.12, 0.1], 0.016, iron); rod(bench, [1.7, TOP + 0.02, 0.1], [1.7, TOP + 0.22, 0.1], 0.01, iron);
  cyl(bench, 0.075, 0.075, 0.15, mat('#9db0b4'), -1.4, TOP + 0.075, -0.1); for (const [dx, m] of [[-0.03, orange], [0.0, iron], [0.03, dark]] as const) rod(bench, [-1.4 + dx, TOP + 0.05, -0.1], [-1.4 + dx * 2.4, TOP + 0.33, -0.12], 0.011, m);
  const spare = new THREE.Group(); spare.position.set(-1.12, TOP + 0.1, 0.08); spare.rotation.set(-0.3, 0.3, 0); bench.add(spare); add(spare, new THREE.TorusGeometry(0.075, 0.03, 10, 30), dark, 0, 0, 0); add(spare, new THREE.TorusGeometry(0.052, 0.008, 8, 30), mat('#d63a34'), 0, 0, 0.026); cyl(spare, 0.046, 0.046, 0.02, iron, 0, 0, 0).rotation.x = Math.PI / 2;

  const LONG = 0.8, parked = hotspot('workshop:ros-car', 1, [X - 0.52, TOP, 0.1], Math.PI - 0.72);
  const car = new THREE.Group(); car.scale.setScalar(LONG); parked.add(car);
  const ros = buildCar(kit, car);

  // SOUTH: the door with its ruler, and the wall of tools
  const door = hotspot('workshop:door', 2, [0.5, 0, Z - 0.06], Math.PI);
  buildDoor(kit, door, '#3f647c', orange);
  box(door, 0.06, 0.8, 0.015, mat('#d9b86a'), 0.7, 0.46, 0.05); for (let i = 0; i < 9; i++) box(door, i % 2 ? 0.02 : 0.036, 0.006, 0.004, dark, 0.7 - (i % 2 ? 0.02 : 0.012), 0.1 + i * 0.09, 0.06);
  const pegs = hotspot('workshop:tools', 2, [-1.55, 1.55, Z - 0.05], Math.PI);
  box(pegs, 1.7, 1.3, 0.03, pale, 0, 0, 0); for (const s of [-1, 1]) { box(pegs, 1.76, 0.05, 0.05, steel, 0, s * 0.66, 0); box(pegs, 0.05, 1.36, 0.05, steel, s * 0.86, 0, 0); }
  const outline = mat('#3d5566', { roughness: 0.9 });
  /** A tool made of bars, with its own shape painted a little larger behind it and a clip across. */
  const tool = (x: number, y: number, bars: readonly (readonly [dx: number, dy: number, w: number, h: number, m: THREE.Material])[], clip: number) => {
    for (const [dx, dy, w, h, m] of bars) { box(pegs, w + 0.045, h + 0.045, 0.004, outline, x + dx, y + dy, 0.018).castShadow = false; box(pegs, w, h, 0.045, m, x + dx, y + dy, 0.05); }
    box(pegs, 0.09, 0.025, 0.06, brass, x, y + clip, 0.055);
  };
  tool(-0.62, 0.28, [[0, -0.05, 0.05, 0.42, orange], [0, 0.19, 0.24, 0.09, iron]], -0.02);                     // hammer
  for (const [i, m] of [orange, steel, dark].entries()) tool(-0.3 + i * 0.17, 0.3, [[0, 0.1, 0.055, 0.17, m], [0, -0.09, 0.022, 0.21, iron]], 0.1);   // screwdrivers
  tool(0.5, 0.42, [[0.04, 0, 0.42, 0.1, iron], [-0.24, 0, 0.12, 0.17, orange]], 0);                             // saw
  tool(0.5, 0.13, [[0, 0, 0.42, 0.05, iron], [-0.21, 0, 0.09, 0.12, iron], [0.21, 0, 0.09, 0.12, iron]], 0);   // spanner
  tool(-0.6, -0.36, [[-0.045, 0, 0.035, 0.36, steel], [0.045, 0, 0.035, 0.36, steel], [0, 0.2, 0.11, 0.09, iron]], -0.02);   // pliers
  tool(-0.12, -0.3, [[-0.16, 0, 0.05, 0.44, iron], [0.02, -0.2, 0.4, 0.05, iron]], 0);                         // square
  tool(0.5, -0.3, [[-0.13, 0, 0.06, 0.38, steel], [0, 0.17, 0.3, 0.06, steel], [0, -0.17, 0.3, 0.06, steel], [0.12, -0.05, 0.03, 0.22, iron], [0.12, 0.09, 0.09, 0.03, orange]], 0.17);   // clamp
  const trolley = new THREE.Group(); trolley.position.set(-1.6, 0, Z - 0.36); trolley.rotation.y = Math.PI; scene.add(trolley);
  box(trolley, 1.3, 0.66, 0.5, deep, 0, 0.42, 0); for (let i = 0; i < 3; i++) { box(trolley, 1.2, 0.17, 0.02, steel, 0, 0.21 + i * 0.2, 0.26); box(trolley, 0.4, 0.025, 0.03, brass, 0, 0.24 + i * 0.2, 0.285); }
  for (const x of [-0.55, 0.55]) for (const z of [-0.18, 0.18]) box(trolley, 0.1, 0.09, 0.1, dark, x, 0.045, z);
  const coil = new THREE.Group(); coil.position.set(2.45, 1.5, Z - 0.1); coil.rotation.y = Math.PI; scene.add(coil);
  for (let i = 0; i < 4; i++) { const c = add(coil, new THREE.TorusGeometry(0.25 - i * 0.012, 0.017, 8, 40), i % 2 ? orange : mat('#c96524'), 0, -0.02 * i, 0.02 + i * 0.022); c.rotation.z = i; } box(coil, 0.07, 0.12, 0.14, steel, 0, 0.24, 0.03);

  // Everything else a workshop ends up with
  const d = dressing(kit);
  d.wainscot(X, Z, 0.92, '#7d949c', '#4d6b80', 1.5); d.doormat(0.5, Z - 0.5, '#54585a'); d.extinguisher(1.3, Z - 0.04, Math.PI); d.rolls(1.75, Z - 0.34, '#4d6b80', ['#dfe4dc', '#3f6f93', '#e8dcb8', '#d9e0dd', '#c96f34']); d.broom(2.95, Z - 0.05, Math.PI); d.plant(3.05, 0, -2.75, 1.1, '#c96f34'); d.stool(2.6, 1.55, '#c96f34', 0.56);
  {   // a shelf of jars over the coil of cable
    const g = d.spot(2.15, 2.02, Z - 0.02, Math.PI), m = d.paint('#8a6a48'); box(g, 1.2, 0.035, 0.24, m, 0, 0, 0.12); for (const s of [-1, 1]) { box(g, 0.03, 0.18, 0.03, m, s * 0.48, -0.1, 0.02); rod(g, [s * 0.48, -0.17, 0.03], [s * 0.48, -0.02, 0.2], 0.01, m); }
    ['#c96f34', '#d9d3bd', '#3f6f93', '#8a8f55', '#a93f30', '#e0b34c', '#5a6a70'].forEach((c, i) => { const x = -0.5 + i * 0.165, h = 0.13 + (i % 3) * 0.035; cyl(g, 0.055, 0.055, h, d.paint(c, { roughness: 0.4 }), x, 0.018 + h / 2, 0.12, 20); cyl(g, 0.057, 0.057, 0.025, d.paint('#2a2628'), x, 0.03 + h, 0.12, 20); });
  }
  d.done();

  // WEST: three boards, and the chest they come out of
  works.filter((w) => w.featured).slice(0, BOARDS).forEach((w, i) => {
    const g = hotspot(`work:${w.id}`, 3, [-X + 0.12, 1.72, GAP * (1 - i)], Math.PI / 2), sketch = sketches[w.id];
    cover(kit, g, w, { w: 0.86, h: 1.1 }, { ...papers[i]!, ...(sketch ? { sketch } : {}) }, white);
    box(g, 0.96, 1.2, 0.03, ash, 0, 0, -0.03); for (const s of [-1, 1]) { box(g, 0.1, 0.05, 0.035, brass, s * 0.28, 0.555, 0.02); box(g, 0.035, 0.07, 0.04, dark, s * 0.28, 0.585, 0.02); }
  });
  const chest = hotspot('workshop:drawers', 3, [-X + 0.32, 0, 0], Math.PI / 2), CHEST = 3.2, ROWS = 5;
  box(chest, CHEST, 0.66, 0.5, deep, 0, 0.4, 0); box(chest, CHEST - 0.12, 0.08, 0.44, dark, 0, 0.04, 0); box(chest, CHEST + 0.06, 0.04, 0.55, pale, 0, 0.74, 0);
  for (let c = 0; c < 2; c++) for (let r = 0; r < ROWS; r++) {
    const w = CHEST / 2, x = (c - 0.5) * w, y = 0.146 + r * 0.127;
    box(chest, w - 0.05, 0.108, 0.03, steel, x, y, 0.255); box(chest, w - 0.09, 0.018, 0.012, brass, x, y + 0.044, 0.276);
    for (const s of [-0.5, 0.5]) box(chest, 0.14, 0.024, 0.03, iron, x + s, y - 0.012, 0.28);
    box(chest, 0.16, 0.05, 0.008, white, x, y - 0.008, 0.274);
  }

  // light: a pale evening, a lamp over the desk, and picture light on the three
  scene.add(new THREE.HemisphereLight('#cfe0ea', '#78756f', 1.5));
  const swing = pendant([DX, H, -1.35], '#d9772e', 5);
  sideLamp('west', hotspot('workshop:redlamp', 3, [-X + 0.05, 2.62, 0], Math.PI / 2), 1.3);
  sideLamp('east', hotspot('workshop:greenlamp', 1, [X - 0.05, 2.68, -0.95], -Math.PI / 2), 1.8);
  const dusk = new THREE.SpotLight('#ffa566', 18, 12, 0.6, 0.6, 1.2);
  dusk.position.set(X + 3, 2.9, 0.4); dusk.target.position.set(-1, 0.3, 0); scene.add(dusk, dusk.target);
  const wash = new THREE.SpotLight('#fff0d4', 10, 6.5, 0.85, 0.8, 1.2);
  wash.position.set(-0.6, 2.9, 0); wash.target.position.set(-X, 1.5, 0); scene.add(wash, wash.target);
  const work = new THREE.SpotLight('#fff4e0', 22, 6, 0.42, 0.7, 1.2);     // and one on the car, which has the window behind it
  work.position.set(1.1, 2.95, -0.5); work.target.position.set(X - 0.5, TOP + 0.1, 0.1); scene.add(work, work.target);

  kit.dropSmallShadows();

  return {
    scene, views, hotspots: kit.hotspots, sync,
    update(t, mood) {
      const k = mood.calm ? 0 : 1;
      sea(t * k);
      swing(t, mood.calm);
      ros.update(t, mood.calm);
      draft.update(t, mood);
    },
    dispose: kit.dispose,
  };
}
