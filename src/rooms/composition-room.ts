// The composition room: grey going violet, under the workshop. Nobody has worked in it for a long time, and nobody switched off the screen, which is
// what there is to see by. Everything is still plugged in or nearly, and there's dust on all of it.
import * as THREE from 'three';
import type { Work } from '../content/types.ts';
import { buildComputer } from './computer.ts';
import { buildHeadphones } from './headphones.ts';
import { abstract, dressing, mergeInto } from './dressing.ts';
import { makeKit, type Draw, type P3 } from './kit.ts';
import { buildMidi } from './midi.ts';
import { buildRest } from './rest.ts';
import { bent, cushion, cut, own } from './shapes.ts';
import { buildDoor, buildLadder, buildShell } from './shell.ts';
import { restSign } from './sign.ts';
import { grained } from './surface.ts';
import { UNTOUCHED, type Outside, type Room, type View } from './types.ts';

const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 1.65] },
  { name: 'east', yaw: -Math.PI / 2, eye: [0, 1.6, 0.1] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.15] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [-0.2, 1.6, 0] },
];
const { exp, max, min, sin, cos, PI, hypot } = Math, soft = (t: number) => { const k = min(1, max(0, t)); return k * k * (3 - 2 * k); };
/** Slow, uneven ups and downs, 0…1. */
const drift = (x: number, z: number) => 0.5 + 0.2 * sin(x * 2.3 + z * 1.1 + 1) + 0.16 * sin(z * 4.1 - x * 1.7) + 0.09 * sin(x * 9.1 + z * 6.3) + 0.05 * sin(x * 17 - z * 21);

interface Sheet { /** How high whatever is under it stands. */ top: (x: number, z: number) => number; seed: number; /** How much more of it there is than it takes to reach the floor. */ spare?: number; /** How far the folds stand out. */ deep?: number; /** And how far it hangs clear of what is under it. */ clear?: number; /** How close together the folds are, 1 for something as big as a table. */ fine?: number; around?: number; down?: number }
/** A sheet thrown over something `w` by `d` that stands with its back to a wall at −z: drawn tight over the top, then down in folds that are never the same twice, to a hem that lies about on the floor. */
function sheet(w: number, d: number, { top, seed, spare = 0.12, deep = 0.07, clear = 0.035, fine = 1, around = 170, down = 17 }: Sheet): THREE.BufferGeometry {
  const dice = own(seed), R = 0.05, a = w / 2 - R, b = d / 2 - R, q = PI * R / 2, L = 4 * (a + b + q), OVER = 9, at: number[] = [], grain: number[] = [], faces: number[] = [];
  /** Where this far round the edge is, and which way is out. It starts in the middle of the back. */
  const edge = (s: number): [number, number, number, number] => {
    const arc = (x: number, z: number, from: number, k: number): [number, number, number, number] => { const t = from + k / R; return [x + cos(t) * R, z + sin(t) * R, cos(t), sin(t)]; };
    if (s < a) return [s, -b - R, 0, -1]; s -= a; if (s < q) return arc(a, -b, -PI / 2, s); s -= q; if (s < 2 * b) return [a + R, s - b, 1, 0]; s -= 2 * b; if (s < q) return arc(a, b, 0, s); s -= q;
    if (s < 2 * a) return [a - s, b + R, 0, 1]; s -= 2 * a; if (s < q) return arc(-a, b, PI / 2, s); s -= q; if (s < 2 * b) return [-a - R, b - s, -1, 0]; s -= 2 * b; if (s < q) return arc(-a, -b, PI, s); return [s - q - a, -b - R, 0, -1];
  };
  const folds: [number, number, number, number][] = []; for (let s = 0.04; s < L - 0.05; s += (0.075 + dice() * 0.17) * fine) folds.push([s, deep * (0.25 + dice() * 0.9), (0.02 + dice() * 0.028) * fine, (dice() - 0.5) * 0.13]);
  for (const s of [a + q / 2, a + q * 1.5 + 2 * b, 3 * a + q * 2.5 + 2 * b, 3 * a + q * 3.5 + 4 * b]) folds.push([s, deep * 1.5, 0.05 * fine, (dice() - 0.5) * 0.06]);               // most of the cloth is at the corners
  for (let i = 0; i <= around; i++) {
    const s = i / around * L, [x, z, nx, nz] = edge(min(s, L - 1e-6)), high = top(x, z), back = 1 - 0.88 * max(0, -nz), long = high + spare * (0.35 + 1.1 * sin(s * 1.9 + seed) * sin(s * 3.7 + seed * 2) + 0.5 * sin(s * 0.9 + seed));
    for (let j = 0; j <= OVER; j++) { const t = j / OVER; at.push(x * t, top(x * t, z * t) + 0.004 * sin(x * t * 23 + z * t * 9 + seed), z * t); grain.push(s, t * min(w, d) / 2, 0, 0); }
    for (let j = 1; j <= down; j++) {
      const fell = j / down * long, k = min(1, fell / high); let out = 0.014 + clear * k;
      for (const [f, big, wide, lean] of folds) { const u = (s - f - lean * k) / (wide * (1 + 0.7 * k)); if (u * u < 9) out += big * exp(-u * u) * soft(k * 1.5); }
      let y = high - fell; const over = 0.02 - y; if (over > 0) { out += over * 0.8; y = 0.012 + 0.024 * (0.5 + 0.5 * sin(s * 31 + over * 24)) * min(1, over / 0.05); }
      at.push(x + nx * out * back, y, z + nz * out * back); grain.push(s, min(w, d) / 2 + fell, 0, 0);
    }
  }
  const row = OVER + down + 1; for (let i = 0; i < around; i++) for (let j = 0; j < row - 1; j++) { const k = i * row + j; if (j) faces.push(k, k + row, k + 1); faces.push(k + row, k + row + 1, k + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('grain', new THREE.Float32BufferAttribute(grain, 4)); g.setIndex(faces); g.computeVertexNormals(); return g;
}

const LAYERS = [0.2, 0.33, 0.46, 0.59, 0.72];
/** What has come down on a flat place: thin where `thick` says little, and in layers, each smaller than the last, so that its edge is soft. */
function settled(on: number[], [x0, z0, x1, z1]: readonly [number, number, number, number], y: number, cell: number, thick: (x: number, z: number) => number): void {
  const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell), much = Array.from({ length: (nx + 1) * (nz + 1) }, (_, i) => thick(x0 + (x1 - x0) * (i % (nx + 1)) / nx, z0 + (z1 - z0) * Math.floor(i / (nx + 1)) / nz));
  LAYERS.forEach((least, layer) => {
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const full = (k: number) => k < nx && [k, k + 1, k + nx + 1, k + nx + 2].every((c) => much[j * (nx + 1) + c]! > least), from = i; while (full(i) && full(i + 1)) i++;      // a run of whole ones is one
      const ring = ([[from - i, 0], [from - i, 1], [1, 1], [1, 0]] as const).map(([a, b]) => [x0 + (x1 - x0) * (i + a) / nx, z0 + (z1 - z0) * (j + b) / nz, much[(j + b) * (nx + 1) + i + a]! - least] as const), cut: [number, number][] = [];
      ring.forEach(([x, z, m], k) => { const [X, Z, M] = ring[(k + 1) % 4]!; if (m > 0) cut.push([x, z]); if (m > 0 !== M > 0) { const t = m / (m - M); cut.push([x + (X - x) * t, z + (Z - z) * t]); } });
      for (let k = 2; k < cut.length; k++) for (const [x, z] of [cut[0]!, cut[k - 1]!, cut[k]!]) on.push(x, y + layer * 0.0006, z);
    }
  });
}

