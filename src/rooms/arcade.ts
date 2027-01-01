// The arcade: violet, windowless, under the record shop. One wall to read, one wall to hit things. What light there is comes out of glass tubes.
import * as THREE from 'three';
import type { Work } from '../content/types.ts';
import { buildCoin, pixels } from './coin.ts';
import { cover } from './covers.ts';
import { PAPERS, type Colours } from './papers.ts';
import { dressing, mergeInto } from './dressing.ts';
import { makeKit, type Draw, type P3 } from './kit.ts';
import { bent, cut, own } from './shapes.ts';
import { buildDoor, buildLadder, buildShell } from './shell.ts';
import { chamfered, grained } from './surface.ts';
import type { Room, View } from './types.ts';

const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 2] },
  { name: 'east', yaw: -Math.PI / 2, eye: [0.3, 1.6, 0] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.15] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [-0.3, 1.6, 0] },
];
const SLOTS = 3, GAP = 1.06;
const READ = PAPERS['arcade:novels']!;
const PLAY = PAPERS['arcade:games']!;
type Outline = readonly (readonly [number, number])[];
const outline = (line: Outline) => new THREE.Shape(line.map(([a, b]) => new THREE.Vector2(a, b)));

/** The strip pressed into the edge of a board all the way round, a little proud of it. The board is `wide` thick and lies across z. */
const edging = (shape: THREE.Shape, wide: number, proud = 0.009): THREE.BufferGeometry =>
  new THREE.ExtrudeGeometry(shape, { depth: wide - 0.008, bevelSize: proud, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 14 }).translate(0, 0, -wide / 2 + 0.004);

/** A round floor cushion, `h` high at its seam's middle; `sat` is how far somebody has pressed it down. */
function pouf(r: number, h: number, sat: number): THREE.BufferGeometry {
  const N = 42, line = [...[0, 0.6, 0.86, 0.96].map((x) => [x, -1] as const), ...[1, 0.97, 0.9, 0.8, 0.68, 0.54, 0.4, 0.28, 0.17, 0.09, 0.04, 0].map((x) => [x, 1] as const)].map(([x, up]) => new THREE.Vector2(r * x, h / 2 + up * h / 2 * (1 - x ** 3.4) ** 0.45)), M = line.length - 1;
  const g = new THREE.LatheGeometry(line, N), p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), far = Math.hypot(x, z), a = Math.atan2(z, x), fold = 1 + 0.022 * Math.cos(a * 14) * (far / r) ** 4, up = y > h * 0.55 ? 1 : 0;
    p.setXYZ(i, x * fold, y - up * (sat * Math.exp(-((x * x + z * z) / (r * r * 0.42))) + 0.03 * Math.exp(-far * far / 0.0022)), z * fold);
  }
  g.computeVertexNormals(); const n = g.attributes.normal!, v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let j = 0; j <= M; j++) { const a = j, b = N * (M + 1) + j; v.fromBufferAttribute(n, a).add(w.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }      // and no crease where it starts
  for (let i = 0; i <= N; i++) { n.setXYZ(i * (M + 1), 0, -1, 0); n.setXYZ(i * (M + 1) + M, 0, 1, 0); }
  return g;
}

