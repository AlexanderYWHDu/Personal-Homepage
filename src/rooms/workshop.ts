// The workshop: grey-white and daylit, everything clipped down, and one drawing that has never lain flat.
import * as THREE from 'three';
import type { Work } from '../content/types.ts';
import { buildCar } from './car.ts';
import { cover } from './covers.ts';
import { PAPERS } from './papers.ts';
import { buildDraft } from './draft.ts';
import { dressing, mergeInto } from './dressing.ts';
import { makeKit, type Draw, type P3 } from './kit.ts';
import { bent, cut, own } from './shapes.ts';
import { buildDoor, buildHatch, buildShell } from './shell.ts';
import { grained } from './surface.ts';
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
const papers = PAPERS['workshop:west']!;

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

type Point = readonly [number, number];
const line = (points: readonly Point[]) => points.map(([x, y]) => new THREE.Vector2(x, y));
const round = (x: number, y: number, r: number, tall = r) => new THREE.Path().absellipse(x, y, r, tall, 0, Math.PI * 2, true);
/** Cut out of a plate `deep` thick, seen from the front. `spread` makes it that much bigger all round. */
const plate = (points: readonly Point[], deep: number, holes: THREE.Path[] = [], spread = 0.004): THREE.BufferGeometry => {
  const s = new THREE.Shape(line(points)), edge = Math.min(0.004, deep / 4); s.holes.push(...holes);
  const g = new THREE.ExtrudeGeometry(s, { depth: deep - edge * 2, bevelThickness: edge, bevelSize: spread, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -deep / 2 + edge); return grained(g);
};
/** Whatever hangs together and never moves on its own becomes one piece for each thing it is made of. */
const fold = (o: THREE.Object3D): void => {
  const still = o.children.filter((c) => c instanceof THREE.Mesh && !(c instanceof THREE.InstancedMesh) && !Array.isArray(c.material) && !c.children.length && !Object.keys(c.userData).length), loose = new THREE.Group();
  if (still.length > 1) { loose.add(...still); mergeInto(o, loose); }
  for (const c of [...o.children]) if (c instanceof THREE.Group) fold(c);
};

export function buildWorkshop(works: Work[], now = UNTOUCHED): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1b2226');
  const kit = makeKit(scene, 31), d = dressing(kit), { paint } = d;
  const { mat, stuff, add, box, cyl, ball, rod, hotspot, texture, sideLamp, pendant, under, inside } = kit;
  /** Parts of one thing that is clicked as a whole: built apart, then put in as a handful of pieces. */
  const put = (into: THREE.Object3D, build: (g: THREE.Group) => void) => { const g = new THREE.Group(); build(g); mergeInto(into, g); };

  // Enamelled steel, painted timber, bare metal and bare wood: four things that used to be one blue
  const steel = paint('iron', '#5f859e', { under: '#7d6a5c', worn: 0.4, metalness: 0.15 }), deep = paint('iron', '#41627a', { under: '#8b8f8c', worn: 0.35, metalness: 0.15, foot: 0.15 }), timber = paint('painted', '#8ba0a9', { under: '#a3937a', worn: 0.5, foot: 0.25 });
  const handle = paint('iron', '#737f86', { under: '#b4babb', worn: 0.6, metalness: 0.4, roughness: 0.42 }), orange = paint('painted', '#dd7a30', { under: '#b9b3a4', worn: 0.45 }), scuffed = paint('painted', '#cf6f2c', { under: '#8d9496', worn: 0.85, foot: 0.12 }), iron = paint('iron', '#a3acb0', { under: '#6d655d', worn: 0.2, metalness: 0.45, roughness: 0.38 }), bright = paint('iron', '#c9cfd0', { under: '#e6e8e4', worn: 0.7, metalness: 0.5, roughness: 0.28 });
  const cast = paint('iron', '#7793a3', { under: '#5a5450', worn: 0.35, metalness: 0.15, foot: 0.2 }), rusty = paint('iron', '#8a8078', { under: '#8a4a2a', stain: '#7a3f22', worn: 0.95, metalness: 0.2 }), brass = paint('brass', '#b58a45'), dark = paint('plain', '#2a2e31');
  const ash = paint('wood', '#c2b7a0', { under: '#8d7c62', worn: 0.6 }), oiled = paint('wood', '#a4977f', { under: '#75654c', worn: 0.7 }), pale = paint('wood', '#dcd4c0', { under: '#b3a184', worn: 0.45 }), white = paint('cloth', '#e8e6dc', { worn: 0.15 });
  const X = 3.6, Z = 3.4, H = 3.1, dice = own(47);

  const LOW = 1.32, HIGH = 2.44, WIDE = 1.62, hole = new THREE.Path();
  hole.moveTo(-WIDE, LOW); hole.lineTo(-WIDE, HIGH); hole.lineTo(WIDE, HIGH); hole.lineTo(WIDE, LOW); hole.closePath();
  const PLANK = 0.8, UPRIGHT = 0.54, room = [X, Z, H] as const, wall = stuff('boards', '#e2e6e4', { under: '#c4bcac', stain: '#8d908c', worn: 0.25, scale: UPRIGHT, relief: 0.3, foot: 0.7 }), floor = stuff('boards', '#a3adae', { under: '#97866d', worn: 0.3, scale: PLANK, relief: 0.7 });
  buildShell(kit, { x: X, z: Z, h: H, wall, floor, ceiling: '#dce1de', trim: paint('painted', '#d2d7d4', { under: '#a99c86', worn: 0.45, foot: 0.3 }), eastHoles: [hole], hatch: HATCH });
  scene.traverse((o) => { if (o instanceof THREE.Mesh && o.material === wall) grained(o.geometry as THREE.BufferGeometry, 'y'); });      // boards that stand up
  kit.plane(X * 2, Z * 2, stuff('painted', '#dce1de', { worn: 0, relief: 0.4, room }), [0, H - 0.004, 0], Math.PI / 2, 0);      // pale all over: the shell's own has damp patches
  {   // where the whitewash has gone thin along the grain (it also tells the painter which way a board runs), and knots it never quite covered
    const knot = paint('plain', '#a89c88'), heart = paint('plain', '#80766a'), thin = ['#d0c9bb', '#c4cbcb'].map((c) => paint('wood', c, { room, foot: 0.7, stain: '#a8a294', worn: 0.2 })), B = 0.135 / UPRIGHT;
    for (const [x, z, yaw, long] of [[0, -Z, 0, X], [0, Z, Math.PI, X], [-X, 0, Math.PI / 2, Z], [X, 0, -Math.PI / 2, Z]] as const) {
      const g = d.spot(x, 0, z, yaw), east = yaw === -Math.PI / 2, first = Math.ceil(2.7 * long / B), n = Math.floor(long * 2 / B), left = (i: number) => (first + i) * B - 3.7 * long;
      /** From where to where a board can be seen `at` this far along: not where the window is, nor beside the pencil mark. */
      const bare = (at: number): Point[] => (east && Math.abs(at) < WIDE + 0.15 ? [[0.2, LOW - 0.15], ...(Math.abs(at + 0.72) < 0.4 ? [] : [[HIGH + 0.1, H - 0.06] as const])] : [[0.2, H - 0.06]]);
      for (let i = 0; i < n; i++) for (const side of [0.22, 0.56]) {
        const at = left(i) + B * (side + dice() * 0.2);
        for (const [low, high] of bare(at)) for (let y = low + dice() * 0.3; y < high - 0.2;) {
          const w = 0.02 + dice() * 0.022, tall = Math.min(high - y, 0.6 + dice() * 1.2), bow = (dice() - 0.5) * 0.02;
          add(g, new THREE.ShapeGeometry(new THREE.Shape(line([[0, 0], [w * 0.7, tall * 0.2], [w + bow, tall * 0.55], [w * 0.6, tall * 0.85], [0, tall], [-w * 0.3, tall * 0.7], [bow, tall * 0.35]]))), thin[dice() < 0.5 ? 0 : 1]!, at, y, 0.002).castShadow = false; y += tall * (0.75 + dice() * 0.7);
        }
      }
      for (let i = 0; i < 22; i++) {
        const at = left(Math.floor(dice() * n)) + B * (0.3 + dice() * 0.45), y = 0.3 + dice() * 2.7, r = 0.016 + dice() * 0.016; if (!bare(at).some(([low, high]) => y > low && y < high)) continue;
        for (const [k, m, up] of [[1, knot, 0.004], [0.5, heart, 0.006]] as const) { const o = add(g, new THREE.CircleGeometry(r * k, 10), m, at, y, up); o.scale.y = 1.6; o.castShadow = false; }
      }
    }
  }
  {   // where the grey has been walked off the boards: from the door to the bench, and to the table
    const ways: [Point, Point, number][] = [[[0.5, 3.4], [0.72, 1.7], 0.36], [[0.72, 1.7], [2.2, 0.35], 0.3], [[2.3, -1.25], [2.3, 1.2], 0.27], [[0.72, 1.7], [0.66, -0.7], 0.27], [[0.36, -1.5], [0.95, -1.5], 0.3]], w = 0.135 / PLANK, cell = 0.07;
    const phase = Array.from({ length: 60 }, () => [dice() * 6.3, dice() * 6.3, dice() - 0.5] as const), jag = Array.from({ length: 260 }, () => dice() - 0.5);
    /** How far inside the worn part a point is, on row `r` of the four that make a board: every board has worn in its own way, and the paint has splintered off along the grain. */
    const worn = (x: number, r: number, grow: number) => {
      const n = Math.min(Math.floor(r / 4), Math.ceil(Z / w) - 1), [a, b, e] = phase[n + 30]!, mid = (n + 0.5) * w, off = Math.min(...ways.map(([[ax, az], [bx, bz], wide]) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (mid - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, mid - az - dz * t) - wide; }));
      return Math.min(grow - off + 0.09 * Math.sin(x * 2.3 + a) + 0.03 * Math.sin(x * 6.1 + b) + e * 0.22 + jag[r + 110]! * 0.16, Math.max(Math.abs(x - HATCH[0]), Math.abs(r * w / 4 - HATCH[1])) - 0.49);
    };
    for (const [grow, y, m] of [[0.12, 0.003, stuff('boards', '#a2a59f', { under: '#97866d', worn: 0.7, scale: PLANK, relief: 0.7, room })], [-0.1, 0.005, stuff('boards', '#a99b83', { under: '#bda98a', worn: 0.7, scale: PLANK, relief: 0.8, room })]] as const) {
      const at: number[] = [], grain: number[] = [], faces: number[] = [];
      for (let r = Math.floor(-2.3 / w) * 4; r * w / 4 < Z; r++) for (let x = -0.7; x < 3.2; x += cell) {
        const c = ([[x, r], [x, r + 1], [x + cell, r + 1], [x + cell, r]] as const).map(([a, b]) => [a, Math.min(b * w / 4, Z), worn(a, b, grow)] as const), i = at.length / 3; let k = 0;
        const corner = (a: number, b: number) => { at.push(a, y, b); grain.push(b, a, 0, 0); k++; };
        c.forEach((a, j) => { const b = c[(j + 1) % 4]!; if (a[2] > 0) corner(a[0], a[1]); if (a[2] > 0 !== b[2] > 0) { const t = a[2] / (a[2] - b[2]); corner(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); } });
        for (let j = 2; j < k; j++) faces.push(i, i + j - 1, i + j);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('grain', new THREE.Float32BufferAttribute(grain, 4)); g.setIndex(faces); add(scene, g, m, 0, 0, 0).castShadow = false;
    }
  }

  // NORTH: the big desk with the drawing on it, a stool in front, Draft at its left
  const DX = 0.62, TILT = 0.62;
  {
    const g = d.spot(DX, 0, -2.35), slope = new THREE.Group(); slope.position.set(0, 1.06, 0); slope.rotation.x = TILT; g.add(slope);
    for (let i = 0; i < 4; i++) box(slope, 2.2, 0.058, 0.322, pale, 0, 0.001, -0.4875 + i * 0.325); for (const s of [-1, 1]) box(slope, 0.085, 0.064, 1.31, oiled, s * 1.142, 0, 0);
    // A trough along the front, with every pencil there ever was, worn down one after another
    box(slope, 2.36, 0.03, 0.1, orange, 0, 0.022, 0.692); box(slope, 2.38, 0.085, 0.026, orange, 0, 0.032, 0.75); for (const s of [-1, 1]) box(slope, 0.03, 0.085, 0.12, orange, s * 1.175, 0.032, 0.7);
    let x = -1.12; for (const [i, long] of [0.2, 0.17, 0.185, 0.14, 0.11, 0.09, 0.15, 0.19, 0.12, 0.065, 0.05].entries()) { const y = 0.05, z = 0.7 + (dice() - 0.5) * 0.02, m = [orange, steel, dark, brass][i % 4]!; rod(slope, [x, y, z], [x + long, y, z], 0.0125, m); rod(slope, [x + long, y, z], [x + long + 0.034, y, z], 0.0125, pale, 0.002); x += long + 0.05 + (i === 5 ? 0.24 : 0); }
    // The parallel rule, run up to the top on its wires
    box(slope, 2.12, 0.02, 0.075, paint('painted', '#a9c3cf', { under: '#dfe6e4', worn: 0.5, relief: 0.3 }), 0, 0.045, -0.606); for (const s of [-1, 1]) { box(slope, 0.07, 0.035, 0.1, iron, s * 1.075, 0.05, -0.606); rod(slope, [s * 1.142, 0.042, -0.62], [s * 1.142, 0.042, 0.6], 0.005, iron); for (const z of [-0.625, 0.61]) { cyl(slope, 0.026, 0.026, 0.018, brass, s * 1.142, 0.042, z, 16); } }
    const square = add(slope, plate([[0, 0], [0.34, 0], [0, 0.34]], 0.012, [new THREE.Path(line([[0.06, 0.06], [0.06, 0.2], [0.2, 0.06]]))], 0.002), paint('plain', '#6fa9c2', { roughness: 0.25 }), 0.76, 0.038, 0.42); square.rotation.set(-Math.PI / 2, 0, 0.15);
    for (const [s, z] of [[1, -0.2], [-1, 0.12]] as const) {   // and two clamps, so that the board stays where it was put
      const c = new THREE.Group(); c.position.set(s * 1.15, 0, z); c.scale.x = s; slope.add(c); add(c, plate([[-0.09, 0.07], [0.08, 0.07], [0.08, -0.15], [-0.09, -0.15], [-0.09, -0.11], [0.04, -0.11], [0.04, 0.036], [-0.09, 0.036]], 0.05), orange, 0, 0, 0);
      rod(c, [-0.06, -0.24, 0], [-0.06, -0.036, 0], 0.012, iron); cyl(c, 0.024, 0.024, 0.012, iron, -0.06, -0.038, 0, 14); rod(c, [-0.11, -0.23, 0], [-0.01, -0.23, 0], 0.007, iron);
    }
    // The stand: two cast columns on long feet, an arch between them, and the wheel that tips the board
    for (const s of [-1, 1]) {
      d.lathe(g, [[0, 0.1], [0.085, 0.1], [0.085, 0.13], [0.055, 0.16], [0.05, 0.2], [0.062, 0.215], [0.05, 0.23], [0.04, 0.5], [0.052, 0.52], [0.052, 0.54], [0.04, 0.56], [0.042, 0.72], [0.075, 0.76], [0, 0.76]], cast, s * 0.82, 0, 0, 20);
      add(g, cut([[-0.5, 0], [-0.38, 0], [-0.34, 0.035], [0.34, 0.035], [0.38, 0], [0.5, 0], [0.5, 0.045], [0.4, 0.075], [0.14, 0.115], [-0.14, 0.115], [-0.4, 0.075], [-0.5, 0.045]], 0.1), cast, s * 0.82, 0, 0); for (const z of [-0.45, 0.45]) ball(g, 0.017, iron, s * 0.82, 0.055, z);
      rod(g, [s * 0.82, 0.45, 0.02], [s * 0.82, 0.83, 0.32], 0.02, iron); box(g, 0.13, 0.06, 0.2, cast, s * 0.82, 0.92, 0.04).rotation.x = TILT; rod(g, [s * 0.82, 0.7, 0], [s * 0.82, 1.0, 0], 0.034, cast);
    }
    const arch: Point[] = [[-0.8, 0.52], [0.8, 0.52], [0.8, 0.24], ...Array.from({ length: 13 }, (_, i) => [0.72 * Math.cos(i / 12 * Math.PI), 0.24 + 0.17 * Math.sin(i / 12 * Math.PI)] as const), [-0.8, 0.24]]; add(g, plate(arch, 0.035, [round(0, 0.465, 0.034), ...[-1, 1].flatMap((s) => [round(s * 0.17, 0.462, 0.075, 0.028), round(s * 0.4, 0.45, 0.085, 0.04), round(s * 0.65, 0.41, 0.075, 0.06)])]), cast, 0, 0, 0);
    rod(g, [-0.82, 0.2, 0.2], [0.82, 0.2, 0.2], 0.022, bright); for (const s of [-1, 1]) rod(g, [s * 0.82, 0.2, 0], [s * 0.82, 0.2, 0.2], 0.016, cast);
    const wheel = new THREE.Group(); wheel.position.set(0.82, 0.55, 0.12); g.add(wheel); add(wheel, new THREE.TorusGeometry(0.115, 0.015, 8, 30), orange, 0, 0, 0); cyl(wheel, 0.028, 0.028, 0.09, iron, 0, 0, -0.03, 16).rotation.x = Math.PI / 2; for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; rod(wheel, [0, 0, 0], [Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0], 0.01, orange); } rod(wheel, [0.085, 0.075, 0], [0.085, 0.075, 0.07], 0.012, pale);
    under(DX, -2.35, 1.9, 1.0, 0.65);
  }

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
  put(sheet, (g) => { for (const [x, z] of [[-0.76, -0.5], [0.76, -0.5], [-0.76, 0.42], [0.76, 0.42]] as const) { box(g, 0.1, 0.012, 0.06, scuffed, x, 0.042, z, x * z); cyl(g, 0.014, 0.014, 0.012, iron, x, 0.052, z, 10); } });
  const sync = (o: Outside) => { flat.visible = o.lit.includes('workshop'); bulging.visible = !flat.visible; };
  sync(now);

  buildHatch(kit, hotspot('workshop:hatch', 0, [HATCH[0], 0, HATCH[1]]), { x: X, z: Z, floor }, '#c3a5ff');
  put(hotspot('workshop:stool', 0, [0.6, 0, -1.4]), (g) => {   // it was made to go up and down, and has rusted where it stood
    d.lathe(g, [[0, 0.6], [0.185, 0.6], [0.203, 0.61], [0.203, 0.634], [0.19, 0.643], [0.165, 0.641], [0.1, 0.627], [0, 0.619]], paint('painted', '#d6742d', { under: '#b8693a', worn: 0.5 }), 0, 0, 0, 36); add(g, new THREE.TorusGeometry(0.197, 0.011, 6, 36), cast, 0, 0.606, 0).rotation.x = Math.PI / 2; cyl(g, 0.15, 0.09, 0.03, dark, 0, 0.585, 0, 28);
    cyl(g, 0.026, 0.026, 0.32, rusty, 0, 0.42, 0, 16); add(g, bent(Array.from({ length: 41 }, (_, i): P3 => { const a = i * 1.05; return [Math.cos(a) * 0.029, 0.31 + i * 0.0064, Math.sin(a) * 0.029]; }), 0.0085, 120), rusty, 0, 0, 0);
    d.lathe(g, [[0, 0.02], [0.2, 0.02], [0.215, 0.035], [0.12, 0.06], [0.06, 0.09], [0.043, 0.13], [0.04, 0.27], [0.056, 0.285], [0.056, 0.31], [0, 0.31]], cast, 0, 0, 0, 28);
    add(g, new THREE.TorusGeometry(0.175, 0.014, 8, 32), bright, 0, 0.21, 0).rotation.x = Math.PI / 2; for (const a of [0.4, 2.5, 4.6]) rod(g, [0, 0.21, 0], [Math.cos(a) * 0.17, 0.21, Math.sin(a) * 0.17], 0.011, cast);
    cyl(g, 0.225, 0.235, 0.022, cast, 0, 0.011, 0, 32); for (let i = 0; i < 6; i++) cyl(g, 0.02, 0.02, 0.026, i % 3 ? iron : rusty, Math.cos(i * 1.05) * 0.185, 0.046, Math.sin(i * 1.05) * 0.185, 6);
    const ring = add(g, new THREE.RingGeometry(0.22, 0.258, 30), paint('plain', '#80685a'), 0, 0.0065, 0); ring.rotation.x = -Math.PI / 2;
  });

  const spot = hotspot('workshop:keeper', 0, [-1.34, 0, -1.5], 0.26);
  spot.scale.setScalar(0.96);
  const draft = buildDraft(kit, spot); fold(spot); under(-1.34, -1.5, 0.75, 0.75, 0.3);

  {   // earlier versions on a wire, and a bin of rolled sheets
    const g = d.spot(0, 0, -Z), WIRE = 2.78; rod(g, [-1.35, WIRE, 0.07], [2.95, WIRE, 0.07], 0.008, dark); for (const x of [-1.35, 2.95]) { cyl(g, 0.035, 0.035, 0.03, iron, x, WIRE, 0.015, 14).rotation.x = Math.PI / 2; rod(g, [x, WIRE, 0.01], [x, WIRE, 0.08], 0.012, iron); }
    for (let i = 0; i < 6; i++) {
      const x = -0.95 + i * 0.7, geo = new THREE.PlaneGeometry(0.5, 0.31, 1, 6), at = geo.attributes.position!; for (let k = 0; k < at.count; k++) { const u = 0.5 - at.getY(k) / 0.31; at.setZ(k, u * u * (0.03 + (i * 5 % 4) * 0.014)); } geo.computeVertexNormals();
      const p = add(scene, geo, ink, x, WIRE - 0.19, -Z + 0.075); p.rotation.z = (i % 3 - 1) * 0.035; p.castShadow = false;
      for (const s of [-0.17, 0.17]) { box(g, 0.026, 0.075, 0.026, i % 2 ? pale : orange, x + s, WIRE - 0.022 + s * (i % 3 - 1) * 0.035, 0.085); }
    }
    const bin = d.spot(-3.0, 0, -2.85); box(bin, 0.68, 0.46, 0.48, steel, 0, 0.27, 0); for (const [y, m] of [[0.07, deep], [0.3, deep], [0.5, orange]] as const) box(bin, 0.73, y > 0.4 ? 0.045 : 0.03, 0.53, m, 0, y, 0); for (const x of [-0.3, 0.3]) for (const z of [-0.19, 0.19]) cyl(bin, 0.03, 0.03, 0.05, dark, x, 0.025, z, 12); box(bin, 0.14, 0.05, 0.02, brass, 0.0, 0.41, 0.25);
    for (let i = 0; i < 9; i++) {   // hollow at the top, as rolled paper is, and held by a band
      const roll = new THREE.Group(), h = 0.62 + dice() * 0.5, r = i % 4 === 1 ? 0.034 : 0.046, m = i % 4 === 1 ? paint('cloth', '#5d8cb0') : i === 6 ? paint('cloth', '#d8c7a0') : white; roll.position.set((i % 3 - 1) * 0.2, 0.5, (Math.floor(i / 3) - 1) * 0.14); roll.rotation.set((dice() - 0.5) * 0.1, 0, (dice() - 0.5) * 0.14); bin.add(roll);
      d.lathe(roll, [[r, 0], [r, h], [r * 0.82, h], [r * 0.82, h - 0.05]], m, 0, 0, 0, 16); cyl(roll, r * 0.82, r * 0.82, 0.01, paint('plain', '#5c5f5f'), 0, h - 0.035, 0, 14); add(roll, new THREE.TorusGeometry(r * 0.55, 0.006, 5, 14, 4.6), m, 0, h - 0.012, 0).rotation.x = Math.PI / 2; cyl(roll, r + 0.004, r + 0.004, 0.03, i % 2 ? orange : dark, 0, h * (0.45 + dice() * 0.3), 0, 16);
    }
    under(-3.0, -2.85, 0.68, 0.48, 0.7);
  }

  // EAST: the big window over a bench, and the car on it
  const sea = kit.sea(26, 13, [X + 6, 1.6, 0], -Math.PI / 2), MID = (HIGH + LOW) / 2;
  const panes = hotspot('workshop:window', 1, [X - 0.03, 0, 0], -Math.PI / 2);
  put(panes, (g) => {
    // (the rail along the top is narrower: the lamp hangs on the wall over it)
    for (const s of [-1, 1]) box(g, 0.09, HIGH - LOW + 0.15, 0.12, steel, s * (WIDE + 0.045), MID - 0.015, 0); for (const [y, h] of [[LOW - 0.045, 0.09], [HIGH + 0.03, 0.06]] as const) box(g, WIDE * 2 + 0.18, h, 0.12, steel, 0, y, 0);
    for (const s of [-1, 1]) for (const [w, t, z] of [[0.06, 0.022, 0.035], [0.024, 0.09, -0.01]] as const) box(g, w, HIGH - LOW, t, steel, s * WIDE / 3, MID, z); for (const [h, t, z] of [[0.06, 0.022, 0.037], [0.024, 0.09, -0.01]] as const) box(g, WIDE * 2, h, t, steel, 0, MID + 0.1, z);
    for (const x of [-WIDE - 0.045, WIDE + 0.045]) for (let i = 0; i < 4; i++) ball(g, 0.016, deep, x, LOW + 0.1 + i * (HIGH - LOW - 0.2) / 3, 0.062); for (const y of [LOW - 0.05, HIGH + 0.033]) for (let i = 0; i < 9; i++) ball(g, 0.016, deep, (i - 4) * 0.39, y, 0.062);
    for (const x of [-WIDE / 3 * 2, WIDE / 3 * 2]) { box(g, 0.06, 0.028, 0.02, brass, x, MID + 0.1, 0.055); rod(g, [x, MID + 0.1, 0.07], [x + 0.1, MID + 0.045, 0.075], 0.011, brass); }      // a catch on each side
    box(g, WIDE * 2 + 0.36, 0.045, 0.17, pale, 0, LOW - 0.115, 0.05); for (const x of [-1.5, -0.75, 0.75, 1.5]) add(g, cut([[-0.03, 0], [0.09, 0], [0.09, -0.02], [0, -0.12], [-0.03, -0.12]], 0.04), timber, x, LOW - 0.14, 0);
  });
  put(panes, (g) => {   // how thick the wall is
    for (const s of [-1, 1]) box(g, 0.02, HIGH - LOW, 0.16, timber, s * (WIDE + 0.01), MID, -0.12); for (const y of [LOW - 0.01, HIGH + 0.01]) box(g, WIDE * 2, 0.02, 0.16, timber, 0, y, -0.12); g.traverse((o) => { o.castShadow = false; });
  });
  panes.add(new THREE.Mesh(new THREE.PlaneGeometry(WIDE * 2, HIGH - LOW).translate(0, MID, 0), new THREE.MeshBasicMaterial({ visible: false })));

  const TOP = 0.86;
  {
    const g = d.spot(X - 0.44, 0, 0, -Math.PI / 2), plank = paint('wood', '#aa9f8a', { under: '#7d6e57', worn: 0.7 }), wood = [plank, oiled, plank];
    // Three thick boards, a well behind them for what is being used, and a lip so that nothing rolls off
    for (let i = 0; i < 3; i++) box(g, 3.86, 0.1, 0.183, wood[i]!, 0, TOP - 0.05, -0.007 + i * 0.186); box(g, 3.86, 0.1, 0.05, plank, 0, TOP - 0.05, -0.375); box(g, 3.86, 0.02, 0.27, oiled, 0, TOP - 0.075, -0.225); box(g, 1.24, 0.098, 0.25, plank, 0.1, TOP - 0.05, -0.225); for (const s of [-1, 1]) box(g, 0.07, 0.115, 0.89, oiled, s * 1.95, TOP - 0.055, 0.035); box(g, 3.97, 0.055, 0.03, scuffed, 0, TOP - 0.005, 0.475);
    const scar = paint('plain', '#5a4d3d'), burnt = paint('plain', '#3a322b'), glue = paint('plain', '#dcd7c6'), mark = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, z: number, turn = 0) => { const o = add(g, geo, m, x, TOP + 0.0015, z); o.rotation.set(-Math.PI / 2, 0, turn); o.castShadow = false; };
    for (const [x, z, long, turn] of [[-0.62, 0.3, 0.2, 1.5], [-0.55, 0.28, 0.16, 1.62], [0.86, 0.3, 0.22, 1.4], [0.95, 0.26, 0.14, 1.75], [1.15, 0.1, 0.3, 0.3], [-1.0, 0.0, 0.26, -0.2], [0.8, 0.05, 0.2, 0.7], [-0.42, 0.02, 0.18, 0.5]] as const) mark(new THREE.PlaneGeometry(long, 0.013), scar, x, z, turn);
    mark(new THREE.CircleGeometry(0.036, 14), burnt, 0.98, 0.14); mark(new THREE.CircleGeometry(0.022, 12), burnt, 1.06, 0.18); mark(new THREE.RingGeometry(0.04, 0.052, 22), scar, -0.9, 0.24); mark(new THREE.CircleGeometry(0.045, 14), glue, -1.62, 0.28); mark(new THREE.CircleGeometry(0.02, 10), glue, -1.55, 0.31); mark(new THREE.CircleGeometry(0.15, 22), paint('wood', '#6d6352'), 1.42, 0.17);      // oil, under the vice
    // Painted legs with a brace, a run of shallow drawers, and slats to put boxes on
    for (const x of [-1.8, 0, 1.8]) { for (const z of [-0.3, 0.3]) box(g, 0.1, TOP - 0.1, 0.1, timber, x, (TOP - 0.1) / 2, z); box(g, 0.05, 0.09, 0.52, timber, x, 0.17, 0); } for (const x of [-1.8, 1.8]) { const s = Math.sign(x), o = box(g, 0.05, 0.42, 0.035, timber, x - s * 0.17, 0.42, -0.3); o.rotation.z = s * 0.72; }
    for (const s of [-1, 1]) for (const k of [0, 1]) { const x = s * (0.5 + k * 0.82), y = TOP - 0.17; box(g, 0.8, 0.13, 0.03, timber, x, y, 0.335); box(g, 0.74, 0.1, 0.02, paint('painted', '#a7b7bc', { under: '#a3937a', worn: 0.6 }), x, y, 0.352); add(g, cut([[0, 0.02], [0.02, 0.018], [0.034, 0], [0.036, -0.02], [0.028, -0.02], [0.022, 0], [0, 0.006]], 0.13), handle, x, y + 0.004, 0.362); }
    for (let i = 0; i < 4; i++) box(g, 3.66, 0.028, 0.13, ash, 0, 0.225, -0.24 + i * 0.16); box(g, 3.7, 0.05, 0.03, timber, 0, 0.225, 0.34);
    // Four boxes, each strapped to the shelf
    for (const [x, w, h, m, end] of [[-1.3, 0.54, 0.26, steel, iron], [-0.55, 0.66, 0.22, pale, deep], [0.6, 0.46, 0.27, orange, iron], [1.25, 0.6, 0.23, deep, iron]] as const) {
      const y = 0.24; box(g, w, h, 0.4, m, x, y + h / 2, 0.06); box(g, w + 0.025, 0.045, 0.425, m, x, y + h - 0.01, 0.06); box(g, w + 0.005, 0.012, 0.405, dark, x, y + h - 0.042, 0.06); for (const s of [-1, 1]) for (const t of [0.03, h - 0.075]) box(g, 0.055, 0.055, 0.012, end, x + s * (w / 2 - 0.03), y + t, 0.263);
      add(g, bent([[x - 0.07, y + h * 0.52, 0.262], [x - 0.065, y + h * 0.42, 0.295], [x + 0.065, y + h * 0.42, 0.295], [x + 0.07, y + h * 0.52, 0.262]], 0.011, 16), end, 0, 0, 0); for (const s of [-1, 1]) box(g, 0.03, 0.03, 0.014, end, x + s * 0.07, y + h * 0.54, 0.264); box(g, 0.035, 0.008, 0.44, dark, x + w * 0.3, y + h + 0.016, 0.06); box(g, 0.035, h, 0.008, dark, x + w * 0.3, y + h / 2, 0.272);
    }
    under(X - 0.44, 0, 0.7, 3.8, 0.75); const bay = new THREE.Group(); bay.position.set(X - 0.44, 0.43, 0); bay.rotation.y = -Math.PI / 2; inside(bay, 3.66, 0.38, 0.62, 0.75);

    // A vice on a swivel, its jaws bright and everything else chipped
    const vice = new THREE.Group(); vice.position.set(1.42, TOP, 0.17); g.add(vice); cyl(vice, 0.1, 0.112, 0.022, deep, 0, 0.011, 0, 24); cyl(vice, 0.066, 0.074, 0.04, deep, -0.01, 0.04, 0, 20); for (const a of [0.8, 2.4, 3.9, 5.5]) cyl(vice, 0.013, 0.013, 0.016, iron, Math.cos(a) * 0.088, 0.028, Math.sin(a) * 0.088, 6);
    add(vice, plate([[-0.09, 0.06], [0.05, 0.06], [0.05, 0.155], [0.028, 0.185], [0.028, 0.275], [-0.035, 0.275], [-0.042, 0.195], [-0.07, 0.165], [-0.125, 0.158], [-0.14, 0.12]], 0.13), deep, 0, 0, 0); add(vice, plate([[0.1, 0.06], [0.175, 0.06], [0.2, 0.085], [0.2, 0.15], [0.165, 0.185], [0.155, 0.275], [0.1, 0.275]], 0.13), deep, 0, 0, 0);
    box(vice, 0.17, 0.075, 0.1, iron, 0.09, 0.11, 0); for (const x of [0.036, 0.092]) box(vice, 0.024, 0.09, 0.17, bright, x, 0.252, 0); box(vice, 0.1, 0.012, 0.1, bright, -0.1, 0.166, 0); cyl(vice, 0.03, 0.03, 0.03, iron, 0.21, 0.115, 0, 16).rotation.z = Math.PI / 2; rod(vice, [0.22, 0.115, 0], [0.315, 0.115, 0], 0.019, iron); rod(vice, [0.295, 0.0, 0.04], [0.295, 0.23, -0.03], 0.014, handle); for (const [y, z] of [[0.0, 0.04], [0.23, -0.03]] as const) ball(vice, 0.02, iron, 0.295, y + 0.012, z);

    // A plane, strapped to a board of its own between two stops, and what it took off
    const plane = new THREE.Group(), cherry = paint('wood', '#7d4a2c', { under: '#a8713f', worn: 0.6 }); plane.position.set(-0.66, TOP, 0.16); plane.scale.setScalar(1.45); g.add(plane); box(plane, 0.47, 0.012, 0.13, ash, 0, 0.006, 0); for (const s of [-1, 1]) box(plane, 0.018, 0.034, 0.13, scuffed, s * 0.222, 0.017, 0); box(plane, 0.39, 0.012, 0.085, dark, 0, 0.018, 0);
    for (const s of [-1, 1]) add(plane, plate([[-0.17, 0.02], [0.18, 0.02], [0.16, 0.045], [0.06, 0.088], [-0.05, 0.088], [-0.11, 0.045]], 0.012), deep, 0, 0, s * 0.036); box(plane, 0.32, 0.03, 0.062, deep, 0, 0.036, 0); const blade = box(plane, 0.013, 0.15, 0.056, bright, -0.005, 0.105, 0); blade.rotation.z = 0.75; box(plane, 0.05, 0.03, 0.05, orange, 0.03, 0.083, 0).rotation.z = 0.75;
    add(plane, plate([[-0.165, 0.04], [-0.09, 0.04], [-0.095, 0.08], [-0.08, 0.13], [-0.105, 0.17], [-0.15, 0.165], [-0.13, 0.115], [-0.15, 0.07]], 0.032), cherry, 0, 0, 0); d.lathe(plane, [[0, 0.045], [0.014, 0.045], [0.014, 0.068], [0.03, 0.09], [0.028, 0.112], [0, 0.12]], cherry, 0.14, 0, 0, 16); for (const s of [-1, 1]) box(plane, 0.022, 0.05, 0.006, dark, 0.088, 0.036, s * 0.046); box(plane, 0.022, 0.006, 0.1, dark, 0.088, 0.063, 0);
    const shaving = paint('plain', '#c0ae8c', { side: THREE.DoubleSide }); for (let i = 0; i < 6; i++) { const r = 0.011 + dice() * 0.011, curl = add(g, new THREE.CylinderGeometry(r, r * 1.3, 0.03 + dice() * 0.03, 10, 1, true, dice() * 6, 3 + dice() * 2.4), shaving, -1.1 + dice() * 1.0, r + 0.006, 0.56 + dice() * 0.35); curl.rotation.set(0, dice() * 3, Math.PI / 2); curl.castShadow = false; }
    // A tin of pencils and brushes, and a spare wheel leaning on it
    cyl(g, 0.075, 0.07, 0.15, white, -1.42, TOP + 0.075, 0.0, 24); for (const y of [0.008, 0.148]) add(g, new THREE.TorusGeometry(0.075, 0.007, 6, 24), deep, -1.42, TOP + y, 0.0).rotation.x = Math.PI / 2; for (const [i, m] of [orange, iron, dark, brass, steel].entries()) { const a = i * 1.3, dx = Math.cos(a), dz = Math.sin(a); rod(g, [-1.42 + dx * 0.03, TOP + 0.05, dz * 0.03], [-1.42 + dx * 0.075, TOP + 0.27 + i % 3 * 0.035, dz * 0.06], 0.012, m); } cyl(g, 0.03, 0.016, 0.06, pale, -1.42 + 0.085, TOP + 0.33, 0.005, 10);
    const spare = new THREE.Group(), tyre = paint('plain', '#2a2b2d', { roughness: 0.95, dust: 0.6 }); spare.position.set(-1.12, TOP + 0.104, 0.1); spare.rotation.set(-0.3, 0.3, 0); g.add(spare); add(spare, new THREE.TorusGeometry(0.075, 0.03, 10, 30), tyre, 0, 0, 0); add(spare, new THREE.TorusGeometry(0.052, 0.009, 8, 30), paint('plain', '#d63a34'), 0, 0, 0.026); cyl(spare, 0.046, 0.046, 0.02, iron, 0, 0, 0).rotation.x = Math.PI / 2; for (let i = 0; i < 18; i++) for (const s of [-1, 1]) { const a = (i + s * 0.25) * 0.349, b = box(spare, 0.02, 0.014, 0.026, tyre, Math.sin(a) * 0.103, Math.cos(a) * 0.103, s * 0.015); b.rotation.z = -a; }
    // Chisels in a rack under the sill, against something dark, and what lies in the well
    box(g, 0.6, 0.23, 0.012, deep, 1.02, 0.965, -0.433); box(g, 0.56, 0.05, 0.05, ash, 1.02, 1.04, -0.405); box(g, 0.56, 0.018, 0.055, scuffed, 1.02, 1.074, -0.402); for (let i = 0; i < 6; i++) { const x = 0.8 + i * 0.088; box(g, 0.026 + i * 0.004, 0.13, 0.008, bright, x, 0.96, -0.376); d.lathe(g, [[0, 0], [0.011, 0], [0.018, 0.03], [0.017, 0.08], [0.012, 0.1], [0, 0.102]], i % 3 === 1 ? steel : i % 3 ? oiled : orange, x, 1.075, -0.385, 12); }
    rod(g, [-1.8, TOP - 0.05, -0.2], [-1.45, TOP - 0.05, -0.25], 0.012, orange); rod(g, [-1.25, TOP - 0.05, -0.26], [-0.85, TOP - 0.05, -0.22], 0.01, iron); box(g, 0.2, 0.03, 0.06, steel, 1.0, TOP - 0.05, -0.22, 0.2); rod(g, [1.35, TOP - 0.05, -0.2], [1.7, TOP - 0.05, -0.24], 0.014, scuffed);
  }

  const LONG = 0.8, parked = hotspot('workshop:ros-car', 1, [X - 0.52, TOP, 0.1], Math.PI - 0.72);
  const car = new THREE.Group(); car.scale.setScalar(LONG); car.userData.thing = true; parked.add(car);      // the same car as in your hands
  const ros = buildCar(kit, car); fold(car);

  // SOUTH: the door with its ruler, and the wall of tools
  const door = hotspot('workshop:door', 2, [0.5, 0, Z - 0.06], Math.PI);
  buildDoor(kit, door, '#5a8099', scuffed);
  box(door, 0.06, 0.86, 0.015, paint('wood', '#dcc07a', { worn: 0.6, foot: 0.12 }), 0.7, 0.43, 0.05); for (const y of [0.055, 0.843]) cyl(door, 0.01, 0.01, 0.01, dark, 0.712, y, 0.06, 10).rotation.x = Math.PI / 2; for (let i = 0; i < 9; i++) box(door, i % 2 ? 0.02 : 0.036, 0.006, 0.004, dark, 0.7 - (i % 2 ? 0.02 : 0.012), 0.1 + i * 0.09, 0.06); fold(door);
  put(hotspot('workshop:tools', 2, [-1.55, 1.55, Z - 0.05], Math.PI), (g) => {
    for (let i = 0; i < 6; i++) box(g, 0.28, 1.3, 0.03, paint('painted', '#e6e4d8', { under: '#c3b8a2', worn: 0.35 }), (i - 2.5) * 0.283, 0, 0); for (const s of [-1, 1]) { box(g, 1.8, 0.06, 0.055, timber, 0, s * 0.665, 0.005); box(g, 0.06, 1.38, 0.055, timber, s * 0.875, 0, 0.005); for (const t of [-1, 1]) ball(g, 0.014, iron, s * 0.875, t * 0.665, 0.034); }
    const outline = paint('painted', '#4d7188', { worn: 0.15, relief: 0.4 }), oak = paint('wood', '#b98a58', { worn: 0.6, under: '#dcb888' });
    /** A tool, with its own shape painted a little larger behind it and a clip across. */
    const tool = (x: number, y: number, parts: readonly (readonly [Point[], THREE.Material | null, number, THREE.Path[]?])[], [cx, cy, wide]: readonly [number, number, number]) => {
      for (const [points, m, thick, holes] of parts) { add(g, plate(points, 0.004, [], 0.024), outline, x, y, 0.018).castShadow = false; if (m) add(g, plate(points, thick, holes, 0.003), m, x, y, 0.024 + thick / 2); }
      box(g, wide, 0.022, 0.012, brass, x + cx, y + cy, 0.072); for (const s of [-1, 1]) box(g, 0.012, 0.022, 0.055, brass, x + cx + s * wide / 2, y + cy, 0.046);
    };
    tool(-0.64, 0.27, [[[[-0.02, -0.29], [0.02, -0.29], [0.026, -0.14], [0.015, 0.13], [-0.015, 0.13], [-0.026, -0.14]], orange, 0.036], [[[-0.135, 0.115], [-0.1, 0.115], [-0.094, 0.135], [-0.03, 0.14], [0.03, 0.135], [0.09, 0.115], [0.135, 0.055], [0.15, 0.065], [0.12, 0.15], [0.055, 0.195], [-0.03, 0.2], [-0.094, 0.19], [-0.1, 0.21], [-0.135, 0.21]], iron, 0.045]], [0, -0.05, 0.07]);
    for (const [i, m] of [orange, steel, dark].entries()) { const x = -0.38 + i * 0.13; tool(x, 0.28, [[[[-0.024, 0.02], [0.024, 0.02], [0.026, 0.17], [-0.026, 0.17]], null, 0], [[[-0.009, -0.24 + i * 0.03], [0.009, -0.24 + i * 0.03], [0.009, 0.02], [-0.009, 0.02]], null, 0]], [0, -0.02, 0.05]); d.lathe(g, [[0, 0.01], [0.013, 0.01], [0.015, 0.03], [0.026, 0.05], [0.027, 0.12], [0.022, 0.155], [0.012, 0.17], [0, 0.17]], m, x, 0.28, 0.05, 14); rod(g, [x, 0.3, 0.05], [x, 0.06 + i * 0.03, 0.05], 0.008, iron); box(g, 0.02, 0.03, 0.006, bright, x, 0.055 + i * 0.03, 0.05); }
    const grip = (k: number): [Point[], THREE.Material, number, THREE.Path[]] => [([[-0.2, 0.065], [-0.195, -0.075], [-0.25, -0.1], [-0.32, -0.1], [-0.355, -0.05], [-0.335, 0], [-0.355, 0.05], [-0.325, 0.095], [-0.26, 0.085]] as const).map(([x, y]) => [x * k, y * k] as const), oak, 0.032, [round(-0.277 * k, -0.005, 0.03 * k, 0.05 * k)]];
    const teeth = (from: number, to: number, y0: number, y1: number, n: number): Point[] => Array.from({ length: n * 2 + 1 }, (_, i) => [from + (to - from) * i / (n * 2), y0 + (y1 - y0) * i / (n * 2) - (i % 2 ? 0.018 : 0)] as const);
    tool(0.4, 0.44, [[[...teeth(-0.22, 0.4, -0.07, 0, 13), [0.4, 0.06], [-0.22, 0.075]], bright, 0.01], grip(1)], [0.02, 0.012, 0.09]);                                                 // a long saw, and a short one with a stiff back
    tool(0.42, 0.16, [[[...teeth(-0.17, 0.27, -0.055, -0.055, 11), [0.27, 0.05], [-0.17, 0.05]], bright, 0.01], [[[-0.17, 0.045], [0.275, 0.045], [0.275, 0.07], [-0.17, 0.07]], steel, 0.026], grip(0.82)], [0.05, 0.0, 0.08]);
    tool(-0.62, -0.32, [[[[-0.05, 0.02], [0.05, 0.02], [0.042, 0.08], [0.016, 0.16], [-0.016, 0.16], [-0.042, 0.08]], iron, 0.036], ...[-1, 1].map((s): [Point[], THREE.Material, number] => [([[-0.02, 0.02], [0.03, 0.03], [0.062, -0.05], [0.066, -0.15], [0.05, -0.24], [0.022, -0.24], [0.034, -0.14], [0.026, -0.06]] as const).map(([x, y]) => [x * s, y] as const), orange, s > 0 ? 0.03 : 0.024])], [0, -0.07, 0.15]); cyl(g, 0.02, 0.02, 0.05, iron, -0.62, -0.31, 0.05, 14).rotation.x = Math.PI / 2; box(g, 0.005, 0.11, 0.04, dark, -0.62, -0.22, 0.045);      // pliers
    tool(-0.25, -0.33, [[[[-0.16, -0.21], [-0.1, -0.21], [-0.1, 0.05], [-0.16, 0.05]], oak, 0.034], [[[-0.16, 0.05], [0.2, 0.05], [0.2, 0.1], [-0.16, 0.1]], bright, 0.01]], [0.06, 0.075, 0.05]); for (const y of [-0.49, -0.33]) box(g, 0.05, 0.014, 0.037, brass, -0.38, y, 0.042);      // a square
    const jaw = Array.from({ length: 13 }, (_, i): Point => { const a = 1.05 - i / 12 * 5.1; return [Math.cos(a) * 0.058, 0.17 + Math.sin(a) * 0.058]; }); tool(0.13, -0.32, [[[...jaw, [-0.024, 0.18], [-0.018, 0.15], [0.018, 0.15], [0.024, 0.18]], iron, 0.026], [[[-0.02, -0.15], [0.02, -0.15], [0.016, 0.12], [-0.016, 0.12]], iron, 0.018], [Array.from({ length: 18 }, (_, i): Point => [Math.cos(i * 0.349) * 0.052, -0.18 + Math.sin(i * 0.349) * 0.052]), iron, 0.026, [round(0, -0.18, 0.027)]]], [0, -0.02, 0.06]);
    tool(0.52, -0.33, [[[[-0.15, -0.2], [0.11, -0.2], [0.11, -0.13], [0.06, -0.13], [0.05, -0.15], [-0.085, -0.15], [-0.085, 0.11], [0.03, 0.11], [0.05, 0.085], [0.12, 0.085], [0.12, 0.17], [-0.15, 0.17]], iron, 0.03], ...([[0.06, -0.2, 0.14, -0.13], [0.06, 0.085, 0.15, 0.17], [0.066, -0.095, 0.1, 0.22], [0.005, 0.215, 0.16, 0.235]] as const).map(([a, b, c, e]): [Point[], null, number] => [[[a, b], [c, b], [c, e], [a, e]], null, 0])], [-0.115, 0, 0.09]);
    rod(g, [0.6, -0.42, 0.045], [0.6, -0.1, 0.045], 0.019, bright); cyl(g, 0.034, 0.034, 0.022, iron, 0.6, -0.425, 0.045, 16); cyl(g, 0.03, 0.03, 0.03, iron, 0.6, -0.15, 0.045, 16); rod(g, [0.525, -0.105, 0.045], [0.675, -0.105, 0.045], 0.012, orange);      // and a clamp, its screw run down through the upper arm
  });
  {   // a cabinet on wheels, brakes on
    const g = d.spot(-1.6, 0, Z - 0.36, Math.PI); box(g, 1.26, 0.6, 0.48, deep, 0, 0.42, 0); box(g, 1.34, 0.035, 0.54, timber, 0, 0.735, 0); for (const z of [-1, 1]) box(g, 1.34, 0.04, 0.02, scuffed, 0, 0.77, z * 0.26); for (const x of [-1, 1]) box(g, 0.02, 0.04, 0.54, scuffed, x * 0.66, 0.77, 0);
    for (let i = 0; i < 3; i++) { const y = 0.215 + i * 0.195; box(g, 1.2, 0.182, 0.008, dark, 0, y, 0.242); box(g, 1.175, 0.165, 0.028, steel, 0, y, 0.254); box(g, 1.175, 0.02, 0.045, steel, 0, y + 0.076, 0.262); for (const x of [-0.33, 0.33]) { add(g, cut([[0, 0.022], [0.022, 0.02], [0.036, 0], [0.038, -0.022], [0.03, -0.022], [0.024, 0], [0, 0.008]], 0.2), iron, x, y, 0.27); box(g, 0.18, 0.03, 0.004, dark, x, y - 0.034, 0.27); } box(g, 0.15, 0.05, 0.008, brass, 0, y - 0.005, 0.27); box(g, 0.12, 0.03, 0.006, white, 0, y - 0.005, 0.275); }
    for (const x of [-0.54, 0.54]) for (const z of [-0.17, 0.17]) { box(g, 0.06, 0.05, 0.07, iron, x, 0.1, z); cyl(g, 0.045, 0.045, 0.03, dark, x + 0.01, 0.046, z, 18).rotation.z = Math.PI / 2; box(g, 0.05, 0.014, 0.07, orange, x, 0.085, z + 0.05).rotation.x = 0.4; }
    add(g, bent([[0.66, 0.6, 0.18], [0.75, 0.6, 0.18], [0.76, 0.6, 0], [0.75, 0.6, -0.18], [0.66, 0.6, -0.18]], 0.014, 24), iron, 0, 0, 0); under(-1.6, Z - 0.36, 1.2, 0.46, 0.7);
    // An oil can and two tins, let into a block so that they stay where they are when it is wheeled about
    box(g, 1.02, 0.055, 0.19, ash, 0, 0.78, 0.03); d.lathe(g, [[0, 0], [0.068, 0], [0.07, 0.012], [0.066, 0.1], [0.024, 0.15], [0.014, 0.17], [0, 0.17]], deep, 0.36, 0.765, 0.03, 20); add(g, bent([[0.36, 0.92, 0.03], [0.335, 1.0, 0.03], [0.24, 1.05, 0.03]], 0.0085, 12), brass, 0, 0, 0); cyl(g, 0.018, 0.018, 0.02, brass, 0.36, 0.93, 0.03, 14);
    for (const [x, r, h, m] of [[-0.36, 0.068, 0.13, white], [-0.17, 0.056, 0.1, orange]] as const) { cyl(g, r, r, h, m, x, 0.765 + h / 2, 0.03, 22); for (const y of [0.045, h]) add(g, new THREE.TorusGeometry(r, 0.006, 5, 22), iron, x, 0.765 + y, 0.03).rotation.x = Math.PI / 2; }
  }
  {   // a coil of orange cable on its hook, wound by hand, with the plug hanging out of it
    const g = d.spot(2.45, 1.5, Z - 0.02, Math.PI), cable = paint('plain', '#d06f2a', { roughness: 0.6 }), turns = Array.from({ length: 81 }, (_, i): P3 => { const a = i / 80 * Math.PI * 12 + 1.57, r = 0.235 + 0.02 * Math.sin(i * 0.37) - (i % 27) * 0.0011; return [Math.cos(a) * r * 0.94, Math.sin(a) * r * 1.06 + (r - 0.235), 0.06 + 0.035 * Math.sin(i * 0.61)]; });
    add(g, bent([...turns, [0.05, 0.12, 0.1], [0.1, -0.1, 0.11], [0.085, -0.32, 0.09], [0.1, -0.44, 0.08]], 0.0165, 260), cable, 0, 0, 0); box(g, 0.05, 0.085, 0.045, dark, 0.1, -0.48, 0.08); for (const x of [0.088, 0.112]) rod(g, [x, -0.52, 0.08], [x, -0.555, 0.08], 0.006, brass);
    box(g, 0.09, 0.15, 0.03, steel, 0, 0.27, 0.0); add(g, bent([[0, 0.24, 0.01], [0, 0.215, 0.09], [0, 0.225, 0.14], [0, 0.27, 0.15]], 0.014, 16), steel, 0, 0, 0); box(g, 0.05, 0.075, 0.11, dark, -0.02, -0.25, 0.06);
  }

  // Everything else a workshop ends up with
  d.doormat(0.5, Z - 0.5, '#666c6c'); d.extinguisher(1.3, Z - 0.04, Math.PI); d.rolls(1.75, Z - 0.34, '#5f859e', ['#dfe4dc', '#3f6f93', '#e8dcb8', '#d9e0dd', '#c96f34']); d.broom(2.95, Z - 0.05, Math.PI); d.plant(3.05, 0, -2.75, 1.1, '#c96f34'); d.stool(2.6, 1.55, '#c96f34', 0.56);
  under(3.05, -2.75, 0.36, 0.36); under(1.75, Z - 0.34, 0.34, 0.34, 0.7); under(2.6, 1.55, 0.34, 0.34, 0.5);
  {   // a shelf of jars over the coil of cable, with a rail so that they stay on it
    const g = d.spot(2.15, 2.02, Z - 0.02, Math.PI), tin = paint('iron', '#8f989a', { worn: 0.5 }); box(g, 1.24, 0.035, 0.24, timber, 0, 0, 0.12); rod(g, [-0.6, 0.07, 0.225], [0.6, 0.07, 0.225], 0.008, iron); for (const s of [-1, 0, 1]) rod(g, [s * 0.6, 0, 0.225], [s * 0.6, 0.07, 0.225], 0.008, iron); for (const s of [-1, 1]) add(g, cut([[0, 0], [0.19, 0], [0.19, -0.025], [0.08, -0.05], [0.035, -0.11], [0.03, -0.19], [0, -0.19]], 0.03), iron, s * 0.48, -0.018, 0);
    ['#c96f34', '#d9d3bd', '#3f6f93', '#8a8f55', '#a93f30', '#e0b34c', '#5a6a70'].forEach((c, i) => {   // what is in them stands at a different height in each
      const x = -0.5 + i * 0.165, h = 0.13 + (i % 3) * 0.035, full = h * (0.45 + (i * 3 % 5) * 0.1), r = 0.055; d.lathe(g, [[0, 0], [r, 0], [r, full], [0, full]], paint('plain', c, { roughness: 0.35 }), x, 0.018, 0.12, 20); d.lathe(g, [[r * 0.98, full], [r * 0.98, h - 0.02], [r * 0.8, h], [r * 0.8, h + 0.01]], paint('plain', '#a9bcbf', { roughness: 0.2 }), x, 0.018, 0.12, 20); cyl(g, r * 0.88, r * 0.88, 0.028, i % 3 === 1 ? scuffed : tin, x, 0.035 + h, 0.12, 20);
      if (i === 2 || i === 5) for (const s of [-1, 1]) rod(g, [x + s * 0.012, 0.05 + h, 0.12], [x + s * 0.045, 0.19 + h, 0.11], 0.008, s > 0 ? oiled : orange);
    });
  }

  // WEST: three boards, and the chest they come out of
  works.filter((w) => w.featured).slice(0, BOARDS).forEach((w, i) => {
    const g = hotspot(`work:${w.id}`, 3, [-X + 0.12, 1.72, GAP * (1 - i)], Math.PI / 2), sketch = sketches[w.id];
    cover(kit, g, w, { w: 0.86, h: 1.1 }, { ...papers[i]!, ...(sketch ? { sketch } : {}) }, white);
    put(g, (b) => { box(b, 0.96, 1.2, 0.03, ash, 0, 0, -0.03); for (const s of [-1, 1]) { box(b, 0.96, 0.03, 0.014, oiled, 0, s * 0.585, -0.012); add(b, cut([[0, -0.035], [0.032, -0.032], [0.036, -0.018], [0.012, 0.022], [0, 0.026]], 0.12), iron, s * 0.28, 0.567, 0.006); box(b, 0.045, 0.034, 0.02, orange, s * 0.28, 0.597, 0.006); } });
    const tape = paint('cloth', '#d3c9a6', { worn: 0.5 }), about = d.spot(-X, 1.72, GAP * (1 - i), Math.PI / 2); for (const [x, y, turn] of [[-0.51, -0.42 + i * 0.3, 1.5], [0.3 - i * 0.4, -0.665, 0.1]] as const) box(about, 0.075, 0.03, 0.002, tape, x, y, 0.003).rotation.z = turn;      // tape that held something else once
  });
  const CHEST = 3.2, ROWS = 5; under(-X + 0.32, 0, 0.5, CHEST, 0.7);
  put(hotspot('workshop:drawers', 3, [-X + 0.32, 0, 0], Math.PI / 2), (g) => {
    const dusty = paint('iron', '#7c7c74', { worn: 0.6, dust: 0.6 }), front = paint('iron', '#668da6', { under: '#93a0a3', worn: 0.45, metalness: 0.15, foot: 0.3 }), strip = paint('brass', '#b9924f', { worn: 0.6 });
    box(g, CHEST, 0.67, 0.47, deep, 0, 0.405, 0); box(g, CHEST - 0.12, 0.08, 0.42, dark, 0, 0.04, 0); box(g, CHEST + 0.07, 0.045, 0.56, paint('wood', '#bdb6a6', { under: '#8d8270', worn: 0.7 }), 0, 0.7625, 0); box(g, CHEST + 0.03, 0.02, 0.52, ash, 0, 0.732, 0); for (const x of [-CHEST / 2 + 0.02, 0, CHEST / 2 - 0.02]) box(g, 0.045, 0.66, 0.03, deep, x, 0.41, 0.25);
    for (const s of [-1, 1]) for (const y of [0.11, 0.7]) { box(g, 0.1, 0.05, 0.012, brass, s * (CHEST / 2 - 0.045), y, 0.27); }
    for (let c = 0; c < 2; c++) for (let r = 0; r < ROWS; r++) {   // finished work goes in at the top: that is where the grips are bright
      const w = CHEST / 2, x = (c - 0.5) * w, y = 0.146 + r * 0.127, m = r > 2 ? iron : r ? handle : dusty; box(g, w - 0.05, 0.123, 0.006, dark, x, y, 0.236); box(g, w - 0.085, 0.104, 0.032, front, x, y, 0.25); rod(g, [x - w / 2 + 0.05, y + 0.041, 0.281], [x + w / 2 - 0.05, y + 0.041, 0.281], 0.0085, strip); for (const s of [-1, 1]) box(g, 0.02, 0.028, 0.026, strip, x + s * (w / 2 - 0.06), y + 0.041, 0.274);
      for (const s of [-0.5, 0.5]) add(g, cut([[0, 0.018], [0.02, 0.016], [0.034, 0], [0.036, -0.022], [0.028, -0.022], [0.022, -0.002], [0, 0.005]], 0.15), m, x + s, y - 0.012, 0.266), box(g, 0.13, 0.022, 0.004, dark, x + s, y - 0.03, 0.268);
      box(g, 0.19, 0.062, 0.008, m, x, y - 0.012, 0.268); box(g, 0.158, 0.038, 0.006, white, x, y - 0.012, 0.274);
    }
    // On top, one drawing kept flat under a steel rule, and one rolled up in straps
    box(g, 0.62, 0.004, 0.36, white, -0.72, 0.787, 0.02, 0.06); box(g, 0.8, 0.012, 0.045, bright, -0.72, 0.795, 0.12, 0.06); for (const s of [-1, 1]) box(g, 0.05, 0.03, 0.06, orange, -0.72 + s * 0.36, 0.803, 0.12 - s * 0.022, 0.06);
    const roll = cyl(g, 0.042, 0.042, 0.7, paint('cloth', '#7fa3ba'), 0.86, 0.827, -0.02, 18); roll.rotation.z = Math.PI / 2; for (const s of [-0.22, 0.22]) { const band = cyl(g, 0.046, 0.046, 0.035, dark, 0.86 + s, 0.827, -0.02, 18); band.rotation.z = Math.PI / 2; box(g, 0.035, 0.008, 0.16, dark, 0.86 + s, 0.79, -0.02); } for (const s of [-1, 1]) { const end = cyl(g, 0.03, 0.03, 0.004, paint('plain', '#5c5f5f'), 0.86 + s * 0.35, 0.827, -0.02, 14); end.rotation.z = Math.PI / 2; }
  });
  {   // The window is at one end of the south wall: what hangs there is dark on the side away from it. And the drawings on their wire stand off the boards
    const dim = kit.glint({ map: texture(4, 4, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); }), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), all = new THREE.Group(), night = new THREE.Color('#141a1c'), warm = new THREE.Color('#ffd691');
    /** Dark in the middle and gone at the edge, `soft` of the way in. */
    const shadow = (x: number, y: number, z: number, w: number, h: number, a: number, soft = 0.12) => {
      const geo = new THREE.PlaneGeometry(w, h, 3, 3), at = geo.attributes.position!, tone: number[] = [];
      for (let i = 0; i < at.count; i++) { const c = i % 4, r = Math.floor(i / 4), inner = c % 3 > 0 && r % 3 > 0; at.setXY(i, c % 3 ? Math.sign(at.getX(i)) * (w / 2 - soft) : at.getX(i), r % 3 ? Math.sign(at.getY(i)) * (h / 2 - soft) : at.getY(i)); tone.push(night.r, night.g, night.b, inner ? a : 0); }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(tone, 4)); add(all, geo, dim, x, y, z, z > 0 ? Math.PI : 0);
    };
    const S = Z - 0.008; for (const [x, y, w, h, a, soft] of [[2.08, 1.9, 1.44, 0.42, 0.65, 0.13], [2.38, 1.42, 0.66, 0.74, 0.4, 0.2], [1.22, 0.82, 0.34, 0.66, 0.5, 0.13], [-1.66, 1.48, 2.06, 1.62, 0.55, 0.14], [-0.12, 1.15, 0.36, 2.3, 0.5, 0.15], [-1.72, 0.5, 1.6, 0.96, 0.55, 0.18], [1.64, 0.4, 0.6, 0.8, 0.4, 0.2]] as const) shadow(x, y, S, w, h, a, soft);
    shadow(DX, 1.36, -S, 2.75, 0.62, 0.5, 0.24);      // and behind the drawing board, which is as white as they are
    shadow(-1.55, 2.13, Z - 0.0665, 1.7, 0.2, 0.4, 0.09); shadow(-0.76, 1.55, Z - 0.0665, 0.18, 1.3, 0.35, 0.08);
    for (let i = 0; i < 6; i++) shadow(-0.98 + i * 0.7, 2.56, -S, 0.66, 0.5, 0.6, 0.13);
    // What the lamp gives the wall behind it, round and gone before it gets anywhere
    const pool = new THREE.CircleGeometry(0.85, 32); pool.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: 34 }, (_, i) => [warm.r, warm.g, warm.b, i ? 0 : 0.6]).flat(), 4)); add(all, pool, dim, DX + 0.18, 1.86, -S);
    mergeInto(scene, all);
  }
  d.done();

  // light: day, from the one big window. A lamp for the table, and enough off the walls to see the rest by
  scene.add(new THREE.HemisphereLight('#dfeaf0', '#bdb9ae', 0.74));
  const swing = pendant([DX, H, -1.95], '#d9772e', 6, 1.08); let lamp!: THREE.PointLight; scene.traverse((o) => { if (o instanceof THREE.PointLight && o.userData.part === 'moving') lamp = o; }); lamp.distance = 1.45; lamp.intensity = 9.5;      // as far as the table and no farther: on the wall behind it there would be a square of light
  const red = hotspot('workshop:redlamp', 3, [-X + 0.05, 2.62, 0], Math.PI / 2), green = hotspot('workshop:greenlamp', 1, [X - 0.05, 2.68, -0.95], -Math.PI / 2); sideLamp('west', red, 1.3); sideLamp('east', green, 1.4); fold(red); fold(green);
  const mark = new THREE.Group(); mark.userData.part = 'mark'; green.add(mark);          // how high it hangs, in pencil
  put(mark, (g) => { const lead = paint('plain', '#3b4247'); for (const [x, y, long, turn] of [[0.28, -0.012, 0.19, 0], [0.217, 0.009, 0.062, 0.7], [0.217, -0.033, 0.062, -0.7]] as const) box(g, long, 0.016, 0.002, lead, x, y, -0.047).rotation.z = turn; });
  kit.daylight({ window: new THREE.Vector3(X, MID, 0), toward: new THREE.Vector3(1.6, 0, -0.8), color: '#ffdcae', power: 210, width: WIDE * 2 });
  box(scene, 0.03, 0.36, 0.36, dark, X + 2, 4.05, 0.44);      // (and this, out of sight, keeps it off the corner of the drawing board)
  box(scene, 0.04, 3, Z * 4, dark, X + 0.1, H + 1.5, 0);                                  // the roof, as far as the sun is concerned: a ceiling throws no shadow
  for (const [color, power, far, x, y, z] of [['#ffe9cf', 2.4, 5, 1.2, 0.6, -0.4], ['#dcebf4', 7.5, 6, 2.3, 1.9, 1.75], ['#f4ecdc', 5.4, 6, -0.1, 2.25, -1.0]] as const) { const l = new THREE.PointLight(color, power, far, 1.5); l.position.set(x, y, z); scene.add(l); }      // off the floor, out of the sky, off the wall
  const wash = new THREE.SpotLight('#fff6ea', 10, 6.5, 0.7, 1, 1.2);
  wash.position.set(-0.6, 2.9, 0); wash.target.position.set(-X, 1.5, 0); scene.add(wash, wash.target);
  const work = new THREE.SpotLight('#fff6e8', 9, 6, 0.24, 1, 1.2);     // and one on the car, which has the window behind it
  work.position.set(1.1, 2.95, -0.5); work.target.position.set(X - 0.5, TOP + 0.2, 0.1); scene.add(work, work.target);

  for (const o of lamp.parent!.children) if (o instanceof THREE.Mesh) { const m = o.material as THREE.MeshStandardMaterial; if (m.userData.kind === 'glint') m.color.set('#ffdd8a'); if (m.userData.kind === 'glow') o.position.y -= 0.028; if (m.userData.kind === 'plain') m.color.set('#2a2526'); }      // by day a lamp has to be brighter to look lit, its bulb lower to be seen, and its cord dark against the white
  for (const h of kit.hotspots) if (h.userData.view > 1) h.traverse((o) => { o.castShadow = false; });      // neither lamp that throws shadows gets as far as the south and west walls
  kit.dropSmallShadows(); cyl(lamp.parent!, 0.06, 0.06, 0.008, dark, 0, lamp.position.y + 0.2, 0, 16); kit.fill('indoors');      // (a lid, or the lamp shines through the neck of its shade and up at the beam)
  return {
    scene, views, hotspots: kit.hotspots, sync,
    update(t, mood) {
      const k = mood.calm ? 0 : 1;
      sea.update(t * k, mood.spare);
      swing(t, mood.calm);
      ros.update(t, mood.calm);
      draft.update(t, mood);
    },
    where: 'indoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