export function buildCompositionRoom(_: Work[], now: Outside = UNTOUCHED): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#15121b');
  const kit = makeKit(scene, 67), d = dressing(kit), { paint } = d;
  const { rnd, stuff, print, add, box, cyl, ball, rod, hotspot, texture, strokes, sideLamp, pendant, under } = kit;
  const X = 3.6, Z = 3.4, H = 2.7;

  const wood = paint('wood', '#645058', { foot: 0.2, worn: 0.5, under: '#a08a88', dust: 0.6 }), deep = paint('wood', '#3b303d', { worn: 0.45, under: '#6f6070', foot: 0.2, dust: 0.5 }), pale = paint('wood', '#806a68', { worn: 0.7, under: '#ab9590' });
  const black = paint('iron', '#26232c', { worn: 0.35, under: '#6d687a', stain: '#3b3037', relief: 0.5, dust: 0.6 }), steel = paint('iron', '#8a8596', { metalness: 0.45, roughness: 0.4, worn: 0.25, under: '#5d5662', stain: '#4b4148' }), brass = paint('brass', '#9d7f48', { worn: 0.4 }), dark = paint('plain', '#17141c'), rubber = paint('plain', '#24212a');
  const card = paint('plain', '#7d6a62', { dust: 0.7, relief: 1.4 }), card2 = paint('plain', '#665a5e', { dust: 0.7, relief: 1.4 }), tape = paint('plain', '#a2948c', { dust: 0.4 }), paper = paint('plain', '#cfc6be', { dust: 0.3 });
  const cloth = stuff('cloth', '#978fa0', { worn: 0.5, under: '#cabfc0', stain: '#6b616f', dust: 0.5 });
  /** Parts of one thing that is clicked as a whole: built apart, then put in as a handful of pieces. */
  const put = (into: THREE.Object3D, build: (g: THREE.Group) => void) => { const g = new THREE.Group(); build(g); mergeInto(into, g); };
  /** Where dust lies: three numbers a point, three points a triangle. */
  const dust: number[] = [], onKeys: number[] = [];

  const wall = stuff('plaster', '#6b6678', { under: '#8f86a0', worn: 0.4, stain: '#3a3346', relief: 0.6 }), shift = [[2.6, 7.3], [5.9, 3.1], [0, 0], [0, 0]] as const;          // north, south, west, east: a crack beside a coil of cable would pass for its loose end
  buildShell(kit, { x: X, z: Z, h: H, wall, floor: stuff('boards', '#544a56', { under: '#7f7480', worn: 0.25, relief: 0.6 }), ceiling: '#494356', trim: deep });
  scene.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh && o.material === wall).forEach((o, i) => { const g = o.geometry.attributes.grain!; for (let k = 0; k < g.count; k++) g.setXY(k, g.getX(k) + shift[i]![0], g.getY(k) + shift[i]![1]); });
  // Fibreboard, with a strip over every joint
  for (const [x, z, yaw] of [[-2.98, -Z, 0], [-1.86, -Z, 0], [1.42, -Z, 0], [2.7, -Z, 0], [X, -2.3, -PI / 2], [X, -1.3, -PI / 2], [X, 0.42, -PI / 2], [X, 2.3, -PI / 2], [-0.42, Z, PI], [1.72, Z, PI], [2.95, Z, PI], [-1.75, Z, PI], [-2.9, Z, PI]] as const) { const g = d.spot(x, 0, z, yaw); box(g, 0.07, 1.46, 0.016, paint('wood', '#57525f', { worn: 0.5, under: '#8d8794' }), 0, 1.45, 0.008); for (const y of [0.85, 1.5, 2.1]) ball(g, 0.009, black, 0, y, 0.018); }
  // A rug made of rags wound round and round
  for (const [color, rows] of [['#4b4460', [0, 1, 2, 3, 5, 6, 7, 8, 10, 12, 14]], ['#6a6180', [4, 9]], ['#93889f', [11, 13]]] as const) for (const i of rows) d.lathe(d.root, [[i * 0.09, 0.004], [i * 0.09 + 0.012, 0.018], [i * 0.09 + 0.045, 0.026], [i * 0.09 + 0.078, 0.018], [i * 0.09 + 0.09, 0.004]].map(([r, y]) => [r!, y!] as [number, number]).reverse(), paint('cloth', color, { worn: 0.6, under: '#7f7690', dust: 0.35 }), -0.3, 0, -0.75, 48);

  // NORTH: one long table with everything on it
  const DESK = 0.76, CX = -0.55, EDGE = -2.35;
  {
    const g = d.root, left = CX - 1.65, right = CX + 1.65, back = -3.33;
    // Chipboard under a skin of something better, which has come away along the front
    const skin: [number, number][] = [[left, -back], [left, -EDGE - 0.02], [left + 0.02, -EDGE]]; for (const [x, wide, deepIn] of [[-2.06, 0.13, 0.035], [-1.84, 0.05, 0.015], [-1.33, 0.09, 0.026], [0.24, 0.07, 0.02], [0.52, 0.2, 0.05], [0.83, 0.06, 0.016]] as const) skin.push([x - wide / 2, -EDGE], [x - wide * 0.3, -EDGE + deepIn * 0.7], [x + wide * 0.05, -EDGE + deepIn], [x + wide * 0.32, -EDGE + deepIn * 0.45], [x + wide / 2, -EDGE]); skin.push([right - 0.05, -EDGE], [right, -EDGE + 0.06], [right, -back]);
    const top = new THREE.ExtrudeGeometry(new THREE.Shape(skin.map(([a, b]) => new THREE.Vector2(a, b))), { depth: 0.016, bevelEnabled: false }); top.rotateX(-PI / 2); add(g, grained(top, 'x'), pale, 0, DESK - 0.016, 0);
    box(g, 3.29, 0.042, 0.972, paint('stone', '#a08c78', { relief: 0.5, worn: 0.2 }), CX, DESK - 0.037, (back + EDGE) / 2); box(g, 3.18, 0.09, 0.03, deep, CX, DESK - 0.1, -2.43); box(g, 3.1, 0.34, 0.02, deep, CX, 0.5, -3.27);
    for (const z of [-3.22, -2.47]) { add(g, cut([[-0.032, 0], [0.032, 0], [0.042, 0.68], [-0.042, 0.68]], 0.07), wood, left + 0.12, 0.012, z); } box(g, 0.05, 0.06, 0.72, wood, left + 0.12, 0.2, -2.84); box(g, 0.085, 0.05, 0.88, wood, left + 0.12, 0.68, -2.84);
    // Drawers on the right, one of them never quite shut
    const x = right - 0.33, face = paint('wood', '#6f5b62', { worn: 0.6, under: '#a08a88', foot: 0.2, dust: 0.5 }); box(g, 0.56, 0.62, 0.8, deep, x, 0.38, -2.86); box(g, 0.5, 0.07, 0.72, dark, x, 0.035, -2.88);
    ([[0.6, 0.15, 0.012], [0.42, 0.17, 0.085], [0.205, 0.22, 0.016]] as const).forEach(([y, h, out], i) => { const z = -2.46 + out; box(g, 0.5, h, 0.03, face, x, y, z); box(g, 0.42, h - 0.06, 0.012, deep, x, y, z + 0.012); box(g, 0.4, h - 0.075, 0.012, face, x, y, z + 0.017); if (i === 1) box(g, 0.46, h - 0.04, 0.09, wood, x, y - 0.01, z - 0.055); for (const s of [-1, 1]) cyl(g, 0.012, 0.012, 0.03, brass, x + s * 0.055, y, z + 0.032, 8).rotation.x = PI / 2; add(g, bent([[-0.055, 0, 0], [-0.04, -0.03, 0.012], [0.04, -0.03, 0.012], [0.055, 0, 0]], 0.007, 14), brass, x, y, z + 0.044); });
    under(CX, -2.86, 3.2, 0.9, 0.75);
    // What is plugged in hangs down at the back
    add(g, bent([[-0.75, 0.72, -3.2], [-0.8, 0.42, -3.1], [-0.62, 0.3, -3.05], [-0.3, 0.44, -3.1], [-0.05, 0.26, -3.08], [0.2, 0.5, -3.14], [0.25, 0.7, -3.2]], 0.011, 40), rubber, 0, 0, 0); add(g, bent([[-1.2, 0.7, -3.2], [-1.12, 0.3, -3.04], [-0.9, 0.05, -2.96], [-0.7, 0.014, -2.9], [-0.45, 0.014, -3.02], [-0.3, 0.014, -2.86]], 0.01, 36), rubber, 0, 0, 0);
    settled(dust, [left + 0.01, back + 0.01, right - 0.01, EDGE - 0.012], DESK + 0.0012, 0.05, (a, z) => 0.2 + 0.75 * drift(a * 1.8, z * 1.8) + 0.25 * soft((-2.7 - z) / 0.4) - 0.5 * soft((z + 2.52) / 0.14));
  }
  const pc = hotspot('composition-room:computer', 0, [-0.55, DESK, -2.93]), computer = buildComputer(kit, pc); pc.scale.setScalar(1.12);
  const midi = hotspot('composition-room:midi', 0, [-0.5, DESK, -2.53], 0.03); midi.scale.setScalar(1.22); midi.userData.thing = true; const keys = buildMidi(kit, midi); midi.traverse((o) => { o.castShadow = false; });     // (a row of teeth, right across the bench)
  // It lies on the white keys as evenly as snow, except on the one that stands up out of it
  const KEY = 0.956 / 15 * 1.22; for (let i = 0; i < 15; i++) if (i !== 6) settled(onKeys, [-0.5 + (i - 7.5) * KEY + 0.004, -2.572, -0.5 + (i - 6.5) * KEY - 0.004, -2.346], DESK + 0.0714 * 1.22, 0.045, (x, z) => 0.62 + 0.3 * drift(x * 3, z * 3) - 0.35 * soft((z + 2.39) / 0.05));
  // The headphones hang on a hook under the edge, with their cable wound round it and the plug at the end of it
  const phones = hotspot('composition-room:headphones', 0, [-1.66, 0.24, -2.27], 0.2); phones.scale.setScalar(0.5); phones.userData.thing = true; buildHeadphones(kit, phones, false);
  put(phones, (g) => {
    const o = new THREE.Group(); o.scale.setScalar(2); g.add(o); const wire = paint('plain', '#2b2731'), loops = Array.from({ length: 40 }, (_, i): P3 => { const a = i / 39 * PI * 6.4, r = 0.085 + 0.012 * sin(i * 0.7); return [sin(a) * r * 0.8 + 0.01 * sin(i), 0.44 - r * 1.35 * (1 - cos(a)), 0.05 + i * 0.0008]; });
    add(o, bent([[-0.19, 0.05, 0.01], [-0.15, 0.02, 0.04], [-0.07, 0.2, 0.05], ...loops, [0.05, 0.3, 0.085], [0.066, 0.14, 0.08], [0.06, 0.06, 0.075]], 0.0048, 130), wire, 0, 0, 0); rod(o, [0.06, 0.065, 0.075], [0.058, 0.02, 0.074], 0.009, wire); rod(o, [0.058, 0.02, 0.074], [0.057, -0.012, 0.073], 0.005, brass);
    add(o, bent([[0, 0.475, -0.08], [0, 0.462, -0.02], [0, 0.45, 0.03], [0, 0.452, 0.075], [0, 0.48, 0.09]], 0.009, 18), steel, 0, 0, 0); box(o, 0.06, 0.07, 0.012, steel, 0, 0.45, -0.092);
  });

  /** A box with a cone in it: a front set back from its edges, a ring of rubber, a port to breathe through. */
  const speaker = (x: number, ry: number, build: (g: THREE.Group) => void) => { const g = d.spot(x, DESK, -2.98, ry), vinyl = paint('wood', '#2f2935', { worn: 0.5, under: '#6e6478', dust: 0.9 }); box(g, 0.32, 0.525, 0.28, vinyl, 0, 0.275, 0); for (const s of [-1, 1]) for (const z of [-0.1, 0.1]) cyl(g, 0.018, 0.02, 0.014, rubber, s * 0.12, 0.007, z, 10); build(g); return g; };
  speaker(-1.63, 0.2, (g) => {
    const cone = paint('cloth', '#57505f', { worn: 0.4 }), ring = (r: number, t: number, m: THREE.Material, y: number, z: number) => add(g, new THREE.TorusGeometry(r, t, 7, 32), m, 0, y, z), facing = (line: [number, number][], m: THREE.Material, y: number, z: number, seg = 32) => { const o = d.lathe(g, line, m, 0, y, z, seg); o.rotation.x = PI / 2; return o; };
    for (const s of [-1, 1]) { box(g, 0.018, 0.525, 0.016, paint('wood', '#2f2935', { worn: 0.5, under: '#6e6478', dust: 0.9 }), s * 0.151, 0.275, 0.146); box(g, 0.29, 0.018, 0.016, paint('wood', '#2f2935', { worn: 0.5, under: '#6e6478', dust: 0.9 }), 0, 0.275 + s * 0.2535, 0.146); }
    facing([[0.128, 0], [0.128, 0.012], [0.112, 0.014]], steel, 0.24, 0.14); ring(0.103, 0.013, rubber, 0.24, 0.15); facing([[0.094, 0.012], [0.03, -0.02]], cone, 0.24, 0.146); facing([[0.036, 0.0], [0.03, 0.014], [0.016, 0.022], [0, 0.025]], black, 0.24, 0.143, 20);
    facing([[0.068, 0], [0.068, 0.01], [0.05, 0.012], [0.024, 0.0]], steel, 0.44, 0.14); facing([[0.026, 0], [0.02, 0.012], [0, 0.017]], cone, 0.44, 0.143, 18); for (const a of [0, 1, 2]) rod(g, [cos(a * PI / 3) * 0.055, 0.44 + sin(a * PI / 3) * 0.055, 0.156], [-cos(a * PI / 3) * 0.055, 0.44 - sin(a * PI / 3) * 0.055, 0.156], 0.0025, steel);
    const port = add(g, new THREE.CapsuleGeometry(0.02, 0.1, 4, 12), dark, 0, 0.066, 0.13); port.rotation.z = PI / 2; const lip = add(g, new THREE.TorusGeometry(0.075, 0.006, 6, 28), black, 0, 0.066, 0.143); lip.scale.y = 0.32;
    for (const s of [-1, 1]) for (const y of [0.13, 0.35]) ball(g, 0.007, steel, s * 0.108, y, 0.142);
  });
  const over = speaker(0.82, -0.2, () => {}); add(over, sheet(0.35, 0.31, { top: (x, z) => 0.553 - 0.01 * hypot(x, z) + 0.012 * sin(x * 9), seed: 31, spare: 0.05, deep: 0.05, clear: 0.01, fine: 0.55, around: 140, down: 10 }), cloth, 0, 0, 0);

  // Before the table, a bench you can wind up and down
  { const g = new THREE.Group(), hide = paint('leather', '#4a3f66', { worn: 0.7, under: '#8a7a9c', scale: 2, dust: 0.45 }); add(g, cushion(0.88, 0.1, 0.36, { puff: 0.03, round: 0.04, buttons: [-0.55, 0, 0.55].map((x) => [x, 0] as const) }), hide, 0, 0.475, 0); for (const x of [-0.55, 0, 0.55]) ball(g, 0.012, hide, x * 0.44, 0.527, 0);
    box(g, 0.86, 0.075, 0.34, wood, 0, 0.393, 0); box(g, 0.89, 0.016, 0.37, deep, 0, 0.428, 0); for (const s of [-1, 1]) { rod(g, [s * 0.43, 0.39, 0], [s * 0.475, 0.39, 0], 0.012, brass); const knob = cyl(g, 0.036, 0.036, 0.022, deep, s * 0.485, 0.39, 0, 10); knob.rotation.z = PI / 2; }
    for (const s of [-1, 1]) for (const t of [-1, 1]) d.lathe(g, [[0, 0], [0.018, 0], [0.024, 0.02], [0.016, 0.05], [0.028, 0.2], [0.02, 0.24], [0.032, 0.27], [0.024, 0.3], [0.034, 0.32], [0.034, 0.36], [0, 0.36]], wood, s * 0.37, 0, t * 0.125, 12); rod(g, [-0.36, 0.12, 0], [0.36, 0.12, 0], 0.014, deep); for (const s of [-1, 1]) rod(g, [s * 0.37, 0.12, -0.12], [s * 0.37, 0.12, 0.12], 0.014, deep); under(-0.42, -1.98, 0.84, 0.34, 0.65);
    // The screen is so near that its shadow would be a stain with sides: this is a soft one, and the rug shows through it
    g.position.set(-0.42, 0, -1.98); g.rotation.y = 0.08; g.traverse((o) => { o.castShadow = false; }); mergeInto(scene, g);
    const dim = new THREE.PlaneGeometry(1, 1, 4, 4).rotateX(-PI / 2), at = dim.attributes.position!; for (let i = 0; i < at.count; i++) at.setXYZ(i, -0.4 + at.getX(i) * (1.75 + at.getZ(i) * 0.7), 0.03, -1.35 + at.getZ(i) * 1.5); dim.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: at.count }, () => [1, 1, 1, 0.8]).flat(), 4));
    const falls = add(scene, dim, kit.glint({ color: '#120d16', map: texture(64, 64, (c, w) => { const f = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); for (let i = 0; i <= 8; i++) f.addColorStop(i / 8, `rgba(255,255,255,${(cos(i / 8 * PI) + 1) / 2})`); c.clearRect(0, 0, w, w); c.fillStyle = f; c.fillRect(0, 0, w, w); }), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0); falls.castShadow = false; falls.raycast = () => {}; falls.userData.part = 'shade'; }

  /** A cardboard box, taped once and never opened: its flaps have started to lift and its sides to belly out. */
  const carton = (x: number, y: number, z: number, w: number, h: number, dd: number, ry: number, m = card) => {
    const g = d.spot(x, y, z, ry), body = new THREE.BoxGeometry(w, h, dd, 6, 5, 6), p = body.attributes.position!; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / w * 2, b = p.getY(i) / h * 2, c = p.getZ(i) / dd * 2; p.setXYZ(i, p.getX(i) + a * 0.014 * (1 - b * b) * (1 - c * c), p.getY(i) - max(0, b) * 0.016 * (1 - a * a) * (1 - c * c), p.getZ(i) + c * 0.014 * (1 - b * b) * (1 - a * a)); } body.computeVertexNormals(); add(g, body, m, 0, h / 2, 0);
    for (const s of [-1, 1]) { const flap = box(g, w + 0.008, 0.009, dd / 2 - 0.004, m, 0, h + 0.003 + (s > 0 ? 0.006 : 0), s * dd / 4); flap.rotation.x = s * (s > 0 ? -0.05 : 0.025); }
    box(g, 0.07, 0.004, dd * 0.94, tape, w * 0.04, h + 0.016, 0); for (const s of [-1, 1]) box(g, 0.07, h * 0.34, 0.004, tape, w * 0.04, h * 0.84, s * (dd / 2 + 0.006)); box(g, w * 0.34, h * 0.24, 0.003, paper, -w * 0.2, h * 0.32, dd / 2 + 0.013); if (y < 0.01) under(x, z, w, dd, 0.65); return g;
  };
  carton(-1.4, 0, -2.98, 0.5, 0.34, 0.42, 0.1); carton(-0.72, 0, -3.0, 0.36, 0.24, 0.34, -0.14, card2);

  {   // Over the table: a shelf of tapes that nobody has labelled
    const g = d.spot(-0.55, 2.03, -Z + 0.15), dice = own(11), tones = ['#4f4468', '#7f7690', '#6b5560', '#8d8290', '#544c5c'].map((c) => paint('cloth', c, { worn: 0.7, under: '#a99fb0', dust: 0.7 })); box(g, 1.56, 0.036, 0.27, wood, 0, 0.004, 0); for (const x of [-0.6, 0.6]) add(g, cut([[-0.13, 0], [0.12, 0], [0.12, -0.022], [0.0, -0.045], [-0.09, -0.12], [-0.1, -0.2], [-0.13, -0.2]], 0.035), deep, x, -0.014, 0);
    let x = -0.73; for (let i = 0; x < 0.2; i++) { const w = 0.03 + dice() * 0.028, h = 0.225 + (i % 4) * 0.007, lean = i > 5 && i < 9 ? 0.1 : 0; const b = box(g, w, h, 0.22, tones[Math.floor(dice() * 5)]!, x + w / 2 + lean * h / 2, 0.022 + h / 2, dice() * 0.02); b.rotation.z = -lean; if (dice() < 0.6) box(b, w * 0.6, 0.09, 0.003, paper, 0, 0.03, 0.112); x += w + 0.004 + (i === 8 ? 0.04 : 0); }
    for (const [i, h] of [[0, 0.042], [1, 0.05], [2, 0.038]] as const) box(g, 0.25, h, 0.235, tones[(i * 2 + 1) % 5]!, 0.46 + i * 0.012, 0.022 + h / 2 + i * 0.047, 0, (i - 1) * 0.09);
  }
  /** Cable somebody has wound over an elbow and hung on a peg: no two turns the same size, tied once, with its plug hanging out of it. */
  const coil = (x: number, y: number, z: number, yaw: number, r: number, color: string, seed: number, turns = 5) => {
    const g = d.spot(x, y, z, yaw), dice = own(seed), wire = paint('plain', color, { dust: 0.6 }), size = Array.from({ length: turns + 2 }, () => r * (0.8 + dice() * 0.38)), side = Array.from({ length: turns + 2 }, () => (dice() - 0.5) * 0.05), path: P3[] = [], N = 13; rod(g, [0, 0.01, 0], [0, 0.035, 0.15], 0.014, pale, 0.018); ball(g, 0.021, pale, 0, 0.036, 0.15);
    for (let i = 0; i <= turns * N; i++) { const a = i / N * PI * 2, k = i / N, n = Math.floor(k), s = size[n]! + (size[n + 1]! - size[n]!) * (k - n), off = side[n]! + (side[n + 1]! - side[n]!) * (k - n); path.push([sin(a) * s * 0.82 + off * (1 - cos(a)), 0.03 - s * 1.12 * (1 - cos(a)), 0.03 + k / turns * 0.075 + 0.006 * sin(a * 2 + n)]); }
    const last = path[path.length - 1]!; path.push([last[0] + 0.05, -r * 0.6, 0.12], [last[0] + 0.035, -r * 1.7, 0.115], [last[0] + 0.05, -r * 2.62, 0.1]); add(g, bent(path, 0.0135, turns * 24), wire, 0, 0, 0);
    const [px, py] = [last[0] + 0.05, -r * 2.6]; cyl(g, 0.017, 0.013, 0.06, black, px, py - 0.02, 0.1, 10); cyl(g, 0.012, 0.012, 0.03, steel, px, py - 0.062, 0.1, 10); const tie = add(g, new THREE.TorusGeometry(0.034, 0.008, 6, 14), paint('cloth', '#8f8599'), -r * 0.74, -r * 1.12, 0.066); tie.rotation.x = PI / 2; tie.scale.y = 1.5;
  };
  coil(-2.35, 1.8, -Z, 0, 0.19, '#8a8298', 5); coil(-2.86, 1.74, -Z, 0, 0.15, '#ac4d61', 8, 4); coil(0.66, 1.8, -Z, 0, 0.165, '#4f7078', 13); coil(-2.3, 1.84, Z, PI, 0.18, '#4a4552', 21);

  const spot = hotspot('composition-room:keeper', 0, [1.42, 0, -1.8], -0.24); spot.scale.setScalar(0.98); under(1.42, -1.75, 0.9, 0.8, 0.35);
  const rest = buildRest(kit, spot);

  // EAST: a calendar that stopped, and what's been put away for good under a sheet
  const calendar = hotspot('composition-room:calendar', 1, [X - 0.07, 1.6, -0.62], -PI / 2);
  const page: Draw = (g, w, h) => {
    strokes('#eae3d4', ['#e0d7c6', '#f3eee2'], 60, 160)(g, w, h); g.fillStyle = '#a7808a'; g.fillRect(0, 0, w, 92); g.fillStyle = '#c0b4b8'; g.globalAlpha = 0.6; g.fillRect(150, 34, 212, 24);
    for (let r = 0; r < 5; r++) for (let d = 0; d < 7; d++) { if (r === 0 && d < 2) continue; g.globalAlpha = 0.18 + rnd() * 0.16; g.fillStyle = d > 4 ? '#a7606a' : '#6a6270'; g.beginPath(); g.ellipse(58 + d * 66, 160 + r * 92, 15, 19, 0, 0, 6.3); g.fill(); }
    const sun = g.createRadialGradient?.(300, 380, 40, 300, 380, 330); if (sun) { sun.addColorStop(0, '#fffaf0'); sun.addColorStop(1, '#fffaf000'); g.globalAlpha = 0.85; g.fillStyle = sun; g.fillRect(0, 92, w, h - 92); } g.globalAlpha = 1;   // bleached worst in the middle
  };
  put(calendar, (g) => {
    box(g, 0.73, 0.92, 0.014, card, 0, 0, -0.004); for (let i = 0; i < 5; i++) box(g, 0.68, 0.84, 0.003, paper, i * 0.004 - 0.004, -0.012 - i * 0.005, 0.008 + i * 0.004, (i - 2) * 0.004).rotation.z = (i - 2) * 0.004;
    box(g, 0.71, 0.05, 0.05, deep, 0, 0.425, 0.022); box(g, 0.69, 0.02, 0.008, brass, 0, 0.425, 0.05); for (let i = 0; i < 6; i++) ball(g, 0.008, black, -0.3 + i * 0.12, 0.425, 0.054); for (const s of [-1, 1]) rod(g, [s * 0.22, 0.45, 0.01], [0, 0.6, -0.01], 0.004, steel); ball(g, 0.016, brass, 0, 0.605, -0.01);
  });
  add(calendar, new THREE.PlaneGeometry(0.67, 0.83), print({ map: texture(512, 640, page), transparent: true, opacity: 0.5, blending: THREE.NoBlending }), 0.004, -0.012, 0.028).castShadow = false;
  const curl = add(calendar, new THREE.CylinderGeometry(0.05, 0.05, 0.3, 20, 1, true, 0, 2.2), stuff('plain', '#d6cdc2', { side: THREE.DoubleSide }), 0.21, -0.42, 0.05); curl.rotation.set(0, 0, PI / 2 - 0.5); curl.castShadow = false;
  {   // something long and low, and beside it something round
    const g = d.spot(3.2, 0, 0.74, -PI / 2); box(g, 1.4, 0.5, 0.5, dark, 0, 0.28, 0); under(3.2, 0.74, 0.7, 1.6, 0.7);
    add(g, sheet(1.56, 0.66, { top: (x, z) => 0.62 + 0.02 * cos(x * 4) + 0.19 * soft((0.36 - hypot(x - 0.5, z * 1.15)) / 0.2) - 0.012 * soft((0.3 - hypot(x + 0.36, z)) / 0.3), seed: 77, spare: 0.17, deep: 0.085, around: 170, down: 17 }), cloth, 0, 0, 0);
  }
  carton(3.24, 0.638, 0.36, 0.4, 0.2, 0.46, 0.2); carton(3.2, 0, -1.3, 0.5, 0.42, 0.62, 0.12); carton(3.22, 0.44, -1.27, 0.42, 0.29, 0.5, -0.16, card2);
  {   // A microphone stand folded up, with nothing on the end of it, and its cable still clipped on
    const g = d.spot(2.78, 0, 1.95); d.lathe(g, [[0, 0], [0.185, 0], [0.19, 0.012], [0.175, 0.026], [0.05, 0.045], [0.03, 0.075], [0, 0.075]], black); add(g, new THREE.TorusGeometry(0.186, 0.012, 7, 28), rubber, 0, 0.012, 0).rotation.x = PI / 2; rod(g, [0, 0.05, 0], [0, 0.98, 0], 0.017, steel); rod(g, [0, 0.95, 0], [0, 1.44, 0], 0.011, steel); cyl(g, 0.026, 0.03, 0.09, black, 0, 0.98, 0, 14); cyl(g, 0.024, 0.024, 0.05, black, 0, 1.42, 0, 12).rotation.x = PI / 2; add(g, bent([[0.02, 1.42, 0], [0.06, 1.42, 0.0], [0.075, 1.4, 0.0]], 0.009, 8), black, 0, 0, 0);
    rod(g, [-0.1, 1.12, -0.05], [0.21, 1.86, 0.14], 0.009, steel); rod(g, [-0.13, 1.045, -0.07], [-0.095, 1.13, -0.05], 0.022, black); rod(g, [0.2, 1.84, 0.135], [0.235, 1.92, 0.155], 0.014, black); under(2.78, 1.95, 0.32, 0.32, 0.5);
    add(g, bent([[0.21, 1.82, 0.15], [0.2, 1.6, 0.14], [0.08, 1.5, 0.08], [0.03, 1.36, 0.03], [0.045, 1.1, 0.03], [0.026, 0.9, 0.028], [0.05, 0.5, 0.04], [0.03, 0.2, 0.05], [0.13, 0.05, 0.1], [0.26, 0.012, 0.0], [0.2, 0.012, -0.24], [-0.05, 0.012, -0.28]], 0.0075, 70), rubber, 0, 0, 0); for (const y of [0.72, 1.22]) box(g, 0.05, 0.02, 0.05, black, 0.014, y, 0.016);
  }

  // WEST: foam from end to end, its points crumbling, and a stand with one sheet of paper on it
  const foam = hotspot('composition-room:foam', 3, [-X + 0.055, 1.24, 0], PI / 2), SIDE = 0.56, TIPS = 5;
  put(foam, (g) => {
    const dice = own(29), tones = ['#5b5470', '#4a445c', '#6a6380', '#524b66'].map((c) => stuff('plain', c, { roughness: 1, flatShading: true, dust: 0.8 }));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) {
      if (r === 2 && c > 7) continue;                                // they ran out, or somebody stopped
      const geo = new THREE.PlaneGeometry(SIDE, SIDE, TIPS * 2, TIPS * 2), at = geo.attributes.position!, old = dice() < 0.4 ? 0.3 : 0.1;
      for (let i = 0; i < at.count; i++) if ((i % (TIPS * 2 + 1)) % 2 && Math.floor(i / (TIPS * 2 + 1)) % 2) at.setXYZ(i, at.getX(i) + (dice() - 0.5) * 0.014, at.getY(i) - dice() * 0.012, dice() < old ? 0.03 + dice() * 0.03 : 0.08 + dice() * 0.012);
      const tile = add(g, geo, tones[(r * 3 + c * 5 + Math.floor(c / 3)) % 4]!, (c - 4.5) * (SIDE + 0.006), (r - 1) * (SIDE + 0.006), dice() * 0.008); tile.rotation.z = (dice() - 0.5) * 0.014;
    }
  });
  const stand = hotspot('composition-room:score', 3, [-2.3, 0, -0.42], PI / 2 - 0.16), desk = new THREE.Group(); desk.position.set(0, 1.3, 0.02); desk.rotation.x = -0.3; stand.add(desk);
  put(stand, (g) => {
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, at = (r: number, y: number): P3 => [sin(a) * r, y, cos(a) * r]; rod(g, at(0.02, 0.36), at(0.35, 0.025), 0.012, black); rod(g, at(0.018, 0.14), at(0.17, 0.205), 0.007, steel); ball(g, 0.012, steel, ...at(0.17, 0.207)); rod(g, at(0.335, 0.04), at(0.365, 0.01), 0.018, rubber); }
    rod(g, [0, 0.1, 0], [0, 0.74, 0], 0.018, black); rod(g, [0, 0.72, 0], [0, 1.24, 0], 0.011, steel); cyl(g, 0.03, 0.026, 0.075, black, 0, 0.74, 0, 14); cyl(g, 0.026, 0.026, 0.05, black, 0, 0.36, 0, 14); cyl(g, 0.022, 0.022, 0.04, black, 0, 0.14, 0, 12); for (const s of [-1, 1]) { const wing = box(g, 0.012, 0.026, 0.02, steel, 0.055, 0.74 + s * 0.012, 0); wing.rotation.x = s * 0.5; } rod(g, [0.02, 0.74, 0], [0.055, 0.74, 0], 0.008, steel);
    under(-2.3, -0.42, 0.4, 0.4, 0.35);
  });
  put(desk, (g) => {
    // Sheet iron with a bowed top, two rows of slots, and a lip that has been leant on
    const plate = new THREE.Shape(); plate.moveTo(-0.43, -0.3); plate.lineTo(0.43, -0.3); plate.lineTo(0.445, 0.27); plate.quadraticCurveTo(0.44, 0.31, 0.4, 0.315); plate.quadraticCurveTo(0, 0.45, -0.4, 0.315); plate.quadraticCurveTo(-0.44, 0.31, -0.445, 0.27); plate.lineTo(-0.43, -0.3);
    for (const x of [-0.24, -0.12, 0, 0.12, 0.24]) { const slot = new THREE.Path(); slot.absellipse(x, 0.334 - x * x * 0.36, 0.042, 0.011, 0, PI * 2, true); plate.holes.push(slot); }
    add(g, new THREE.ExtrudeGeometry(plate, { depth: 0.012, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 14 }), black, 0, 0, -0.008);
    add(g, bent([[-0.44, -0.29, 0.0], [-0.446, 0.0, 0.0], [-0.45, 0.27, 0.0], [-0.4, 0.32, 0.0], [-0.2, 0.365, 0], [0, 0.382, 0.0], [0.2, 0.365, 0], [0.4, 0.32, 0.0], [0.45, 0.27, 0.0], [0.446, 0.0, 0.0], [0.44, -0.29, 0.0]], 0.0085, 50), black, 0, 0, 0);
    box(g, 0.87, 0.014, 0.085, black, 0, -0.3, 0.045); const lip = box(g, 0.87, 0.03, 0.01, black, 0, -0.288, 0.087); lip.rotation.x = 0.35; box(g, 0.08, 0.1, 0.05, black, 0, -0.02, -0.04); cyl(g, 0.02, 0.02, 0.12, steel, 0, -0.05, -0.05, 12).rotation.z = PI / 2;
    for (const s of [-1, 1]) { box(g, 0.026, 0.12, 0.012, steel, s * 0.3, -0.235, 0.032); const jaw = box(g, 0.03, 0.02, 0.05, steel, s * 0.3, -0.294, 0.052); jaw.rotation.x = 0.1; }
  });
  for (const o of desk.children) o.castShadow = false;          // held up to the screen, it would black out half the foam
  const lines: Draw = (g, w, h) => { strokes('#efe8d8', ['#e6dcc8', '#f6f1e6'], 50, 200)(g, w, h); g.fillStyle = '#4a4252'; for (let s = 0; s < 4; s++) for (let i = 0; i < 5; i++) g.fillRect(40, 62 + s * 128 + i * 16, w - 80, 2.5); for (let s = 0; s < 4; s++) { g.fillRect(40, 62 + s * 128, 3, 66); g.fillRect(w - 43, 62 + s * 128, 3, 66); } };
  add(desk, new THREE.PlaneGeometry(0.76, 0.56), print({ map: texture(768, 566, lines), transparent: true, opacity: 0.5, blending: THREE.NoBlending }), 0, 0.005, 0.016).castShadow = false;
  const sign = add(desk, new THREE.ShapeGeometry(restSign(), 12), print({ color: '#1d1822', transparent: true, opacity: 0.5, blending: THREE.NoBlending }), -0.27, 0.19, 0.019); sign.scale.setScalar(0.075); sign.castShadow = false;
  {   // a crate of paper
    const g = d.spot(-3.12, 0, 1.75), dice = own(17); for (const s of [-1, 1]) { for (const y of [0.07, 0.19, 0.31]) { box(g, 0.02, 0.095, 0.8, wood, s * 0.3, y, 0); box(g, 0.6, 0.095, 0.02, wood, 0, y, s * 0.39); } for (const t of [-1, 1]) box(g, 0.045, 0.37, 0.045, deep, s * 0.27, 0.185, t * 0.36); } box(g, 0.58, 0.02, 0.76, deep, 0, 0.03, 0); box(g, 0.5, 0.26, 0.68, paper, 0, 0.17, 0);
    for (const [x, z, n] of [[-0.02, -0.17, 8], [0.03, 0.2, 5]] as const) for (let i = 0; i < n; i++) box(g, 0.42 + dice() * 0.05, 0.016, 0.3 + dice() * 0.03, i % 3 === 2 ? tape : paper, x + (dice() - 0.5) * 0.03, 0.31 + i * 0.0165, z, (dice() - 0.5) * 0.22); under(-3.12, 1.75, 0.6, 0.8, 0.7);
  }

  // SOUTH: the door, the ladder, and more that has been covered up
  buildDoor(kit, hotspot('composition-room:door', 2, [0.55, 0, Z - 0.06], PI), '#665d78', wood); buildLadder(kit, hotspot('composition-room:ladder', 2, [-1.2, 0, Z - 0.02], PI), H);
  {   // tall at the back, with a step along the front at the height of two hands
    const g = d.spot(2.46, 0, Z - 0.44, PI); box(g, 1.0, 0.9, 0.3, dark, 0, 0.48, -0.1); under(2.46, Z - 0.44, 1.2, 0.7, 0.7);
    add(g, sheet(1.14, 0.68, { top: (x, z) => z < -0.02 ? 1.1 - 0.012 * cos(x * 5) : 0.72 + 0.38 * max(0, 1 - (z + 0.02) / 0.24) ** 1.35, seed: 53, spare: 0.18, deep: 0.115, around: 160, down: 17 }), cloth, 0, 0, 0);
  }
  carton(-2.6, 0, Z - 0.34, 0.9, 0.6, 0.44, 0.06); carton(-2.68, 0.62, Z - 0.34, 0.6, 0.38, 0.38, -0.12, card2);
  // On the rungs it lies thicker than anywhere, except where feet go
  for (let y = 0.28; y < H - 0.15; y += 0.29) for (const s of [-1, 1]) for (const r of [0.022, 0.025]) for (let i = 0; i < 5; i++) { const a = i / 5 * PI, b = (i + 1) / 5 * PI, at = (x: number, t: number): P3 => [-1.2 + x, y + sin(t) * r * 1.15, Z - 0.22 + cos(t) * r], [x0, x1] = s > 0 ? [0.135, 0.232] : [-0.232, -0.135]; dust.push(...at(x0, a), ...at(x1, b), ...at(x1, a), ...at(x0, a), ...at(x0, b), ...at(x1, b)); }
  // On the floor it is thickest where nobody walks
  settled(dust, [-X + 0.06, -Z + 0.06, X - 0.06, Z - 0.06], 0.004, 0.17, (x, z) => soft(1 - min(X - Math.abs(x), Z - Math.abs(z)) / 1.5) * (0.35 + 1.5 * drift(x * 1.9, z * 1.9)) + 0.3 * soft((-1.9 - z) / 0.5) - 0.9 * soft((1.5 - hypot(x + 0.3, z + 0.75)) / 0.15) - 0.8 * soft((0.62 - Math.abs(x + 0.35 + 0.25 * sin(z * 1.4))) / 0.8) * soft((z + 0.2) / 0.6) - 0.8 * soft((0.75 - hypot((x - 0.4) * 0.8, z - 2.9)) / 0.7));
  for (const [where, color, opacity] of [[dust, '#a69db0', 0.17], [onKeys, '#6f667a', 0.3]] as const) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(where, 3)); geo.computeVertexNormals(); const lies = add(scene, geo, stuff('plain', color, { roughness: 1, transparent: true, opacity, depthWrite: false, relief: 0.5 }), 0, 0, 0); lies.castShadow = false; lies.raycast = () => {}; lies.userData.part = 'dust'; }

  // Dust in the air, never quite settling
  const SPECKS = 46, motes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0046, 5, 4), kit.glint({ color: '#cfc6dc', transparent: true, opacity: 0.35 }), SPECKS), where = new THREE.Matrix4(), specks = Array.from({ length: SPECKS }, () => { const a = rnd() * 6.28, r = 1.7 + rnd() * 1.2; return [cos(a) * r, rnd() * 2.3, min(0.5, sin(a) * r), rnd() * 6.28] as const; });   // not right in front of anyone’s eye
  motes.castShadow = motes.receiveShadow = false; motes.frustumCulled = false; motes.raycast = () => {}; scene.add(motes);
  const settle = (t: number) => { specks.forEach(([x, y, z, a], i) => motes.setMatrixAt(i, where.makeTranslation(x + sin(t * 0.21 + a) * 0.12, 0.1 + (((y - t * 0.022) % 2.3) + 2.3) % 2.3, z + cos(t * 0.17 + a) * 0.1))); motes.instanceMatrix.needsUpdate = true; };

  d.wainscot(X, Z, 0.7, '#565061', '#3f3945'); d.doormat(0.55, Z - 0.5, '#5b5468'); d.blocks(X - 0.03, 1.62, 1.3, -PI / 2, 9, 7, ['#6f6770', '#544c5a', '#857a80', '#464150']); d.plant(3.1, 0, -2.7, 1.1, '#5b5468', '#667059'); under(3.1, -2.7, 0.36, 0.36);
  d.picture(2.3, 1.72, Z - 0.03, PI, 0.5, 0.66, abstract('#cbbfd0', ['#5b5468', '#a497b8', '#b8904a', '#332b38']), '#463c50'); d.stool(1.55, Z - 0.42, '#7a6a92', 0.6); under(1.55, Z - 0.42, 0.3, 0.3, 0.5);
  d.done();

  // light: the screen first. It comes from behind the glass, so that what stands near isn't burnt white, and the top of the case keeps it off the ceiling
  const LIT = 15, glow = new THREE.SpotLight('#c4bce5', LIT, 14, 1.2, 0.5, 0.8); glow.userData.part = 'glow'; glow.position.set(-0.64, 1.5, -3.24); glow.target.position.set(-0.4, 0.75, 0); glow.shadow.camera.near = 0.07; scene.add(glow, glow.target); kit.still(glow, { size: 2048 }); glow.shadow.bias = -0.0006; glow.shadow.radius = 6;
  box(scene, 0.92, 0.006, 0.42, dark, -0.55, 1.605, -3.08);
  scene.add(new THREE.HemisphereLight('#9a96a8', '#5e5768', 0.8));
  const HANG = { x: 2.55, z: -1.12 }, swing = pendant([HANG.x, H, HANG.z], '#4a4066', 5.5, 0.14), hung = scene.children.find((o) => o.children.some((c) => c instanceof THREE.PointLight))!;
  let spills = () => {};
  sideLamp('west', hotspot('composition-room:redlamp', 3, [-X + 0.05, 2.42, 0], PI / 2), 1.5); sideLamp('east', hotspot('composition-room:greenlamp', 1, [X - 0.05, 2.38, 0], -PI / 2), 1.3);
  const back = new THREE.SpotLight('#b9b0dc', 10, 5, 0.86, 1, 1.2); back.position.set(-0.5, 2.0, -0.7); back.target.position.set(-0.6, 1.1, -3.2); scene.add(back, back.target);      // what the room gives back of it
  for (const [power, x, z] of [[1.8, 0.5, 0.2], [0.9, -1.7, 0.6]] as const) { const l = new THREE.PointLight('#c8c1d8', power, 5, 1.5); l.position.set(x, 1.75, z); scene.add(l); }
  {   // What gets past the shade: over the lamp the wall is dim, not cut off, and under it the light comes in by degrees. The picture says how many times brighter, in ninths
    const warm = new THREE.Color('#ffb898'), times = (k: number) => new THREE.Color(1, 1, 1).lerp(new THREE.Color(1 + warm.r * 8, 1 + warm.g * 8, 1 + warm.b * 8), Math.max(0, k)).multiplyScalar((1 + Math.min(0, k)) / 9);
    const fade = texture(64, 128, (g, w, h) => { const up = g.createLinearGradient(0, 0, 0, h), along = g.createLinearGradient(0, 0, w, 0), { r, g: n, b } = new THREE.Color(1 / 9, 1 / 9, 1 / 9).convertLinearToSRGB(); for (const [at, k] of [[0, 0.17], [0.42, 1], [0.5, 0.75], [0.56, -0.6], [1, 0]] as const) up.addColorStop(at, `#${times(k).getHexString()}`); for (const [at, a] of [[0, 0], [0.6, 0], [1, 1]] as const) along.addColorStop(at, `rgba(${r * 255},${n * 255},${b * 255},${a})`); for (const f of [up, along]) { g.fillStyle = f; g.fillRect(0, 0, w, h); } });
    const strip = new THREE.PlaneGeometry(4.2, 0.6); strip.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: 4 }, () => [9, 9, 9, 1]).flat(), 4));
    const spill = add(scene, strip, kit.glint({ map: fade, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), X - 0.008, H - 0.3, -Z + 2.1, -PI / 2); spill.castShadow = false; spill.raycast = () => {}; spill.userData.part = 'halo';
    spills = () => { const { x, z } = hung.rotation; spill.rotation.x = x; spill.position.y = H - 0.3 + z * (X - HANG.x) - x * (spill.position.z - HANG.z); };          // the edge of the shade's shadow goes up and down as the lamp swings, and this with it
  }
  const hole = new THREE.SpotLight('#ffe0b4', 18, 5, 0.6, 1, 1.2); hole.position.set(-1.2, H + 0.25, Z - 0.42); hole.target.position.set(-1.1, 0, Z - 0.75); scene.add(hole, hole.target);      // and a little of the workshop's, down the ladder
  kit.dropSmallShadows();

  let playing = false;
  const sync = (o: Outside) => { playing = o.playing; keys.jam(!o.lit.includes('composition-room')); };
  sync(now);
  kit.fill('indoors');
  return {
    scene, views, hotspots: kit.hotspots, sync,
    update(t, mood) {
      swing(t, mood.calm); spills(); settle(mood.calm ? 0 : t);
      computer.update(t, playing, mood.calm); rest.update(t, mood, playing);
      glow.intensity = LIT * (playing && !mood.calm ? 1.15 + sin(t * 6.2) * 0.15 : 1);
    },
    where: 'indoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