/** Soft in the middle and nothing at its edges: what a tube does to whatever is near it. As numbers, for where there is no canvas. */
function falloff(): THREE.DataTexture {
  const N = 48, px = new Uint8Array(N * N * 4), at = (i: number) => { const k = 1 - Math.abs((i + 0.5) / N * 2 - 1); return (k * k * (3 - 2 * k)) ** 1.25; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; px[i] = px[i + 1] = px[i + 2] = 255 * (at(x) * at(y)) ** (1 / 2.2); px[i + 3] = 255; }
  const t = new THREE.DataTexture(px, N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}

export function buildArcade(works: Work[]): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0d0a16');
  const kit = makeKit(scene, 336484248), d = dressing(kit), { paint, spot, lathe } = d;                // the dice stand where they always did when the covers were drawn
  const { stuff, add, box, cyl, ball, rod, hotspot, texture, sideLamp, pendant, under, inside } = kit;
  const X = 3.6, Z = 3.4, H = 2.7, dice = own(417), one = <T,>(a: readonly T[]) => a[Math.floor(dice() * a.length)]!;
  /** Parts of one thing that is clicked as a whole: built apart, then put in as a handful of pieces. */
  const put = (into: THREE.Object3D, build: (g: THREE.Group) => void) => { const g = new THREE.Group(); build(g); mergeInto(into, g); return into; };

  const black = paint('painted', '#1f1b29', { under: '#5d5768', worn: 0.4, roughness: 0.5 }), plum = paint('painted', '#3f3163', { under: '#6d5c8c', worn: 0.4, foot: 0.12 }), dark = paint('plain', '#15121d');
  const brass = paint('brass', '#b58a45'), dull = paint('brass', '#8f7440', { worn: 0.15 }), chrome = paint('iron', '#b9bcc8', { metalness: 0.55, roughness: 0.26, worn: 0.15, under: '#6b6572' }), iron = paint('iron', '#4a4954', { worn: 0.45, under: '#7a5a4c' });
  const red = paint('plain', '#d8402f', { roughness: 0.32 }), blue = paint('plain', '#3f86d8', { roughness: 0.32 }), amber = paint('plain', '#e8b23f', { roughness: 0.32 }), pale = paint('plain', '#e2d8bd', { roughness: 0.6 });
  const neon = (color: string, power = 1.5) => kit.glow({ color, emissive: color, emissiveIntensity: power, roughness: 0.5 });
  const cyan = neon('#5fd8f2'), magenta = neon('#f06fd4', 1.35), lilac = neon('#a884ff', 1.4), reject = neon('#ff5030', 1);

  // The light of a tube does two things: a shine of its own round the glass, and a wash that brings up the colours of whatever it falls on
  const soft = falloff(), LIT = { map: soft, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide } as const;
  const halos = ([[THREE.AdditiveBlending, {}], [THREE.CustomBlending, { blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }]] as const).map(([blending, how]) => ({ m: kit.glint({ ...LIT, blending, ...how }), at: [] as number[], up: [] as number[], uv: [] as number[], tone: [] as number[], faces: [] as number[] }));
  const ALONG: Outline[number] = [0.5, 0.5];
  /** A card round `c`, reaching `u` one way and `v` the other. `run`: how much of the falling off there is along `u`; with ALONG it is as strong all along. */
  const card = (kind: 'shine' | 'wash', [x, y, z]: P3, u: P3, v: P3, color: string, k: number, [u0, u1]: Outline[number] = [0, 1]) => {
    const h = halos[kind === 'shine' ? 0 : 1]!, i = h.at.length / 3, n = new THREE.Vector3(...u).cross(new THREE.Vector3(...v)).normalize(), c = new THREE.Color(color).multiplyScalar(k);
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { h.at.push(x + s * u[0] + t * v[0], y + s * u[1] + t * v[1], z + s * u[2] + t * v[2]); h.up.push(n.x, n.y, n.z); h.uv.push(s < 0 ? u0 : u1, (t + 1) / 2); h.tone.push(c.r, c.g, c.b, 1); }
    h.faces.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  /** The same on the carpet. */
  const pool = (x: number, z: number, a: number, b: number, color: string, k: number) => card('wash', [x, 0.017, z], [a, 0, 0], [0, 0, -b], color, k);

  // The carpet: one width of a loud print, over and over, laid in three lengths; and where people walk, from the door to the machines and to the ladder, what is left of it
  const print: Draw = (g, w, h) => {
    const S = w / (X * 2), to = (x: number, z: number) => [(x + X) * S, (z + Z) * S] as const, T = 1.2, loud = ['#38b6ea', '#e0489f', '#8f63f2', '#f0b33c', '#4fd0a6'], cells: [number, number, number, number, number][] = [];
    g.fillStyle = '#2f284f'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
    for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) cells.push([(i + 0.5 + (dice() - 0.5) * 0.45) / 6 * T, (k + 0.5 + (dice() - 0.5) * 0.45) / 6 * T, dice() * 6.3, (i * 2 + k * 3) % 5, (i * 5 + k * 2) % 6]);
    for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) for (const [x, z, turn, c, sort] of cells) {
      const [px, py] = to(-X + a * T + x, -Z + b * T + z); g.save(); g.translate(px, py); g.rotate(turn); g.scale(S * 0.84, S * 0.84); g.strokeStyle = g.fillStyle = loud[c]!; g.lineWidth = 0.027; g.beginPath();
      if (sort === 0) { g.moveTo(-0.11, 0); for (let k = 0; k < 4; k++) g.lineTo(-0.055 + k * 0.055, k % 2 ? 0.03 : -0.045); g.stroke(); }
      else if (sort === 1) { g.arc(0, 0, 0.05, 0, 6.3); g.stroke(); }
      else if (sort === 2) { g.moveTo(0, -0.06); g.lineTo(0.055, 0.04); g.lineTo(-0.055, 0.04); g.closePath(); g.fill(); }
      else if (sort === 3) { g.moveTo(-0.1, 0); g.bezierCurveTo(-0.05, -0.09, 0, 0.09, 0.05, 0); g.stroke(); }
      else if (sort === 4) { for (const k of [-1, 0, 1]) { g.moveTo(k * 0.05 + 0.016, 0); g.arc(k * 0.05, 0, 0.016, 0, 6.3); } g.fill(); }
      else { g.arc(0, 0, 0.055, 0.4, 3.6); g.stroke(); }
      g.restore();
    }
    const tread = (points: Outline, wide: number, k: number) => {
      const line = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(60);
      for (const p of line) for (let i = 0; i < 3; i++) { const [px, py] = to(p.x + (dice() - 0.5) * wide * 0.7, p.z + (dice() - 0.5) * 0.12), r = wide * S * (0.34 + dice() * 0.3), f = g.createRadialGradient(px, py, 0, px, py, r); f.addColorStop(0, `rgba(122,114,140,${k})`); f.addColorStop(1, 'rgba(122,114,140,0)'); g.fillStyle = f; g.fillRect(px - r, py - r, r * 2, r * 2); }
    };
    tread([[0.55, 3.2], [0.5, 1.8], [0.25, 0.2], [0.05, -1.2], [0.1, -1.9]], 0.8, 0.2); tread([[-0.55, -2.15], [0.1, -2.0], [0.95, -2.12]], 0.7, 0.24); tread([[-1.2, 2.9], [-0.7, 1.9], [0.15, 0.9]], 0.55, 0.15); tread([[-2.1, 2.2], [-1.5, 1.6], [-0.6, 1.5]], 0.5, 0.1);
    for (const x of [-1.24, 1.16]) { const [px] = to(x, 0); g.fillStyle = 'rgba(16,12,30,.75)'; g.fillRect(px, 0, 4, h); g.fillStyle = 'rgba(150,140,180,.25)'; g.fillRect(px + 4, 0, 5, h); }
  };
  buildShell(kit, { x: X, z: Z, h: H, wall: stuff('plaster', '#33285a', { under: '#5b4a70', worn: 0.3 }), floor: stuff('plain', '#ffffff', { map: texture(1536, Math.round(1536 * Z / X), print), roughness: 1, relief: 3 }), ceiling: '#2c2346', trim: plum });
  for (const o of scene.children) if (o instanceof THREE.Mesh && o.position.y === H) { const c = new THREE.Color('#3d3160'); (o.material.userData.uniforms.uUnder.value as THREE.Vector4).set(c.r, c.g, c.b, 1); }          // where it has gone, a paler violet: brown patches looked like clouds

  // WALLS: old carpet glued to boards, a pin in each corner, with the plaster showing between one and the next
  { const cloths = ['#5a478e', '#514290', '#63478c'].map((c) => paint('cloth', c, { worn: 0.2, under: '#7565a0', relief: 2.5 }));
    const run = (x: number, z: number, yaw: number, edges: readonly number[]) => edges.slice(1).forEach((b, i) => {
      const a = edges[i]!, w = b - a - 0.035, g = spot(x, 1.46, z, yaw); g.position.add(new THREE.Vector3(Math.cos(yaw) * (a + b) / 2, 0, -Math.sin(yaw) * (a + b) / 2));
      add(g, chamfered(w, 1.4, 0.03, 0.01, 'y'), cloths[(i * 2 + Math.round(yaw) + 3) % 3]!, 0, 0, 0.015); if (w > 0.5) for (const s of [-1, 1]) for (const t of [-1, 1]) cyl(g, 0.013, 0.013, 0.008, dull, s * (w / 2 - 0.05), t * 0.64, 0.033, 8).rotation.x = Math.PI / 2;
    });
    const long = [-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6], side = [-3.4, -2.65, -1.59, -0.53, 0.53, 1.59, 2.65, 3.4]; run(0, -Z, 0, [-3.6, -2.4, -1.2, 0, 1.3, 2.85, 3.6]); run(0, Z, Math.PI, long); run(-X, 0, Math.PI / 2, side); run(X, 0, -Math.PI / 2, side);
    d.wainscot(X, Z, 0.7, '#46387a', '#6c57a8');
  }

  // A line of light under the ceiling, all the way round: tubes in clips, with a gap for the lamp on either side
  const tube = (p: THREE.Object3D, m: THREE.Material, r: number, ...points: P3[]) => { points.slice(1).forEach((b, i) => { rod(p, points[i]!, b, r, m).castShadow = false; ball(p, r, m, ...b).castShadow = false; }); ball(p, r, m, ...points[0]!).castShadow = false; };
  const UP = H - 0.2, bar = (from: P3, to: P3, m: THREE.Material, color: string, out: P3) => {
    const g = spot(0, 0, 0), mid = from.map((v, i) => (v + to[i]!) / 2) as P3, half = from.map((v, i) => (to[i]! - v) / 2) as P3, flat = Math.abs(out[0]) > 0.5, on = (k: number, dy: number): P3 => [mid[0] + out[0] * k, mid[1] + dy, mid[2] + out[2] * k];
    tube(g, m, 0.015, from, to); for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, p = from.map((v, k) => v + (to[k]! - v) * t - out[k]! * 0.012) as P3; box(g, flat ? 0.04 : 0.035, 0.05, flat ? 0.035 : 0.04, chrome, ...p); }
    for (const p of [from, to]) { const e = rod(g, p, p.map((v, k) => v + Math.sign(half[k]!) * (p === from ? 0.07 : -0.07)) as P3, 0.019, dark); e.castShadow = false; }
    const L = Math.abs(half[0] + half[2]), F = 0.16, near = half.map((v) => v / L) as P3, part = (from: number, to: number, fade: Outline[number]) => card('shine', on(0.03, 0).map((v, i) => v + near[i]! * (from + to) / 2) as P3, near.map((v) => v * (to - from) / 2) as P3, [0, 0.12, 0], color, 0.5, fade);
    part(-L + F, L - F, ALONG); part(-L - 0.1, -L + F, [0, 0.5]); part(L - F, L + 0.1, [0.5, 1]);
  };
  bar([-X + 0.1, UP, -Z + 0.05], [X - 0.1, UP, -Z + 0.05], cyan, '#27a8e0', [0, 0, 1]); bar([X - 0.1, UP, Z - 0.05], [-X + 0.1, UP, Z - 0.05], lilac, '#7a4cff', [0, 0, -1]);
  for (const s of [-1, 1]) { bar([-X + 0.05, UP, s * 0.24], [-X + 0.05, UP, s * (Z - 0.1)], magenta, '#e23cb8', [1, 0, 0]); bar([X - 0.05, UP, s * 0.24], [X - 0.05, UP, s * (Z - 0.1)], cyan, '#27a8e0', [-1, 0, 0]); }
  for (const [nx, nz, color, k] of [[0, 1, '#27a8e0', 1], [0, -1, '#7a4cff', 1.2], [1, 0, '#e23cb8', 0.8], [-1, 0, '#27a8e0', 0.8]] as const) {         // and what all the tubes on one wall do to it, to the ceiling and to the carpet along it
    const wx = -nx * (X - 0.045), wz = -nz * (Z - 0.045), half: P3 = nx ? [0, 0, Z] : [X, 0, 0]; card('shine', [wx, UP - 0.05, wz], half, [0, 0.4, 0], color, 0.07 * k, ALONG); card('wash', [wx, UP - 0.25, wz], half, [0, 0.75, 0], color, 4 * k, ALONG);
    card('wash', [wx + nx * 0.2, H - 0.006, wz + nz * 0.2], half, [nx * 0.6, 0, nz * 0.6], color, 3 * k, ALONG); pool(wx + nx * 0.6, wz + nz * 0.6, nx ? 1.1 : X, nx ? Z : 1.1, color, 1.4 * k);
  }

  // NORTH: two machines playing by themselves, a television with two cushions, and every cable tied down.
  // The one with the blocks is tall and stepped like what falls in it; the one with the ripples is low and round.
  const machines = hotspot('arcade:cabinets', 0, [0, 0, 0]);
  const glass = (draw: Draw, power: number) => kit.glow({ color: '#0b0d14', emissive: '#ffffff', emissiveMap: texture(256, 192, draw), emissiveIntensity: power, roughness: 0.2 });
  const tubeGlass = (edge: string, middle: string): Draw => (g, w, h) => { const f = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.6); f.addColorStop(0, middle); f.addColorStop(1, edge); g.fillStyle = f; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < h; y += 12) g.fillRect(0, y, w, 5); };
  interface Make { x: number; turn: number; side: Outline; body: string; board: string; trim: string; art: (g: THREE.Group) => void; deck: [number, number, number, number]; screen: [number, number]; top: (g: THREE.Group, body: THREE.Material, trim: THREE.Material) => void; back: number; sticks: readonly [THREE.Material, THREE.Material] }
  const machine = ({ x, turn, side, body: color, board, trim: line, art, deck: [dz, dy, dl, slope], screen: [sy, sz], top, back, sticks }: Make) => {
    const g = new THREE.Group(); g.position.set(x, 0, -2.88); g.rotation.y = turn; g.userData.part = 'machine'; machines.add(g);
    const body = paint('painted', color, { under: '#b59468', worn: 0.24, foot: 0.22, relief: 0.4, roughness: 0.42 }), panel = paint('painted', board, { under: '#a5875f', worn: 0.45, foot: 0.25, relief: 0.4, roughness: 0.45 }), trim = kit.glow({ color: line, emissive: line, emissiveIntensity: 0.35, roughness: 0.4 }), plate = paint('iron', '#6a6878', { worn: 0.3, under: '#a8a4b2', roughness: 0.34, metalness: 0.45, stain: '#2a2630', relief: 0.5 });
    put(g, (p) => {
      for (const s of [-1, 1]) { add(p, cut(side, 0.038, 0.002), panel, s * 0.385, 0, 0); add(p, edging(outline(side), 0.02).rotateY(-Math.PI / 2), trim, s * 0.385, 0, 0); const face = new THREE.Group(); face.position.x = s * 0.405; face.scale.x = s; p.add(face); art(face); }
      const front = side[1]![0] - 0.05; box(p, 0.736, dy - 0.2, front + 0.4, body, 0, (dy - 0.2) / 2 + 0.1, (front - 0.4) / 2); box(p, 0.72, 0.1, front + 0.36, dark, 0, 0.05, (front - 0.42) / 2); box(p, 0.728, 0.13, 0.012, plate, 0, 0.175, front + 0.006); for (const k of [-0.32, 0, 0.32]) ball(p, 0.011, chrome, k, 0.175, front + 0.013);
      box(p, 0.736, back - 0.9, 0.3, black, 0, (back + 0.9) / 2, -0.24);
      // The door the coins go in by: a frame, two slots, a lit button to get one back, a flap, and a lock that is newer than the rest
      const door = new THREE.Group(); door.position.set(0, (dy + 0.12) / 2, front + 0.004); p.add(door); box(door, 0.4, 0.4, 0.022, plate, 0, 0, 0.006); box(door, 0.34, 0.34, 0.02, black, 0, 0, 0.014); for (const s of [-1, 1]) for (const t of [-1, 1]) ball(door, 0.009, chrome, s * 0.185, t * 0.185, 0.018);
      for (const s of [-1, 1]) { box(door, 0.09, 0.13, 0.014, chrome, s * 0.082, 0.075, 0.028); box(door, 0.014, 0.075, 0.006, dark, s * 0.082 - 0.018, 0.085, 0.036); box(door, 0.026, 0.036, 0.014, reject, s * 0.082 + 0.021, 0.08, 0.037).castShadow = false; box(door, 0.09, 0.075, 0.012, chrome, s * 0.082, -0.09, 0.027); box(door, 0.07, 0.055, 0.008, dark, s * 0.082, -0.09, 0.033); } cyl(door, 0.014, 0.014, 0.02, brass, 0, -0.01, 0.028, 12).rotation.x = Math.PI / 2;
      // The panel under the hands: metal, bare in a ring round each stick and under each thumb
      add(p, cut([[dz - dl / 2 - 0.14, dy - 0.16], [front, dy - 0.16], [dz + dl / 2 * Math.cos(slope), dy - dl / 2 * Math.sin(slope) - 0.055], [dz + dl / 2 * Math.cos(slope) + 0.008, dy - dl / 2 * Math.sin(slope) - 0.004], [dz - dl / 2 * Math.cos(slope), dy + dl / 2 * Math.sin(slope) - 0.004], [dz - dl / 2 - 0.14, dy + dl / 2 * Math.sin(slope)]], 0.734), body, 0, 0, 0);
      const deck = new THREE.Group(); deck.position.set(0, dy, dz); deck.rotation.x = slope; p.add(deck); box(deck, 0.73, 0.008, dl - 0.02, plate, 0, 0, 0); const bare = paint('iron', '#cfcbd2', { metalness: 0.4, roughness: 0.3, worn: 0.1 });
      for (const s of [-1, 1]) { const at = s * 0.19 - 0.1; cyl(deck, 0.062, 0.062, 0.002, bare, at, 0.005, 0.01, 24); cyl(deck, 0.03, 0.036, 0.018, dark, at, 0.012, 0.01, 18); rod(deck, [at, 0.01, 0.01], [at + s * 0.006, 0.115, 0.022], 0.0095, chrome); ball(deck, 0.034, s < 0 ? sticks[0] : sticks[1], at + s * 0.006, 0.13, 0.024); [red, amber, blue].forEach((m, k) => { const bx = at + 0.095 + k * 0.055, bz = 0.03 - k * 0.026; cyl(deck, 0.029, 0.029, 0.004, bare, bx, 0.005, bz, 18); cyl(deck, 0.021, 0.023, 0.02, m, bx, 0.012, bz, 18); }); }
      top(p, body, trim);
    });
    const screen = new THREE.Group(); screen.position.set(0, sy, sz); screen.rotation.x = -0.29; g.add(screen);
    put(screen, (p) => { box(p, 0.734, 0.54, 0.02, black, 0, 0, -0.002); for (const s of [-1, 1]) { const a = box(p, 0.734, 0.05, 0.07, black, 0, s * 0.236, 0.032), b = box(p, 0.062, 0.5, 0.07, black, s * 0.335, 0, 0.032); a.rotation.x = -s * 0.35; b.rotation.y = -s * 0.35; } });
    return { g, screen };
  };
  const STEPS: Outline = [[-0.4, 0], [0.4, 0], [0.4, 0.05], [0.27, 0.05], [0.27, 0.12], [0.135, 0.12], [0.135, 0.19], [-0.135, 0.19], [-0.135, 0.12], [-0.27, 0.12], [-0.27, 0.05], [-0.4, 0.05]], tint = (c: string) => paint('painted', c, { worn: 0.4, under: '#8a7598', relief: 0.3, roughness: 0.45 });
  const tall = machine({
    x: -0.32, turn: 0.2, body: '#6a4db4', board: '#2f2454', trim: '#ff5fc4', deck: [0.345, 1.03, 0.29, 0.37], screen: [1.35, 0.055], back: 1.92, sticks: [red, blue],
    side: [[-0.42, 0.03], [0.31, 0.03], [0.31, 0.86], [0.475, 0.91], [0.495, 0.985], [0.23, 1.1], [0.17, 1.24], [0.16, 1.48], [0.28, 1.6], [0.35, 1.67], [0.35, 1.93], [-0.42, 1.93]],
    art: (p) => { [['#e0489f', 0.28], ['#f0b33c', 0.46], ['#38b6ea', 0.6]].forEach(([c, y], i) => add(p, cut([[-0.4, y as number], [0.29, (y as number) + 0.34], [0.29, (y as number) + 0.34 - 0.13 + i * 0.03], [-0.4, (y as number) - 0.13 + i * 0.03]].reverse() as [number, number][], 0.004, 0.001), tint(c as string), 0, 0, 0)); },
    top: (p, body, trim) => {
      add(p, cut([[-0.12, 1.6], [0.02, 1.6], [0.27, 1.63], [0.315, 1.69], [0.315, 1.92], [-0.12, 1.92]], 0.734), body, 0, 0, 0); for (let i = 0; i < 9; i++) box(p, 0.045, 0.012, 0.012, dark, (i - 4) * 0.07, 1.655, 0.298);
      const sign = box(p, 0.7, 0.19, 0.016, glass((g, w, h) => { g.fillStyle = '#ffcf52'; g.fillRect(0, 0, w, h); const S = w / 14; [['#d63a6e', [[0, 1], [1, 1], [2, 1], [1, 2]]], ['#2f7fd6', [[4, 2], [5, 2], [5, 1], [6, 1]]], ['#6a3fc4', [[8, 1], [8, 2], [9, 2], [10, 2]]], ['#1f9a6c', [[12, 1], [13, 1], [12, 2], [13, 2]]]].forEach(([c, all]) => { g.fillStyle = c as string; for (const [a, b] of all as [number, number][]) g.fillRect(a * S + 1, (b - 0.5) * h / 3 + 2, S - 2, h / 3 - 4); }); }, 0.95), 0, 1.81, 0.318); sign.castShadow = false; for (const y of [1.705, 1.913]) box(p, 0.734, 0.014, 0.026, chrome, 0, y, 0.324);
      const crown = outline(STEPS); add(p, new THREE.ExtrudeGeometry(crown, { depth: 0.05, bevelEnabled: false }), body, 0, 1.935, 0.27); add(p, edging(crown, 0.03, 0.013), trim, 0, 1.935, 0.3); for (const [a, b, c] of [[0, 0.15, '#f0b33c'], [-0.068, 0.082, '#38b6ea'], [0, 0.082, '#38b6ea'], [0.068, 0.082, '#38b6ea']] as const) box(p, 0.056, 0.056, 0.012, tint(c), a, 1.935 + b, 0.327);
    },
  }), low = machine({
    x: 0.72, turn: 0.05, body: '#2f9aa2', board: '#123c4a', trim: '#ffb340', deck: [0.33, 0.875, 0.29, 0.34], screen: [1.175, 0.05], back: 1.42, sticks: [amber, red],
    side: [[-0.4, 0.03], [0.31, 0.03], [0.31, 0.7], [0.46, 0.76], [0.48, 0.83], [0.215, 0.935], [0.165, 1.06], [0.16, 1.3], [0.24, 1.4], [0.24, 1.43], [-0.4, 1.43]],
    art: (p) => { for (const [r, c] of [[0.24, '#38b6ea'], [0.165, '#e88bb8'], [0.09, '#f0b33c']] as const) add(p, new THREE.TorusGeometry(r, 0.02, 4, 30), tint(c), 0.0, 0.5, -0.06).rotation.y = Math.PI / 2; },
    top: (p, body, trim) => {
      const arch = (r: number, h: number) => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.absellipse(0, 0, r, h, 0, Math.PI, false); return s; }, dome = arch(0.4, 0.29); add(p, grained(new THREE.ExtrudeGeometry(dome, { depth: 0.62, bevelEnabled: false, curveSegments: 20 })), body, 0, 1.43, -0.38); add(p, edging(dome, 0.03, 0.013), trim, 0, 1.43, 0.218);
      const sign = new THREE.ShapeGeometry(arch(0.335, 0.225), 20), uv = sign.attributes.uv!, at = sign.attributes.position!; for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) / 0.67 + 0.5, at.getY(i) / 0.225); add(p, sign, glass((g, w, h) => { ['#ff9ad2', '#d63a8a', '#ffd9ec', '#2fa8c8', '#fff2c8'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.ellipse(w / 2, h, w * (0.5 - i * 0.1) * (i ? 1 : 2), h * (1 - i * 0.2) * (i ? 1 : 2), 0, 0, 6.3); g.fill(); }); }, 0.9), 0, 1.452, 0.254).castShadow = false; box(p, 0.7, 0.014, 0.02, chrome, 0, 1.446, 0.256);
    },
  });
  const blocks = tall.screen, ripples = low.screen, CELL = 0.041, bright = ['#ff6b5e', '#ffd05a', '#6fe0a0', '#5fb4ff', '#c98bff'].map((c) => kit.glint({ color: c }));
  for (const [s, m] of [[blocks, glass(tubeGlass('#0a1a30', '#1f4468'), 1)], [ripples, glass(tubeGlass('#08202c', '#175a68'), 1)]] as const) box(s, 0.6, 0.42, 0.012, m, 0, 0, 0.012).castShadow = false;
  put(blocks, (g) => { pixels(kit, g, ['#  ## ##  ##', '## ######## ', '#### #######'], CELL, bright[3]!).position.set(0, -0.145, 0.024); pixels(kit, g, [' #  ## #', '        ', '    #   '], CELL, bright[1]!).position.set(0.02, -0.145, 0.026); });
  const falling = new THREE.Group(); blocks.add(falling); put(falling, (g) => { pixels(kit, g, [' # ', '###'], CELL, bright[0]!); });
  const rings = [0, 1, 2, 3].map((i) => { const o = add(ripples, new THREE.TorusGeometry(0.17, 0.008, 6, 40), bright[2 + i % 3]!, 0, 0, 0.026); o.castShadow = false; return o; });
  under(-0.32, -2.9, 0.84, 0.86, 0.85); under(0.72, -2.9, 0.84, 0.82, 0.85); pool(-0.25, -2.05, 0.75, 0.75, '#c04cff', 3.4); pool(0.76, -2.05, 0.75, 0.75, '#2fd0e8', 3.4);

  // The television: a wooden box with round shoulders, a bulging tube, cloth over the speaker; on a low bench with the console in it
  const TV = 2.1, TVZ = -2.75;
  { const g = spot(TV, 0, TVZ, -0.22), wood = paint('wood', '#5b3a4c', { worn: 0.55, under: '#a57a6a', foot: 0.1 }), veneer = paint('wood', '#7a4a34', { worn: 0.4, roughness: 0.5 }), cloth = paint('cloth', '#8d7a66'), cream = paint('painted', '#dcd2b8', { under: '#a89a72', worn: 0.4, relief: 0.3, roughness: 0.55 });
    box(g, 1.3, 0.05, 0.54, wood, 0, 0.35, 0); box(g, 1.34, 0.022, 0.58, dull, 0, 0.386, 0); box(g, 1.24, 0.04, 0.5, wood, 0, 0.085, 0); box(g, 1.24, 0.26, 0.02, wood, 0, 0.21, -0.23); for (const x of [-0.61, 0.13, 0.61]) box(g, 0.04, 0.27, 0.5, wood, x, 0.215, 0); for (const x of [-0.55, 0.55]) for (const z of [-0.18, 0.18]) cyl(g, 0.026, 0.018, 0.07, dark, x, 0.035, z, 12);
    box(g, 0.44, 0.22, 0.03, veneer, 0.37, 0.215, 0.235); ball(g, 0.018, brass, 0.21, 0.225, 0.262); box(g, 0.4, 0.012, 0.012, dull, 0.37, 0.3, 0.252); const bay = new THREE.Group(); bay.position.set(TV, 0, TVZ); bay.rotation.y = -0.22; bay.translateX(-0.24); bay.translateY(0.215); inside(bay, 0.7, 0.22, 0.48, 0.7);
    // The console, its cartridge still in the slot
    add(g, cut([[-0.15, 0], [0.15, 0], [0.15, 0.035], [0.11, 0.075], [-0.15, 0.09]], 0.4), cream, -0.26, 0.108, 0.08); box(g, 0.17, 0.09, 0.03, iron, -0.26, 0.22, -0.02); box(g, 0.22, 0.012, 0.05, dark, -0.26, 0.198, -0.02); for (const [x, m] of [[-0.4, red], [-0.34, black]] as const) box(g, 0.045, 0.02, 0.014, m, x, 0.165, 0.215); box(g, 0.4, 0.014, 0.006, red, -0.26, 0.128, 0.232);
    const shell = new THREE.Shape(), R = 0.08, W = 0.48, T = 0.37; shell.absarc(W - R, T - R, R, 0, Math.PI / 2, false); shell.absarc(-W + R, T - R, R, Math.PI / 2, Math.PI, false); shell.absarc(-W + 0.03, -T + 0.03, 0.03, Math.PI, Math.PI * 1.5, false); shell.absarc(W - 0.03, -T + 0.03, 0.03, Math.PI * 1.5, Math.PI * 2, false);
    add(g, new THREE.ExtrudeGeometry(shell, { depth: 0.36, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 }), veneer, 0, 0.79, -0.13); add(g, new THREE.CylinderGeometry(0.3, 0.42, 0.22, 4, 1), black, 0, 0.79, -0.24, 0).rotation.set(-Math.PI / 2, Math.PI / 4, 0);
    box(g, 0.9, 0.68, 0.02, black, 0, 0.785, 0.245); for (const s of [-1, 1]) { box(g, 0.75, 0.045, 0.04, iron, -0.07, 0.785 + s * 0.292, 0.262); box(g, 0.045, 0.6, 0.04, iron, -0.07 + s * 0.367, 0.785, 0.262); }
    box(g, 0.13, 0.26, 0.014, cloth, 0.375, 0.6, 0.258); for (let i = 0; i < 5; i++) box(g, 0.13, 0.01, 0.012, black, 0.375, 0.5 + i * 0.05, 0.266); for (const y of [0.98, 0.84]) { cyl(g, 0.052, 0.052, 0.01, chrome, 0.375, y, 0.258, 24).rotation.x = Math.PI / 2; cyl(g, 0.034, 0.04, 0.04, black, 0.375, y, 0.278, 16).rotation.x = Math.PI / 2; box(g, 0.01, 0.055, 0.012, pale, 0.375, y + 0.006, 0.3).rotation.z = y > 0.9 ? 0.6 : -0.9; }
    for (let i = 0; i < 6; i++) box(g, 0.3, 0.008, 0.014, dark, 0, 1.173, -0.1 + i * 0.04); cyl(g, 0.05, 0.075, 0.035, black, 0, 1.19, 0.02, 18); for (const s of [-1, 1]) { rod(g, [s * 0.02, 1.2, 0.02], [s * 0.3, 1.58, -0.04], 0.008, chrome); ball(g, 0.016, chrome, s * 0.3, 1.58, -0.04); }
    const picture: Draw = (c, w, h) => {
      c.fillStyle = '#5f8fd0'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd977'; c.fillRect(186, 30, 34, 34); c.fillStyle = '#e9f0f2'; for (const [x, y, n] of [[26, 44, 60], [42, 32, 34], [116, 62, 48]] as const) c.fillRect(x, y, n, 14);
      c.fillStyle = '#4b9a5b'; for (let i = 0; i < 16; i++) { const y = 128 - Math.round(Math.sin(i * 0.5) * 2.4) * 10; c.fillRect(i * 16, y, 16, h); } c.fillStyle = '#7a5236'; c.fillRect(0, 168, w, 24); c.fillStyle = '#d14b3e'; c.fillRect(74, 82, 16, 24);
      const f = c.createRadialGradient(w / 2, h / 2, 70, w / 2, h / 2, 175); f.addColorStop(0, 'rgba(8,10,30,0)'); f.addColorStop(1, 'rgba(8,10,30,.85)'); c.fillStyle = f; c.fillRect(0, 0, w, h);
    };
    const tubeFace = new THREE.PlaneGeometry(0.7, 0.55, 12, 10), at = tubeFace.attributes.position!; for (let i = 0; i < at.count; i++) at.setZ(i, 0.028 * (1 - (at.getX(i) / 0.35) ** 2) * (1 - (at.getY(i) / 0.275) ** 2)); add(g, tubeFace, kit.glint({ map: texture(256, 192, picture) }), -0.07, 0.785, 0.258).castShadow = false;
    under(TV, TVZ, 1.3, 0.62, 0.8); pool(TV - 0.12, TVZ + 1.0, 1.1, 0.8, '#4fa0ff', 4); card('wash', [TV, 0.95, -Z + 0.04], [1.0, 0, 0], [0, 0.6, 0], '#3a7cff', 1.6);
  }

  const seats = hotspot('arcade:cushions', 0, [0, 0, 0]);
  put(seats, (g) => {
    const cushion = (x: number, z: number, geo: THREE.BufferGeometry, seam: number, color: string, edge: string, r: number, dip: number) => { const m = paint('cloth', color, { worn: 0.3, foot: 0.03, relief: 1.5 }), e = paint('cloth', edge); add(g, geo, m, x, 0.004, z, 0.4); add(g, new THREE.TorusGeometry(r * 1.0, 0.013, 7, 42), e, x, seam, z).rotation.x = Math.PI / 2; ball(g, 0.024, e, x, dip, z).scale.y = 0.5; under(x, z, r * 1.9, r * 1.9, 0.75); };
    cushion(1.2, -1.62, pouf(0.32, 0.1, 0.045), 0.05, '#c23a3a', '#e2a04a', 0.32, 0.034); cushion(1.88, -1.5, pouf(0.3, 0.25, 0), 0.13, '#2f8f98', '#e6dcc0', 0.3, 0.236);
  });

  // The cables: four of them and a thick black one, strapped together from under the tall machine to under the television, a label at every strap, and every strap hooked to an iron ring in the floor
  const cables = hotspot('arcade:cables', 0, [0, 0, -2.22]);
  put(cables, (g) => {
    const ties = Array.from({ length: 6 }, (_, i) => -0.43 + i * 0.37);
    [['#d6453d', 0.094, 0.026], ['#3f86c8', 0.058, 0.024], ['#e2c14e', 0.082, 0.058], ['#cfcfd4', 0.05, 0.062], ['#191521', 0.016, 0.034]].forEach(([c, z, y], i) => {
      const low = 0.022 + (i % 3) * 0.008, line: P3[] = [[-0.46 + i * 0.036, low, -0.62], [-0.46 + i * 0.036, low, -0.38], [-0.53 + i * 0.03, low, -0.2], [-0.57 + i * 0.018, low, -0.02]]; ties.forEach((x, k) => { line.push([x - 0.05, y as number, z as number], [x + 0.05, y as number, z as number]); if (k < 5) line.push([x + 0.185, 0.02 + (i % 2) * 0.022 + dice() * 0.012, (z as number) + (dice() - 0.5) * 0.075]); }); line.push([1.57 - i * 0.012, low, 0.02], [1.7 - i * 0.03, low, -0.24], [1.84 - i * 0.03, low, -0.6]); add(g, bent(line, i === 4 ? 0.021 : 0.015, 120), i === 4 ? dark : paint('plain', c as string, { roughness: 0.5 }), 0, 0, 0);
    });
    ties.forEach((x, i) => {
      const strap = add(g, new THREE.TorusGeometry(0.052, 0.011, 5, 16), black, x, 0.044, 0.055); strap.rotation.y = Math.PI / 2; strap.scale.set(1.2, 0.88, 2.4);
      cyl(g, 0.045, 0.05, 0.012, iron, x, 0.006, 0.17, 14); const ring = add(g, new THREE.TorusGeometry(0.036, 0.0085, 7, 20), brass, x, 0.044, 0.168); ring.rotation.y = 0.35 + i * 0.2; rod(g, [x, 0.05, 0.11], [x, 0.06, 0.168], 0.009, chrome);
      const tag = new THREE.Group(); tag.position.set(x + 0.125, 0.026, 0.19); tag.rotation.set(-1.1 + (i % 3) * 0.1, (i % 2 ? 0.3 : -0.15), 0.06 * (i - 2)); rod(g, [x + 0.01, 0.05, 0.115], [x + 0.075, 0.03, 0.18], 0.004, pale); g.add(tag); box(tag, 0.11, 0.07, 0.004, pale, 0, 0, 0); box(tag, 0.11, 0.02, 0.005, [red, blue, amber][i % 3]!, 0, 0.024, 0.001); for (const y of [0.002, -0.014]) box(tag, 0.075 - (y < 0 ? 0.02 : 0), 0.006, 0.005, dark, y < 0 ? -0.01 : 0, y, 0.001);
    });
    { const inlet = new THREE.Group(); inlet.position.set(-0.39, 0.047, -0.411); inlet.rotation.y = 0.2; g.add(inlet); box(inlet, 0.28, 0.08, 0.018, dark, 0, -0.004, 0); box(inlet, 0.3, 0.014, 0.13, chrome, 0, 0.032, 0.06).rotation.x = 0.16; for (const s of [-1, 1]) box(inlet, 0.014, 0.07, 0.11, chrome, s * 0.143, -0.01, 0.05); }          // a tin cover where they go into the tall one
    add(g, bent([[0.5, 0.045, 0.06], [0.6, 0.03, 0.01], [0.68, 0.02, -0.2], [0.7, 0.02, -0.6]], 0.016, 20), dark, 0, 0, 0);          // and one for the low machine
  });
  under(0.47, -2.16, 2.1, 0.12, 0.6);

  const keeper = hotspot('arcade:keeper', 0, [-1.42, 0, -1.35], 0.3); keeper.scale.setScalar(0.94);
  const coin = buildCoin(kit, keeper); under(-1.42, -1.35, 0.9, 0.8, 0.5);

  // On the wall over them, a heart that beats and a crooked line: bent glass on pegs, with a lead down to a box
  const heart = new THREE.Group(); heart.position.set(TV, 1.98, -Z + 0.1); scene.add(heart);
  put(heart, (g) => {
    const C = 0.085, half: Outline = [[0.5, 2], [0.5, 3], [2.5, 3], [2.5, 2], [3.5, 2], [3.5, 0], [2.5, 0], [2.5, -1], [1.5, -1], [1.5, -2], [0.5, -2], [0.5, -3]], loop = [...half, ...half.map(([a, b]) => [-a, b] as const).reverse()], at = (k: number, z: number) => loop.map(([a, b]) => [a * C * k, b * C * k, z] as P3);
    const plate = new THREE.ExtrudeGeometry(outline(loop.map(([a, b]) => [a * C, b * C])), { depth: 0.012, bevelSize: 0.03, bevelThickness: 0.004, bevelSegments: 1 }); add(g, plate, paint('painted', '#2a1c48', { roughness: 0.3, worn: 0.2, relief: 0.2 }), 0, 0, -0.045); tube(g, magenta, 0.016, ...at(1, 0), at(1, 0)[0]!); tube(g, neon('#ffb0e4', 0.95), 0.01, ...at(0.6, 0), at(0.6, 0)[0]!);
    for (const [a, b] of [[-2.5, 3], [2.5, 3], [-3.5, 0], [3.5, 0], [0.5, -3]] as const) cyl(g, 0.013, 0.013, 0.05, chrome, a * C, b * C, -0.018, 8).rotation.x = Math.PI / 2;
  });
  card('shine', [TV, 1.98, -Z + 0.12], [0.55, 0, 0], [0, 0.5, 0], '#ff2fb4', 0.42); card('wash', [TV, 1.95, -Z + 0.04], [0.85, 0, 0], [0, 0.8, 0], '#ff4fc0', 6);
  { const g = spot(0, 0, -Z + 0.09), corners = Array.from({ length: 7 }, (_, i) => [-3.2 + i * 0.32, i % 2 ? 1.94 : 1.62, 0] as P3), line = corners.flatMap((p, i) => { const near = (...ks: number[]) => (q?: P3) => q ? ks.map((t) => p.map((v, k) => v + (q[k]! - v) * t) as P3) : []; return [...near(0.4, 0.12, 0.05)(corners[i - 1]), ...(i && i < 6 ? [] : [p]), ...near(0.05, 0.12, 0.4)(corners[i + 1])]; });
    add(g, bent(line, 0.017, 190), cyan, 0, 0, 0).castShadow = false; corners.forEach(([x, y]) => { cyl(g, 0.012, 0.012, 0.06, chrome, x, y - (y > 1.8 ? 0.02 : -0.02), -0.03, 8).rotation.x = Math.PI / 2; }); for (const i of [0, 6]) ball(g, 0.026, dark, ...corners[i]!);
    box(g, 0.2, 0.17, 0.08, black, -1.44, 1.08, -0.02); box(g, 0.165, 0.135, 0.012, chrome, -1.44, 1.08, 0.023); for (const s of [-1, 1]) ball(g, 0.012, black, -1.44 + s * 0.06, 1.08, 0.03); cyl(g, 0.018, 0.022, 0.035, chrome, -1.4, 1.18, -0.02, 10); add(g, bent([corners[6]!, [-1.2, 1.5, -0.03], [-1.24, 1.36, -0.035], [-1.38, 1.28, -0.025], [-1.4, 1.19, -0.02]], 0.008, 24), dark, 0, 0, 0);
    corners.slice(1).forEach((b, i) => { const a = corners[i]!, m: P3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -Z + 0.12], u: P3 = [(b[0] - a[0]) / 2 * 1.2, (b[1] - a[1]) / 2 * 1.2, 0], v: P3 = [-u[1] * 0.4, u[0] * 0.4, 0]; card('shine', m, u, v, '#1fb4f0', 0.42); }); card('wash', [-2.25, 1.75, -Z + 0.04], [1.35, 0, 0], [0, 0.7, 0], '#27b8f0', 4.5);
  }

  // WEST and EAST: three pictures each in a frame of light, and a cabinet underneath
  const hang = (wallName: string, side: number, papers: Colours[], light: THREE.Material, color: string) => works.filter((w) => w.featured && w.wall === wallName).slice(0, SLOTS).forEach((w, i) => {
    const z = side * GAP * (i - 1), g = hotspot(`work:${w.id}`, side < 0 ? 3 : 1, [side * (X - 0.12), 1.58, z], -side * Math.PI / 2); cover(kit, g, w, { w: 0.8, h: 1.2 }, papers[i]!, dark);
    put(g, (p) => {
      box(p, 0.94, 1.34, 0.05, black, 0, 0, -0.04); tube(p, light, 0.0105, [-0.435, -0.635, 0.002], [0.435, -0.635, 0.002], [0.435, 0.635, 0.002], [-0.435, 0.635, 0.002], [-0.435, -0.635, 0.002]);
      for (const s of [-1, 1]) for (const y of [-0.4, 0.4]) box(p, 0.03, 0.03, 0.02, chrome, s * 0.44, y, -0.006); for (const s of [-1, 1]) box(p, 0.03, 0.02, 0.02, chrome, s * 0.28, 0.638, -0.006);
    });
    card('wash', [side * (X - 0.036), 1.58, z], [0, 0, 0.78], [0, 1.0, 0], color, 4.5); for (const s of [-1, 1]) { card('shine', [side * (X - 0.095), 1.58 + s * 0.66, z], [0, 0, 0.5], [0, 0.1, 0], color, 0.35); card('shine', [side * (X - 0.095), 1.58, z + s * 0.48], [0, 0.7, 0], [0, 0, 0.1], color, 0.35); }
  });
  hang('novels', -1, READ, lilac, '#9a5cff'); hang('games', 1, PLAY, cyan, '#27a8e0');

  // Under the novels, boxes far bigger than what is in them; under the games, cartridges on end with their labels out. A rail keeps both in
  const LONG = 3.3, TALL = 0.72, BAYS = 3, m4 = new THREE.Matrix4(), place = new THREE.Vector3(), size = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), tone = new THREE.Color();
  const rack = (g: THREE.Object3D, wood: THREE.Material, edge: THREE.Material, rows: number, fill: (lay: (x: number, y: number, z: number, w: number, h: number, deep: number, c: string, lean?: number) => void, from: number, to: number, y: number, high: number) => void) => {
    put(g, (p) => {
      box(p, LONG + 0.04, 0.045, 0.47, wood, 0, TALL - 0.005, 0); box(p, LONG + 0.05, 0.03, 0.014, edge, 0, TALL - 0.005, 0.238); box(p, LONG - 0.06, 0.07, 0.38, dark, 0, 0.035, -0.02); box(p, LONG, 0.03, 0.45, wood, 0, 0.085, 0); box(p, LONG, TALL - 0.1, 0.02, plum, 0, TALL / 2, -0.21);
      for (let i = 0; i <= BAYS; i++) { const x = (i / BAYS - 0.5) * (LONG - 0.04); box(p, 0.04, TALL - 0.1, 0.44, wood, x, TALL / 2, 0); box(p, 0.03, TALL - 0.12, 0.012, edge, x, TALL / 2, 0.224); }
      for (let r = 0; r < rows; r++) { const y = 0.1 + r * (TALL - 0.13) / rows; if (r) box(p, LONG - 0.04, 0.024, 0.42, wood, 0, y - 0.012, 0); rod(p, [-LONG / 2 + 0.04, y + 0.055, 0.215], [LONG / 2 - 0.04, y + 0.055, 0.215], 0.0105, brass); }
    });
    const all = new THREE.InstancedMesh(grained(new THREE.BoxGeometry(1, 1, 1), 'y'), stuff('plain', '#ffffff', { roughness: 0.5, worn: 0.5 }), 420); let n = 0; all.receiveShadow = true;
    const lay = (x: number, y: number, z: number, w: number, h: number, deep: number, c: string, lean = 0) => { all.setMatrixAt(n, m4.compose(place.set(x, y, z), q.setFromEuler(e.set(0, 0, lean)), size.set(w, h, deep))); all.setColorAt(n++, tone.set(c)); };
    const step = (TALL - 0.13) / rows; g.updateWorldMatrix(true, false);
    for (let r = 0; r < rows; r++) for (let b = 0; b < BAYS; b++) { const from = (b / BAYS - 0.5) * LONG + 0.05, wide = LONG / BAYS - 0.09, y = 0.1 + r * step, bay = new THREE.Group(); fill(lay, from, from + wide, y, step - 0.03); bay.position.set(from + wide / 2, y + step / 2, 0.0); g.add(bay); inside(bay, wide, step - 0.02, 0.41, 0.8); g.remove(bay); }
    all.count = n; g.add(all);
  };
  /** Where on a spine there is something printed: how far up, how tall, how wide. */
  const SPINES = [[[0.8, 0.12, 0.62], [0.42, 0.34, 0.3], [0.1, 0.035, 1]], [[0.84, 0.32, 1], [0.35, 0.3, 0.28]], [[0.62, 0.5, 0.34], [0.16, 0.1, 0.6]], [[0.94, 0.05, 1], [0.5, 0.42, 0.5], [0.06, 0.05, 1]]] as const;
  const violet = paint('painted', '#5d4699', { under: '#b59468', worn: 0.16, foot: 0.2, relief: 0.5 }), teal = paint('painted', '#2c6f86', { under: '#b59468', worn: 0.16, foot: 0.2, relief: 0.5 }), BOXES = ['#d9c9b0', '#8fb3c4', '#c98a94', '#5d6d8e', '#9aa87a', '#e4dcc8', '#4a3f63', '#b9705c'], CARTS = ['#4a4954', '#5c5a66', '#8f8b88', '#c9c4b4', '#3a3846', '#a9473c', '#3f6f9a'], LABELS = ['#d2503f', '#e0b64a', '#3f8fcf', '#e9e2cf', '#4f9a78', '#d86a96', '#8a5bd0', '#f0933c'];
  rack(hotspot('arcade:novel-case', 3, [-X + 0.28, 0, 0], Math.PI / 2), violet, paint('plain', '#b45fc0'), 1, (lay, from, to, y, high) => {
    const stop = to - (dice() < 0.6 ? 0.3 : 0.06); let x = from;
    for (;;) { const w = 0.055 + dice() * 0.05, h = high * (0.74 + dice() * 0.18), c = one(BOXES), z = (dice() - 0.5) * 0.03, lean = x + w * 2.4 > stop ? 0.06 : 0; if (x + w > stop) break; const mid = x + w / 2 - lean * h / 2; lay(mid + lean * 0.4, y + h / 2, z, w - 0.004, h, 0.34, c, lean); const ink = `#${tone.set(c).multiplyScalar(tone.getHSL({ h: 0, s: 0, l: 0 }).l > 0.45 ? 0.24 : 3.2).getHexString()}`; for (const [t, tall, k] of one(SPINES)) lay(mid + lean * 0.4 - lean * h * (t - 0.5), y + h * t, z + 0.1705, (w - 0.004) * k, h * tall, 0.003, ink, lean); x += w + lean * 0.3; }
    if (to - x > 0.22) for (let i = 0, up = y; i < 4; i++) { const h = 0.055 + dice() * 0.035, w = Math.min(0.26, to - x - 0.03) - dice() * 0.02, c = one(BOXES), at = to - w / 2 - 0.01; lay(at, up + h / 2, (dice() - 0.5) * 0.02, w, h - 0.004, 0.34, c); lay(at - w * 0.1, up + h / 2, 0.172, w * 0.5, h * 0.4, 0.012, '#3b3350'); up += h; }
  });
  rack(hotspot('arcade:game-case', 1, [X - 0.28, 0, 0], -Math.PI / 2), teal, paint('plain', '#3fb4d8'), 2, (lay, from, to, y, high) => {
    const hole = from + 0.2 + dice() * 0.55; for (let x = from; ;) { const w = 0.058 + dice() * 0.006; if (x + w > to) break; if (x > hole && x < hole + 0.075) { x += 0.08; continue; } const h = high * 0.84, c = one(CARTS), z = 0.022 + (dice() < 0.12 ? 0.022 : dice() * 0.008), l = one(LABELS); lay(x + w / 2, y + h / 2, z, w - 0.007, h, 0.3, c); lay(x + w / 2, y + h * 0.58, z + 0.151, w - 0.02, h * 0.58, 0.004, l); lay(x + w / 2, y + h * 0.7, z + 0.153, w - 0.03, h * 0.12, 0.004, l === '#e9e2cf' ? '#3a3846' : '#efe8d4'); lay(x + w / 2, y + h * 0.93, z + 0.15, w - 0.02, 0.008, 0.004, '#1c1924'); x += w; }
  });
  for (const s of [-1, 1]) { under(s * (X - 0.28), 0, 0.5, LONG, 0.85); pool(s * (X - 1.1), 0, 0.85, 1.7, s < 0 ? '#b45cff' : '#2fb4e8', 3.6); }

  // SOUTH: the high scores, the door, and the ladder up to the record shop
  const scores = hotspot('arcade:scores', 2, [2.05, 1.52, Z - 0.05], Math.PI);
  put(scores, (g) => {
    box(g, 0.98, 1.24, 0.06, black, 0, 0, 0); for (const s of [-1, 1]) { box(g, 0.98, 0.034, 0.05, iron, 0, s * 0.602, 0.026); box(g, 0.034, 1.24, 0.05, iron, s * 0.472, 0, 0.026); for (const t of [-1, 1]) { ball(g, 0.012, chrome, s * 0.472, t * 0.602, 0.053); box(g, 0.03, 0.04, 0.03, chrome, s * 0.505, t * 0.4, 0.03); } }
    tube(g, magenta, 0.014, [-0.51, -0.64, 0.035], [0.51, -0.64, 0.035], [0.51, 0.64, 0.035], [-0.51, 0.64, 0.035], [-0.51, -0.64, 0.035]);
  });
  // alpha .5 with NoBlending = "keep this sharp" for the paint filter
  add(scores, new THREE.PlaneGeometry(0.9, 1.16), kit.glint({ transparent: true, opacity: 0.5, blending: THREE.NoBlending, map: texture(400, 516, (g, w, h) => {
    g.fillStyle = '#120f1c'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle'; g.font = '700 36px Consolas, monospace'; g.fillStyle = '#ff7fc4'; g.textAlign = 'center'; g.fillText('HIGH SCORES', w / 2, 40);
    for (let i = 0; i < 10; i++) { g.fillStyle = i ? '#7fe0ea' : '#ffd75e'; const y = 96 + i * 42; g.textAlign = 'right'; g.fillText(String(i + 1), 66, y); g.textAlign = 'left'; g.fillText('AAA', 112, y); g.textAlign = 'right'; g.fillText(String(99900 - i * 4700), 366, y); }
  }) }), 0, 0, 0.035).castShadow = false;
  card('wash', [2.05, 1.52, Z - 0.04], [0.95, 0, 0], [0, 1.1, 0], '#ff4fc0', 6); for (const s of [-1, 1]) { card('shine', [2.05, 1.52 + s * 0.64, Z - 0.1], [0.6, 0, 0], [0, 0.11, 0], '#ff3fb8', 0.4); card('shine', [2.05 + s * 0.51, 1.52, Z - 0.1], [0, 0.75, 0], [0.11, 0, 0], '#ff3fb8', 0.4); } pool(2.05, Z - 0.7, 0.9, 0.7, '#ff4fc0', 4);
  buildDoor(kit, hotspot('arcade:door', 2, [0.55, 0, Z - 0.06], Math.PI), '#a8559e', plum);
  buildLadder(kit, hotspot('arcade:ladder', 2, [-1.2, 0, Z - 0.02], Math.PI), H); pool(-1.2, Z - 0.6, 0.75, 0.75, '#ffb066', 4); card('wash', [-1.2, 1.5, Z - 0.04], [0.75, 0, 0], [0, 1.2, 0], '#ffa860', 2.4); d.doormat(0.55, Z - 0.5, '#5a4d7a');

  {   // the claw machine: enamel on a black foot, glass on three sides, a rail for the claw to run on, and a sign with bulbs round it
    const g = spot(-2.12, 0, Z - 0.02, Math.PI), shell = paint('painted', '#d04a86', { under: '#cbbfc4', worn: 0.4, foot: 0.25, relief: 0.3, roughness: 0.38 }), stripe = paint('painted', '#f2d9a0', { under: '#b8a0a8', worn: 0.4, relief: 0.3, roughness: 0.4 }), lit = kit.glow({ color: '#ffc4e4', emissive: '#ff9fd4', emissiveIntensity: 0.85 }), bulbs = kit.glow({ color: '#ffe2a8', emissive: '#ffcf7a', emissiveIntensity: 1.3 });
    box(g, 0.82, 0.08, 0.66, dark, 0, 0.04, 0.38); box(g, 0.86, 0.72, 0.72, shell, 0, 0.44, 0.38); for (const y of [0.13, 0.72]) box(g, 0.875, 0.028, 0.735, chrome, 0, y, 0.38); box(g, 0.868, 0.07, 0.728, stripe, 0, 0.64, 0.38);
    box(g, 0.36, 0.3, 0.024, chrome, 0.2, 0.36, 0.745); box(g, 0.3, 0.24, 0.02, dark, 0.2, 0.36, 0.752); const flap = box(g, 0.29, 0.2, 0.012, iron, 0.2, 0.365, 0.772); flap.rotation.x = 0.22; box(g, 0.1, 0.02, 0.02, chrome, 0.2, 0.3, 0.8); box(g, 0.2, 0.26, 0.018, iron, -0.23, 0.38, 0.745); box(g, 0.07, 0.1, 0.014, chrome, -0.23, 0.44, 0.758); box(g, 0.012, 0.06, 0.006, dark, -0.23, 0.445, 0.767); box(g, 0.03, 0.03, 0.012, reject, -0.23, 0.35, 0.76).castShadow = false;
    add(g, cut([[0.7, 0.76], [0.9, 0.76], [0.92, 0.79], [0.7, 0.86]], 0.84), iron, 0, 0, 0); rod(g, [-0.2, 0.82, 0.82], [-0.19, 0.95, 0.83], 0.011, chrome); cyl(g, 0.04, 0.045, 0.02, dark, -0.2, 0.83, 0.82, 16); ball(g, 0.04, red, -0.19, 0.97, 0.832); cyl(g, 0.05, 0.054, 0.02, chrome, 0.14, 0.822, 0.82, 20); cyl(g, 0.037, 0.037, 0.026, lit, 0.14, 0.835, 0.82, 20);
    for (const s of [-1, 1]) for (const z of [0.05, 0.71]) rod(g, [s * 0.41, 0.8, z], [s * 0.41, 1.82, z], 0.017, chrome); box(g, 0.8, 1.02, 0.02, paint('painted', '#4a3a86', { under: '#5d4c98', relief: 0.4 }), 0, 1.3, 0.04); for (const [x, y, c] of [[-0.22, 1.55, '#f2c14e'], [0.05, 1.66, '#6fd0e6'], [0.26, 1.42, '#f08fc0'], [-0.05, 1.32, '#f2c14e']] as const) { const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, r = i % 2 ? 0.03 : 0.07; return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r); })); add(g, new THREE.ShapeGeometry(star), paint('plain', c), x, y, 0.052); }
    const roll = own(23), toys = ['#ec8fb0', '#7fc4d6', '#e9c84f', '#9ad07c', '#d9d2ec', '#e8754e']; for (let i = 0; i < 26; i++) {
      const row = i < 15 ? 0 : i < 23 ? 1 : 2, n = [15, 8, 3][row]!, k = i - [0, 15, 23][row]!, r = 0.07 + roll() * 0.018, x = row === 0 ? -0.3 + (k % 5) * 0.15 : -0.24 + (k % 4) * 0.155, z = row === 0 ? 0.2 + Math.floor(k / 5) * 0.19 : 0.28 + Math.floor(k / 4) * 0.2, y = 0.83 + row * 0.115 + roll() * 0.03, m = paint('cloth', toys[(i * 5 + row) % 6]!, { relief: 2 }); if (row === 2 && k === n - 1) continue;
      const toy = new THREE.Group(); toy.position.set(x + (roll() - 0.5) * 0.05, y, z + (roll() - 0.5) * 0.04); toy.rotation.set((roll() - 0.5) * 0.9, (roll() - 0.5) * 1.6, (roll() - 0.5) * 0.9); g.add(toy); add(toy, new THREE.SphereGeometry(r, 13, 9), m, 0, 0, 0).scale.y = 0.92; for (const s of [-1, 1]) { add(toy, new THREE.SphereGeometry(r * 0.36, 8, 6), m, s * r * 0.72, r * 0.76, 0); ball(toy, 0.009, dark, s * r * 0.34, r * 0.2, r * 0.9); } add(toy, new THREE.SphereGeometry(r * 0.34, 8, 6), pale, 0, -r * 0.12, r * 0.86).scale.z = 0.6;
    }
    for (const z of [0.16, 0.6]) rod(g, [-0.4, 1.76, z], [0.4, 1.76, z], 0.012, chrome); box(g, 0.05, 0.03, 0.5, iron, 0.1, 1.75, 0.38); box(g, 0.13, 0.07, 0.13, iron, 0.1, 1.71, 0.4); rod(g, [0.1, 1.7, 0.4], [0.1, 1.46, 0.4], 0.008, dark); lathe(g, [[0, 0], [0.034, 0], [0.05, 0.03], [0.05, 0.06], [0.02, 0.085], [0, 0.085]], chrome, 0.1, 1.38, 0.4, 16); for (let i = 0; i < 3; i++) { const a = i * 2.094 - 0.49, s = Math.sin(a), c = Math.cos(a); add(g, bent([[0.035, 1.42], [0.11, 1.4], [0.145, 1.32], [0.135, 1.24], [0.085, 1.16]].map(([r, y]) => [0.1 + s * r!, y!, 0.4 + c * r!] as P3), 0.014, 14), chrome, 0, 0, 0); }
    box(g, 0.88, 0.05, 0.74, chrome, 0, 1.82, 0.38); const hood = outline([[-0.43, 0], [0.43, 0], [0.43, 0.14], [0.3, 0.2], [-0.3, 0.2], [-0.43, 0.14]]); add(g, new THREE.ExtrudeGeometry(hood, { depth: 0.7, bevelEnabled: false }), shell, 0, 1.845, 0.03); add(g, edging(hood, 0.03, 0.013), paint('plain', '#f2c14e', { roughness: 0.4 }), 0, 1.845, 0.706); box(g, 0.62, 0.1, 0.012, glass((c, w, h) => { c.fillStyle = '#e0408c'; c.fillRect(0, 0, w, h); ['#ffd75e', '#7fe0ea', '#fff0f6'].forEach((k, i) => { c.fillStyle = k; for (let n = 0; n < 3; n++) { const x = w * (0.09 + (i + n * 3) * 0.1025); c.beginPath(); for (let q = 0; q < 10; q++) { const a = q * Math.PI / 5, r = q % 2 ? 0.16 : 0.36; c.lineTo(x + Math.sin(a) * r * h * 0.21, h / 2 - Math.cos(a) * r * h); } c.fill(); } }); }, 0.85), 0, 1.94, 0.744).castShadow = false; box(g, 0.76, 0.012, 0.04, lit, 0, 1.795, 0.68).castShadow = false; for (let i = 0; i < 9; i++) ball(g, 0.0195, bulbs, -0.32 + i * 0.08, 1.872, 0.75).castShadow = false; for (const s of [-1, 1]) ball(g, 0.0195, bulbs, s * 0.36, 1.945, 0.75).castShadow = false;
    const pane = stuff('plain', '#cfe0ff', { transparent: true, opacity: 0.1, roughness: 0.15, side: THREE.DoubleSide }); for (const [w, x, z, ry] of [[0.8, 0, 0.71, 0], [0.64, -0.41, 0.38, Math.PI / 2], [0.64, 0.41, 0.38, Math.PI / 2]] as const) add(g, new THREE.PlaneGeometry(w, 1.0), pane, x, 1.31, z, ry).castShadow = false;
    under(-2.12, Z - 0.4, 0.86, 0.74, 0.85); pool(-2.12, Z - 1.25, 0.85, 0.65, '#ff8fd0', 4);
  }

  /** A round seat on a steel post: padded, piped, and shiny where people have climbed on by the ring. */
  const stool = (x: number, z: number, color: string) => {
    const g = spot(x, 0, z), hide = paint('leather', color, { worn: 0.08, under: '#d8c3a8', scale: 2, relief: 0.4, roughness: 0.42 }), H0 = 0.6;
    lathe(g, [[0, 0], [0.19, 0], [0.195, 0.012], [0.17, 0.03], [0.05, 0.05], [0.03, 0.09], [0, 0.09]], chrome, 0, 0, 0, 28); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.6; cyl(g, 0.014, 0.014, 0.012, iron, Math.sin(a) * 0.15, 0.036, Math.cos(a) * 0.15, 6); } rod(g, [0, 0.05, 0], [0, H0 - 0.03, 0], 0.024, chrome); cyl(g, 0.034, 0.034, 0.1, iron, 0, 0.34, 0, 16);
    add(g, new THREE.TorusGeometry(0.135, 0.012, 7, 28), chrome, 0, 0.22, 0).rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) { const a = i * 2.094; rod(g, [0, 0.22, 0], [Math.sin(a) * 0.135, 0.22, Math.cos(a) * 0.135], 0.009, chrome); }
    cyl(g, 0.172, 0.165, 0.035, chrome, 0, H0 - 0.012, 0, 32); lathe(g, [[0, 0], [0.165, 0], [0.182, 0.018], [0.18, 0.04], [0.15, 0.062], [0.08, 0.066], [0, 0.058]], hide, 0, H0, 0, 32); add(g, new THREE.TorusGeometry(0.178, 0.007, 6, 32), dark, 0, H0 + 0.012, 0).rotation.x = Math.PI / 2; ball(g, 0.017, chrome, 0, H0 + 0.06, 0); under(x, z, 0.36, 0.36, 0.7);
  };
  stool(3.0, -0.6, '#d2503f'); stool(-3.0, -1.1, '#3f7fb5');
  d.done();
  halos.forEach(({ m, at, up, uv, tone: c, faces }, i) => { const g = new THREE.BufferGeometry(); for (const [name, n, a] of [['position', 3, at], ['normal', 3, up], ['uv', 2, uv], ['color', 4, c]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n)); g.setIndex(faces); const o = new THREE.Mesh(g, m); o.userData.part = 'halo'; o.raycast = () => {}; o.renderOrder = 2 - i; scene.add(o); });

  // Light
  scene.add(new THREE.HemisphereLight('#8f86e6', '#5a3a78', 0.8));
  const swing = pendant([-0.3, H, -0.7], '#a03a7a', 3, 0.12);
  scene.traverse((o) => { if (o instanceof THREE.PointLight && o.userData.part === 'moving') o.parent!.traverse((m) => { if (!(m instanceof THREE.Mesh)) return; if (m.material.userData.kind === 'glint') m.material.color.set('#8f5a52'); if (m.material.userData.kind === 'glow') m.material.emissiveIntensity = 1.5; }); });      // turned down, so that it is the neon one looks at
  sideLamp('west', hotspot('arcade:redlamp', 3, [-X + 0.05, 2.42, 0], Math.PI / 2), 1.3);
  sideLamp('east', hotspot('arcade:greenlamp', 1, [X - 0.05, 2.42, 0], -Math.PI / 2), 1.5, { glass: 'clean' });
  const main = new THREE.SpotLight('#c9b4ff', 36, 9, 0.84, 1, 1.2); main.position.set(2.7, 2.45, 0.7); main.target.position.set(-0.3, 0.2, -2.2); scene.add(main, main.target); kit.still(main);
  for (const s of [-1, 1]) { const wash = new THREE.SpotLight('#ffe9d8', 9, 6, 0.72, 0.9, 1.2); wash.position.set(s * 1.0, 2.55, 0); wash.target.position.set(s * X, 1.45, 0); scene.add(wash, wash.target); }
  for (const [color, power, x, y, z] of [['#58c8f0', 3.2, 1.7, 1.2, -1.6], ['#f050c8', 3.4, -2.4, 1.5, -2.2], ['#ffa890', 3.6, -0.5, 1.35, 1.8]] as const) { const l = new THREE.PointLight(color, power, 5, 1.5); l.position.set(x, y, z); scene.add(l); }
  kit.dropSmallShadows();
  // What lies flat on a wall, on the floor or on a bigger thing of its own has no shadow worth drawing
  const flat = (o: THREE.Object3D) => o.traverse((m) => { if (m instanceof THREE.Mesh) m.castShadow = false; }); for (const h of kit.hotspots) if (/^work:|:cables$|:scores$/.test(h.userData.talk)) flat(h);
  scene.traverse((o) => { if (o instanceof THREE.Mesh && o.userData.part === 'dressing' && ['brass', 'plain', 'glow'].includes(o.material.userData.kind)) o.castShadow = false; });

  kit.fill('indoors');
  return {
    scene, views, hotspots: kit.hotspots,
    update(t, mood) {
      const k = mood.calm ? 0 : 1, s = t * k;
      falling.position.set(-0.06 + (Math.floor(s / 4.5) % 3) * CELL * 2, 0.17 - Math.floor((s * 2) % 9) * CELL * 0.75, 0.026);
      rings.forEach((r, i) => r.scale.setScalar(0.1 + ((s * 0.22 + i / 4) % 1) * 1.02));
      heart.scale.setScalar(1 + Math.max(0, Math.sin(s * 5.2)) * 0.05 * k);
      swing(t, mood.calm); coin.update(t, mood);
    },
    where: 'indoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
