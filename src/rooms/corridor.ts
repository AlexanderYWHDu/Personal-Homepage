// The corridor under the island: iron grey, no windows, four rooms along the sides and at each end a door that takes some opening.
import * as THREE from 'three';
import { dressing, mergeInto } from './dressing.ts';
import { makeKit, type Draw, type P3 } from './kit.ts';
import { cut, own } from './shapes.ts';
import { buildClock, buildDoor } from './shell.ts';
import { buildStairs, RISE } from './stairs.ts';
import { grained } from './surface.ts';
import type { Outside, Room, View } from './types.ts';

const X = 1.5, Z = 4.2, H = 2.6, DOOR = 1;
/** Where the frames of the walls and the beams between them are, how high the darker paint goes, and how high the lamps hang. */
const RIBS = [-3.4, -2.05, 2.05, 3.4], DADO = 1.03, LAMP = H - 0.45;
const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 1.6] },
  { name: 'east', yaw: -Math.PI / 2, eye: [-1.4, 1.6, 0] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.6] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [1.4, 1.6, 0] },
];

/** What is painted on the plate over each door. The canvas is 128 square. */
const signs: Record<string, Draw> = {
  arcade: (g) => { g.fillRect(50, 22, 28, 84); g.fillRect(22, 50, 84, 28); },
  contemplation: (g) => { g.beginPath(); g.arc(64, 64, 36, 0.5, 5.9); g.stroke(); },
  'anime-room': (g) => { g.strokeRect(24, 46, 80, 58); g.beginPath(); g.moveTo(44, 18); g.lineTo(64, 46); g.lineTo(84, 18); g.stroke(); },
  'composition-room': (g) => { g.beginPath(); g.moveTo(50, 20); g.lineTo(76, 50); g.lineTo(54, 70); g.lineTo(80, 96); g.quadraticCurveTo(46, 84, 66, 112); g.stroke(); },
};
/** Each room's own colour, on its door. */
const ROOMS = [
  { id: 'arcade', side: -1, z: -DOOR, leaf: '#4c3a78', glow: '#a273ff' },
  { id: 'anime-room', side: -1, z: DOOR, leaf: '#b0623a', glow: '#ffa95e' },
  { id: 'contemplation', side: 1, z: -DOOR, leaf: '#234038', glow: '#8fd0a8' },
  { id: 'composition-room', side: 1, z: DOOR, leaf: '#6b6078', glow: '#cbb4ea' },
];

/** Canvas wound round a pipe that goes through these points, each turn lying over the edge of the last. */
function wound(points: readonly P3[], r: number, pitch = 0.105, lap = 0.011): THREE.BufferGeometry {
  const line = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), long = line.getLength(), FINE = 160, SEG = 12, { normals, binormals } = line.computeFrenetFrames(FINE), at: number[] = [], grain: number[] = [], faces: number[] = [];
  const turns = Math.ceil(long / pitch) + 1, rows = Array.from({ length: turns * 2 }, (_, i) => [(Math.floor(i / 2) - 1 + (i % 2) * 0.88) * pitch, i % 2 ? r : r + lap] as const), p = new THREE.Vector3();
  for (const [s, out] of rows) for (let k = 0; k <= SEG; k++) {
    const a = k / SEG * Math.PI * 2, t = Math.min(long, Math.max(0, s + k / SEG * pitch)), f = Math.round(t / long * FINE); line.getPointAt(t / long, p); p.addScaledVector(normals[f]!, Math.cos(a) * out).addScaledVector(binormals[f]!, Math.sin(a) * out);
    at.push(p.x, p.y, p.z); grain.push(a * r, t, 0, 0);
  }
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < SEG; k++) { const a = i * (SEG + 1) + k, b = a + SEG + 1; faces.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(at.flatMap((_, i) => i % 3 ? [] : [0, 0]), 2)); g.setAttribute('grain', new THREE.Float32BufferAttribute(grain, 4)); g.setIndex(faces); g.computeVertexNormals(); return g;
}
/** A quarter turn between two straight runs, as points. */
const elbow = (from: P3, corner: P3, to: P3): P3[] => Array.from({ length: 7 }, (_, i) => { const k = i / 6, a = 1 - Math.sin(k * Math.PI / 2), b = 1 - Math.cos(k * Math.PI / 2); return corner.map((c, j) => c + (from[j]! - c) * a + (to[j]! - c) * b) as P3; });

export function buildCorridor(now: Outside): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#101416');
  const kit = makeKit(scene, 53), d = dressing(kit), { paint } = d, dice = own(61);
  const { mat, add, box, cyl, ball, rod, hotspot, texture, sideLamp, under } = kit;
  /** Parts of one thing that never move: built apart, then put in as a handful of pieces. */
  const put = (into: THREE.Object3D, build: (g: THREE.Group) => void) => { const g = new THREE.Group(); build(g); mergeInto(into, g); };
  /** The same for what somebody else has built already. */
  const fold = (o: THREE.Object3D) => { const loose = new THREE.Group(); loose.add(...o.children.filter((c) => c instanceof THREE.Mesh && !c.userData.part)); mergeInto(o, loose); };

  const room = [X, Z, H] as const, coat = { under: '#6b4f45', stain: '#57504c', worn: 0.2, metalness: 0.12, relief: 0.7, room };
  const plates = ['#6f8a9a', '#627c8c', '#7a919d'].map((c) => paint('iron', c, { ...coat, roughness: 0.55, worn: 0.14 })), lower = ['#3b5668', '#344d5e', '#445b69'].map((c) => paint('iron', c, { ...coat, roughness: 0.5, foot: 0.3 })), overhead = ['#5d7686', '#526a79'].map((c) => paint('iron', c, { ...coat, roughness: 0.62, worn: 0.25 })), deck = ['#465764', '#3d4e5a', '#4e5e68'].map((c) => paint('iron', c, { ...coat, under: '#66757e', worn: 0.35 }));
  const strap = paint('iron', '#7f98a6', { ...coat, worn: 0.3 }), low = paint('iron', '#3b5261', { ...coat, worn: 0.3, foot: 0.3 }), frame = paint('iron', '#465d6b', { worn: 0.4, under: '#7d6558', metalness: 0.2, foot: 0.3 }), deep = paint('iron', '#2f3e48', { worn: 0.35, under: '#5d4a42', metalness: 0.15 }), dark = paint('plain', '#1b2125'), steel = paint('iron', '#9aa6a9', { under: '#d2d6d2', worn: 0.7, metalness: 0.45, roughness: 0.38 });
  const brass = paint('brass', '#b58a45'), bright = paint('brass', '#cfa455', { worn: 0.95, roughness: 0.3 }), copper = paint('brass', '#a4613d', { under: '#5f7f6c', worn: 0.4 }), canvas = paint('cloth', '#bdb6a4', { worn: 0.25, under: '#a39a80', relief: 0.8, scale: 1.7 }), rust = paint('iron', '#573a2e', { worn: 0.5, metalness: 0.05 }), primer = paint('plain', '#66757c'), quiet = paint('iron', '#465d6a', { under: '#7d6558', metalness: 0.2 }), gutter = paint('iron', '#27343d', { worn: 0.1, metalness: 0.05 });
  const varnish = paint('wood', '#533a28', { worn: 0.15, roughness: 0.34 }), rubbed = paint('wood', '#94765a', { worn: 0.5, under: '#b99c7a', scale: 0.7, stain: '#806045' }), bare = paint('wood', '#cbb08a', { worn: 0.6, under: '#dccbb0', roughness: 0.6, scale: 0.6, stain: '#b3946c' });

  /** Rivets, all of them at once. */
  const heads: { at: THREE.Vector3; up: THREE.Vector3; r: number; c: string }[] = [];
  const rivet = (g: THREE.Object3D, x: number, y: number, z: number, c = '#8d9ca2', r = 0.0145) => { g.updateWorldMatrix(true, false); heads.push({ at: new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld), up: new THREE.Vector3(0, 0, 1).transformDirection(g.matrixWorld), r, c }); };
  const dome = () => { const g = new THREE.SphereGeometry(1, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.46, 1); return g; };
  const row = (g: THREE.Object3D, [x0, y0]: readonly [number, number], [x1, y1]: readonly [number, number], z: number, step: number, c?: string, r?: number) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step)); for (let i = 0; i <= n; i++) rivet(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, z, c, r); };

  /** What has settled, run down or been rubbed: it only darkens, tints or brightens what is behind it, so it is never brighter than the lamp makes it. `to` says where on the thing each point is. */
  const film = (into: THREE.Object3D) => {
    const at: number[] = [], tone: number[] = [], faces: number[] = [];
    const lay = (to: (u: number, v: number) => P3, tint: P3, much: (u: number, v: number) => number, nu = 6, nv = 8) => { const i = at.length / 3; for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) { const u = a / nu * 2 - 1, v = b / nv, k = Math.max(0, much(u, v)); at.push(...to(u, v)); tone.push(...tint.map((t) => 1 + (t - 1) * k), 1); } for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) { const j = i + b * (nu + 1) + a; faces.push(j, j + 1, j + nu + 2, j, j + nu + 2, j + nu + 1); } };
    /** A round patch in the plane of `x` and `y`. */
    const patch = (o: P3, x: P3, y: P3, tint: P3, k: number) => lay((u, v) => { const a = u * Math.PI, c = Math.cos(a) * v, s = Math.sin(a) * v; return o.map((p, i) => p + x[i]! * c + y[i]! * s) as P3; }, tint, (_, v) => k * (1 - v * v) ** 1.4, 20, 5);
    const done = () => {
      const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true; const g = new THREE.BufferGeometry(), n = at.length / 3;
      for (const [name, size, a] of [['position', 3, at], ['normal', 3, Array.from({ length: n * 3 }, (_, i) => +(i % 3 === 2))], ['uv', 2, new Array<number>(n * 2).fill(0.5)], ['color', 4, tone]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(a, size)); g.setIndex(faces);
      const o = new THREE.Mesh(g, kit.glint({ map: white, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); o.userData.part = 'stain'; o.raycast = () => {}; into.add(o); return o;
    };
    return { lay, patch, done };
  };
  /** A room's own colour is old paint on old paint here: what shows where it has gone is a paler coat, not bare wood, and it goes at the edges first. */
  const settle = (o: THREE.Object3D, c: string) => o.traverse((m) => { if (m instanceof THREE.Mesh && m.material.userData.kind === 'painted') { const k = new THREE.Color(c).lerp(new THREE.Color('#8f9a98'), 0.24), { uUnder, uWorn } = m.material.userData.uniforms as Record<string, THREE.IUniform>; uUnder!.value.set(k.r, k.g, k.b, 1); uWorn!.value.set(0.62, 0.22, 0.4); } });
  /** A lamp's light on the wall behind it. It is not the thing itself: outside the hotspot, so it cannot be clicked. */
  const halo = (g: THREE.Object3D, glow: string) => { const behind = new THREE.Group(), c = new THREE.Color(glow); behind.position.copy(g.position); behind.rotation.copy(g.rotation); scene.add(behind); return [film(behind), (k: number): P3 => [1 + c.r * k, 1 + c.g * k, 1 + c.b * k]] as const; };
  const RUST: P3 = [0.62, 0.36, 0.22], SOOT: P3 = [0.13, 0.11, 0.1], WET: P3 = [0.5, 0.55, 0.56], stains = film(scene);
  /** Down a wall from something that rusts; `g` is where, and faces out of the wall. */
  const run = (g: THREE.Object3D, x: number, y: number, long: number, wide: number, k = 0.85, tint = RUST, z = 0.012) => { const bend = (dice() - 0.5) * 0.03, sharp = 0.5 + dice() * 0.5; g.updateWorldMatrix(true, false); const p = new THREE.Vector3(); stains.lay((u, v) => p.set(x + u * wide * (1 - v * 0.45) + bend * v, y - v * long, z).applyMatrix4(g.matrixWorld).toArray() as P3, tint, (u, v) => k * (1 - u * u) * Math.min(1, v * 12) * (1 - v) ** sharp, 4, 7); };
  /** Where the paint has come off: what was put on first, and rust in the middle of it. */
  const chip = (g: THREE.Object3D, x: number, y: number, r: number, z = 0.004, tall = 1) => { const edge = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283, k = r * (0.4 + dice() * 0.85); return [Math.cos(a) * k, Math.sin(a) * k * tall] as const; }); for (const [k, m, up] of [[1, primer, 0], [0.8, rust, 0.0015]] as const) { const s = new THREE.Shape(edge.map(([a, b]) => new THREE.Vector2(a * k, b * k))); add(g, new THREE.ShapeGeometry(s), m, x, y, z + up).castShadow = false; } };
  /** A plate that is part of a wall, the floor or the ceiling, with its own bit of the pattern. */
  const sheet = (g: THREE.Object3D, x0: number, x1: number, y0: number, y1: number, m: THREE.Material, z = 0) => { const geo = grained(new THREE.PlaneGeometry(x1 - x0, y1 - y0)), at = geo.attributes.grain!, u = dice() * 9, v = dice() * 9; for (let i = 0; i < at.count; i++) at.setXY(i, at.getX(i) + u, at.getY(i) + v); add(g, geo, m, (x0 + x1) / 2, (y0 + y1) / 2, z).castShadow = false; };

  // The walls: iron plates, each lapped over the next under a strap with two rows of rivets, painted twice
  const flat = (o: THREE.Object3D) => { o.castShadow = false; return o; }, holed = [[-0.56, 0.56, RISE * 2, 2.32]] as const;
  const wall = (g: THREE.Group, long: number, seams: readonly number[], holes: readonly (readonly [number, number, number, number])[] = []) => {
    const cuts = [-long / 2, ...seams, long / 2];
    for (let i = 0; i < cuts.length - 1; i++) {
      const [a, b] = [cuts[i]!, cuts[i + 1]!], hole = holes.find(([x0, x1]) => x0 < b && x1 > a), top = plates[Math.floor(dice() * 3)]!, foot = lower[Math.floor(dice() * 3)]!;
      if (hole) { const [x0, x1, y0, y1] = hole; for (const [p, q] of [[a, x0], [x1, b]] as const) if (q > p) { sheet(g, p, q, 0, DADO, foot); sheet(g, p, q, DADO, H, top); } sheet(g, x0, x1, 0, y0, foot); sheet(g, x0, x1, y1, H, top); }
      else { sheet(g, a, b, 0, DADO, foot); sheet(g, a, b, DADO, H, top); }
    }
    for (const x of seams) {
      box(g, 0.12, H - DADO, 0.014, strap, x, (H + DADO) / 2, 0.006); box(g, 0.12, DADO, 0.014, low, x, DADO / 2, 0.006); flat(box(g, 0.016, H, 0.004, dark, x + 0.066, H / 2, 0.002));
      for (const s of [-1, 1]) { row(g, [x + s * 0.036, DADO + 0.07], [x + s * 0.036, H - 0.1], 0.013, 0.105); row(g, [x + s * 0.036, 0.24], [x + s * 0.036, DADO - 0.04], 0.013, 0.105, '#50616a'); }
      for (let i = 0; i < 3; i++) chip(g, x + (dice() < 0.5 ? -0.09 : 0.11), 0.25 + dice() * 1.9, 0.014 + dice() * 0.018, 0.005, 1.6);
      for (let i = 0; i < 3; i++) run(g, x + (dice() - 0.5) * 0.1, H - 0.2 - i * 0.42 - dice() * 0.2, 0.3 + dice() * 0.35, 0.02 + dice() * 0.02, 0.9, RUST, 0.0165);                                                // from the rivets
    }
  };
  const west = d.spot(-X, 0, 0, Math.PI / 2), east = d.spot(X, 0, 0, -Math.PI / 2), north = d.spot(0, 0, -Z), south = d.spot(0, 0, Z, Math.PI);
  wall(west, Z * 2, [-2.72, -0.27, 2.72]); wall(east, Z * 2, [-2.72, 0.27, 2.72]); wall(north, X * 2, [-0.98, 0.72], holed); wall(south, X * 2, [-0.8, 0.8]);
  for (const g of [west, east]) {
    /** Between one door and the next. */
    const open = [[-Z, -DOOR - 0.6], [-DOOR + 0.6, DOOR - 0.6], [DOOR + 0.6, Z]] as const;
    for (const [a, b] of open) { flat(box(g, b - a, 0.022, 0.003, paint('painted', '#a9b0a6', { worn: 0.7, under: '#5a6568' }), (a + b) / 2, DADO, 0.002)); box(g, b - a, 0.15, 0.022, low, (a + b) / 2, 0.075, 0.01); const cove = box(g, b - a, 0.07, 0.018, gutter, (a + b) / 2, 0.028, 0.034); cove.rotation.x = -0.6; row(g, [a + 0.08, 0.12], [b - 0.08, 0.12], 0.021, 0.19, '#4a5a62'); for (let i = 0; i < (b - a) * 2.4; i++) chip(g, a + 0.05 + dice() * (b - a - 0.1), dice() < 0.45 ? DADO + (dice() - 0.5) * 0.05 : 0.17 + dice() * 0.12, 0.014 + dice() * 0.024, 0.0035); }
    for (const x of RIBS) {                                                                     // a T of iron up the wall, with a corner plate into the beam
      box(g, 0.026, H, 0.07, frame, x, H / 2, 0.035); box(g, 0.13, H, 0.018, frame, x, H / 2, 0.078); for (const s of [-1, 1]) row(g, [x + s * 0.044, 0.3], [x + s * 0.044, H - 0.4], 0.087, 0.21, '#61727b'); add(g, cut([[0.03, 0], [0.34, 0], [0.34, -0.035], [0.09, -0.3], [0.03, -0.3]], 0.022), frame, x, H - 0.13, 0.05); run(g, x + 0.02, 0.92, 0.6, 0.03, 0.6, RUST, 0.089);
    }
    // Something to hold on to wherever there is no door: varnished, and rubbed bare beside each door
    for (const [a, b] of [[-Z + 0.1, -DOOR - 0.72], [-DOOR + 0.72, DOOR - 0.72], [DOOR + 0.72, Z - 0.1]] as const) {
      const y = 0.98, z = 0.12, r = 0.029, short = b - a < 1, along = (x0: number, x1: number, m: THREE.Material) => rod(g, [x0, y, z], [x1, y, z], r, m), left = [a, b];
      for (const [end, s] of [...(a > -Z + 0.2 ? [[a, 1]] as const : []), ...(b < Z - 0.2 ? [[b, -1]] as const : [])]) { const long = short ? 0.17 : 0.34, on = end + s * (long + (short ? 0.05 : 0.13)); along(end + s * long, on, rubbed); left[s > 0 ? 0 : 1] = on; g.updateWorldMatrix(true, false); const at = (x: number) => new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld).toArray() as P3; rod(scene, at(end), at(end + s * long), r, bare).userData.part = 'bare'; }
      along(left[0]!, left[1]!, varnish);
      for (const [x, s] of [[a, -1], [b, 1]] as const) { const cap = cyl(g, 0.036, 0.036, 0.03, brass, x + s * 0.012, y, z, 16); cap.rotation.z = Math.PI / 2; ball(g, 0.026, brass, x + s * 0.03, y, z); }
      for (const x of short ? [0] : [a + 0.3, (a + b) / 2, b - 0.45]) { const foot = cyl(g, 0.048, 0.052, 0.014, deep, x, y - 0.045, 0.008, 18); foot.rotation.x = Math.PI / 2; rod(g, [x, y - 0.045, 0.01], [x, y - 0.045, z - 0.02], 0.014, deep); rod(g, [x, y - 0.045, z - 0.02], [x, y - 0.02, z], 0.016, deep); box(g, 0.06, 0.012, 0.05, deep, x, y - 0.03, z); for (const t of [-1, 1]) rivet(g, x + t * 0.032, y - 0.045, 0.016, '#7b8a90', 0.009); run(g, x, y - 0.08, 0.42 + dice() * 0.25, 0.035); }
    }
  }
  for (const [g, s] of [[north, 1], [south, -1]] as const) for (const t of [-1, 1]) { const a = t * (s > 0 ? 0.74 : 0.78), b = t * X; box(g, Math.abs(b - a), 0.15, 0.022, low, (a + b) / 2, 0.075, 0.01); flat(box(g, Math.abs(b - a), 0.022, 0.003, paint('painted', '#a9b0a6', { worn: 0.7, under: '#5a6568' }), (a + b) / 2, DADO, 0.002)); for (let i = 0; i < 3; i++) chip(g, Math.min(a, b) + 0.05 + dice() * 0.6, i ? DADO + (dice() - 0.5) * 0.05 : 0.2 + dice() * 0.1, 0.02 + dice() * 0.025, 0.0035); }

  // Overhead: plates again, and a beam wherever the walls have a frame
  {
    const g = d.spot(0, H, 0), lines = [-Z, ...RIBS.slice(0, 2), 0, ...RIBS.slice(2), Z]; g.rotation.x = Math.PI / 2;
    for (let i = 0; i < lines.length - 1; i++) for (const [a, b] of [[-X, -0.34], [-0.34, 0.34], [0.34, X]] as const) sheet(g, a, b, lines[i]!, lines[i + 1]!, overhead[(i + (a > 0 ? 1 : 0)) % 2]!);
    for (const x of [-0.34, 0.34]) { box(g, 0.1, Z * 2, 0.012, strap, x, 0, 0.005); for (const s of [-1, 1]) row(g, [x + s * 0.03, -Z + 0.1], [x + s * 0.03, Z - 0.1], 0.011, 0.2, '#b9c8cf', 0.018); }
    for (const z of [...RIBS, 0]) { box(g, X * 2, 0.034, 0.12, frame, 0, z, 0.06); box(g, X * 2, 0.15, 0.022, frame, 0, z, 0.128); for (const s of [-1, 1]) { row(g, [-X + 0.12, z + s * 0.05], [X - 0.12, z + s * 0.05], 0.139, 0.17, '#8ba0ab'); } }
  }

  // Underfoot: chequered plates bolted down on either side of the runner, trodden smooth where people turn in at the doors
  const tread: [number, number, number, number][] = [];
  {
    const g = d.spot(0, 0, 0), step = 1.19, base = d.spot(0, 0, 0); base.rotation.x = g.rotation.x = -Math.PI / 2; flat(add(base, new THREE.PlaneGeometry(X * 2, Z * 2), dark, 0, 0, 0));
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
      const z0 = -Z + 0.03 + i * step + (s > 0 ? 0 : -0.42), a = Math.max(-Z, z0), b = Math.min(Z, z0 + step - 0.024), x0 = s > 0 ? 0.5 : -1.47, x1 = s > 0 ? 1.47 : -0.5; if (b - a < 0.1) continue;
      sheet(g, x0, x1, a, b, deck[Math.floor(dice() * 3)]!, 0.006); for (const x of [x0 + 0.13 * (s > 0 ? 1 : 0.4), x1 - 0.13 * (s > 0 ? 0.4 : 1)]) for (const y of [a + 0.05, b - 0.05]) rivet(g, x, y, 0.006, '#7c878b', 0.017);
    }
    sheet(g, -1.47, 1.47, Z - 0.42 + 0.04, Z, deck[0]!, 0.005);
    for (const s of [-1, 1]) for (let i = 0; i < 82; i++) for (let k = 0; k < 9; k++) { const x = s * (0.6 + k * 0.1), z = -Z + 0.1 + i * 0.1, near = Math.min(...[-DOOR, DOOR].map((c) => Math.hypot((x - s * 1.3) * 0.75, z - c))), flatness = Math.min(1, Math.max(0, (near - 0.3) / 0.32)); if (flatness > 0.12 && !(z < -3.5 && Math.abs(x) < 0.76)) tread.push([x, z, (i + k) % 2 ? 0.72 : -0.72, flatness]); }
    for (const s of [-1, 1]) for (const c of [-DOOR, DOOR]) { stains.patch([s * 1.05, 0.0085, c], [0.62, 0, 0], [0, 0, 0.55], [1.4, 1.44, 1.48], 0.8); for (let i = 0; i < 5; i++) { const x = s * (0.75 + dice() * 0.6), z = c + (dice() - 0.5) * 0.8; stains.lay((u, v) => [x + (v - 0.5) * 0.3, 0.0088, z + u * 0.008 + v * 0.05], [1.7, 1.7, 1.65], (u, v) => (1 - Math.abs(u)) * Math.sin(v * Math.PI), 2, 4); } }
  }
  const many = (geo: THREE.BufferGeometry, m: THREE.Material, n: number, set: (i: number, o: THREE.Object3D) => string) => { const o = new THREE.InstancedMesh(grained(geo), m, n), one = new THREE.Object3D(), tint = new THREE.Color(); for (let i = 0; i < n; i++) { one.rotation.set(0, 0, 0); tint.set(set(i, one)); one.updateMatrix(); o.setMatrixAt(i, one.matrix); o.setColorAt(i, tint); } o.receiveShadow = true; o.raycast = () => {}; return o; };
  scene.add(many(new THREE.OctahedronGeometry(1), mat('#ffffff', { roughness: 0.5, metalness: 0.2 }), tread.length, (i, o) => { const [x, z, turn, k] = tread[i]!; o.position.set(x, 0.004, z); o.rotation.set(0, turn, 0); o.scale.set(0.036, 0.004 + 0.008 * k, 0.0125); return k < 0.9 ? '#8b9799' : '#66747b'; }));

  // The runner: green wool worn down to the backing along the middle, and out to the sides where there are doors
  const runner = texture(512, 2048, (g, w, h) => {
    const roll = own(83), at = (z: number) => (z + Z - 0.25) / (Z * 2 - 0.5) * h; g.fillStyle = '#264034'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 14) { g.fillStyle = ['#21382e', '#2f4a3b', '#294236'][Math.floor(roll() * 3)]!; g.fillRect(0, y, w, 9); }
    for (const x of [22, w - 40]) { g.fillStyle = '#9c8750'; g.fillRect(x, 0, 18, h); } for (const x of [54, w - 62]) { g.fillStyle = '#7f7343'; g.fillRect(x, 0, 6, h); }
    const wear = (x: number, y: number) => { const door = Math.max(...[-DOOR, DOOR].map((c) => Math.exp(-(((y - at(c)) / 95) ** 2)))), wide = 62 + 26 * Math.sin(y / 170) + 200 * door; return Math.exp(-(((x - w / 2) / wide) ** 2)) * (0.78 + 0.22 * Math.sin(y / 260 + 1)); };
    for (let i = 0; i < 26000; i++) { const x = roll() * w, y = Math.floor(roll() * h / 7) * 7, k = wear(x, y); if (roll() > k * 1.15) continue; g.globalAlpha = 0.12 + k * 0.22; g.fillStyle = ['#74796f', '#8b8a7e', '#667067', '#98978c'][Math.floor(roll() * 4)]!; g.fillRect(x - 20, y, 20 + roll() * 34, 6); }
    for (let i = 0; i < 1500; i++) { const y = roll() * h, x = w / 2 + (roll() - 0.5) * 150; if (wear(x, y) < 0.62) continue; g.globalAlpha = 0.3; g.fillStyle = '#6a5a41'; g.fillRect(x, y, 3 + roll() * 3, 16 + roll() * 36); }
    g.globalAlpha = 1;
  });
  {
    const g = d.spot(0, 0, 0), long = Z * 2 - 0.5, wool = paint('cloth', '#233a2a'), cloth = new THREE.PlaneGeometry(1.1, long, 8, 72), at = cloth.attributes.position!; box(g, 1.115, 0.008, long, wool, 0, 0.006, 0);
    for (let i = 0; i < at.count; i++) { const x = at.getX(i), z = -at.getY(i), curl = Math.max(0, 1 - Math.hypot(x + 0.55, z - long / 2) / 0.2) ** 1.6; at.setXYZ(i, x + curl * 0.05, at.getY(i) + curl * 0.06, 0.0025 * Math.sin(z * 9 + x * 2) + curl * 0.055); } cloth.computeVertexNormals();
    const top = add(scene, cloth, mat('#ffffff', { map: runner, roughness: 1, relief: 0.6 }), 0, 0.0135, 0); top.rotation.x = -Math.PI / 2; top.castShadow = false;
    for (let i = 0; i < 40; i++) { const x = (i / 39 - 0.5) * 1.06; if (x > -0.4) flat(box(g, 0.009, 0.004, 0.05 + dice() * 0.05, i % 6 ? paint('cloth', '#7f7343') : wool, x, 0.008, long / 2 + 0.03, (dice() - 0.5) * 0.7)); }
  }
  for (const s of [-1, 1]) under(s * (X - 0.02), 0, 0.12, Z * 2, 0.85);

  // Pipes that come in by the north wall, hung under the beams in straps
  const TOP = H - 0.14;
  for (const [x, r, m] of [[-0.8, 0.05, copper], [-0.62, 0.035, deep], [0.8, 0.06, paint('iron', '#7d8b91', { worn: 0.45 })]] as const) {
    const g = d.spot(x, H - 0.2, 0), ring = (z: number, w: number, long: number, k: THREE.Material) => { const o = cyl(g, w, w, long, k, 0, 0, z, 20); o.rotation.x = Math.PI / 2; };
    rod(g, [0, 0, -Z], [0, 0, 0.62], r, m); if (m === deep) { add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(elbow([0, 0, 0.61], [0, 0, 0.78], [-0.12, 0, 0.78]).map((a) => new THREE.Vector3(...a))), 7, r, 9), m, 0, 0, 0); const collar = cyl(g, r + 0.022, r + 0.022, 0.05, brass, -0.075, 0, 0.78, 14); collar.rotation.z = Math.PI / 2; }      // into the lagging of the thick one
    ring(-Z + 0.012, r + 0.045, 0.024, deep); run(north, x, H - 0.25 - r, 0.55 + r * 4, r + 0.02, 0.85, m === copper ? [0.5, 0.74, 0.62] : RUST, 0.018);
    for (const z of [-2.86, -0.62]) { for (const s of [-1, 1]) ring(z + s * 0.014, r + 0.03, 0.022, m === deep ? frame : m); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; rod(g, [Math.cos(a) * (r + 0.017), Math.sin(a) * (r + 0.017), z - 0.038], [Math.cos(a) * (r + 0.017), Math.sin(a) * (r + 0.017), z + 0.038], 0.0075, deep); } }
    for (const z of [-3.75, -1.55, 0.32]) { ring(z, r + 0.008, 0.045, frame); for (const s of [-1, 1]) flat(box(g, 0.008, 0.2 - 0.01, 0.034, quiet, s * (r + 0.006), 0.1, z)); flat(box(g, r * 2 + 0.1, 0.012, 0.05, quiet, 0, 0.192, z)); }
  }

  // The four rooms, each with a painted plate and a small lamp of its own
  const lamps: { id: string; m: THREE.MeshStandardMaterial; halo: THREE.Mesh }[] = [];
  for (const { id, side, z, leaf, glow } of ROOMS) {
    const g = hotspot(`place:${id}`, side < 0 ? 3 : 1, [side * (X - 0.05), 0, z], -side * Math.PI / 2), PX = -0.19, LX = 0.21, Y = 2.385;
    buildDoor(kit, g, leaf, paint('iron', '#5d6d75', { under: '#9aa3a2', worn: 0.7, foot: 0.12 }));
    put(g, (p) => {
      for (const s of [-1, 1]) { box(p, 0.3, 0.02, 0.035, frame, PX, Y + s * 0.14, 0.02); box(p, 0.02, 0.3, 0.035, frame, PX + s * 0.14, Y, 0.02); for (const t of [-1, 1]) ball(p, 0.011, brass, PX + s * 0.14, Y + t * 0.14, 0.04); } box(p, 0.28, 0.28, 0.02, deep, PX, Y, 0.005);
      // A cast back with four bolts, a hoop and two bars over the glass, and a pipe for the wire
      const back = cyl(p, 0.082, 0.09, 0.034, frame, LX, Y, -0.022, 24); back.rotation.x = Math.PI / 2; back.scale.z = 1.3; const lip = add(p, new THREE.TorusGeometry(0.068, 0.012, 6, 24), deep, LX, Y, 0.0); lip.scale.y = 1.28; for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) ball(p, 0.011, brass, LX + a * 0.056, Y + b * 0.086, -0.002);
      const hoop = add(p, new THREE.TorusGeometry(0.079, 0.006, 6, 22), brass, LX, Y, 0.045); hoop.scale.y = 1.2; for (const turn of [0, Math.PI / 2]) { const bar = add(p, new THREE.TorusGeometry(0.082, 0.0062, 6, 14, Math.PI), brass, LX, Y, -0.002); bar.rotation.set(Math.PI / 2, 0, turn, 'ZYX'); if (turn) bar.scale.x = 1.2; bar.scale.y = 1.18; }
      rod(p, [LX, Y + 0.09, -0.028], [LX, H, -0.028], 0.013, deep); box(p, 0.05, 0.05, 0.04, deep, LX, Y + 0.115, -0.028); p.traverse((o) => { if (o instanceof THREE.Mesh && o.material !== frame) o.castShadow = false; });       // (the hoop alone would draw an arrow on the wall)
    });
    const face = add(g, new THREE.PlaneGeometry(0.26, 0.26), mat('#ffffff', { roughness: 0.5, transparent: true, opacity: 0.5, blending: THREE.NoBlending, map: texture(128, 128, (c, w, h) => {
      c.fillStyle = '#e4dcc4'; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = leaf; c.lineWidth = 11; c.lineCap = c.lineJoin = 'round'; signs[id]!(c, w, h);
    }) }), PX, Y, 0.024); face.castShadow = false; face.userData.part = 'sign';
    const m = kit.glow({ color: `#${new THREE.Color(glow).lerp(new THREE.Color('#4d4a44'), 0.72).getHexString()}`, emissive: glow, emissiveIntensity: 0, roughness: 0.3 });
    const lens = [[0, 0.078], [0.022, 0.075], [0.034, 0.066], [0.038, 0.066], [0.05, 0.053], [0.053, 0.051], [0.06, 0.03], [0.062, 0]].map(([a, b]) => new THREE.Vector2(a, b)).reverse(), bulb = add(g, new THREE.LatheGeometry(lens, 22), m, LX, Y, 0); bulb.rotation.x = Math.PI / 2; bulb.scale.z = 1.25; bulb.userData.part = 'lamp'; bulb.castShadow = false;
    const [wash, tint] = halo(g, glow); wash.patch([LX, Y, 0.0], [0.42, 0, 0], [0, 0.34, 0], tint(2.6), 1); wash.patch([LX, 2.234, 0.03], [0.4, 0, 0], [0, 0, 0.1], tint(3), 1);
    lamps.push({ id, m, halo: wash.done() });
    const leafed = g.children.find((o) => o.userData.part === 'leaf')!; settle(leafed, leaf); fold(leafed); fold(g);
    under(side * 1.4, z, 0.2, 1.0, 0.6);
  }

  // NORTH: two steps up to the door nobody is meant to open from here, and the rest of the stairs behind it. The bolts and the wheel move once there is a key for it
  const fore = hotspot('corridor:fore', 0, [0, 0, -Z + 0.06]), base = RISE * 2, cold = paint('iron', '#4e6f82', { under: '#6f6058', worn: 0.3, metalness: 0.2, foot: 0.5, ground: base }), ridge = paint('iron', '#557688', { under: '#6c8492', worn: 0.4, metalness: 0.2 });
  put(fore, (g) => {
    for (let i = 0; i < 2; i++) {
      const y = RISE * (i + 1), z = 0.47 - i * 0.3; box(g, 1.3, 0.03, 0.31, deck[2]!, 0, y - 0.015, z); box(g, 1.26, y - 0.03, 0.02, lower[1]!, 0, (y - 0.03) / 2, z + 0.135); box(g, 1.3, 0.024, 0.04, brass, 0, y + 0.001, z + 0.14); box(g, 0.62, 0.0245, 0.0405, bright, 0.02, y + 0.0015, z + 0.14); for (let k = 0; k < 5; k++) box(g, 1.18, 0.006, 0.016, frame, 0, y + 0.002, z - 0.1 + k * 0.045);
    }
    for (const s of [-1, 1]) {
      add(g, cut([[-0.06, 0], [0.66, 0], [0.66, 0.2], [0.36, 0.38], [-0.06, 0.38]], 0.03), frame, s * 0.665, 0, 0); row(g, [s * 0.665, 0.04], [s * 0.665, 0.16], 0.665, 0.1, '#61727b');
      box(g, 0.12, 2.0, 0.16, frame, s * 0.6, base + 1.0, 0.02); box(g, 0.05, 2.0, 0.03, deep, s * 0.555, base + 1.0, 0.1); rod(g, [s * 0.74, 0, 0.58], [s * 0.74, 0.92, 0.58], 0.02, brass); rod(g, [s * 0.74, 0.92, 0.58], [s * 0.74, 1.26, 0.04], 0.021, bright); ball(g, 0.034, bright, s * 0.74, 0.93, 0.58); ball(g, 0.026, brass, s * 0.74, 1.26, 0.04); cyl(g, 0.045, 0.05, 0.016, deep, s * 0.74, 0.012, 0.58, 18);
    }
    box(g, 1.32, 0.12, 0.16, frame, 0, base + 2.0, 0.02); box(g, 1.44, 0.03, 0.2, deep, 0, base + 2.07, 0.03); box(g, 1.12, 0.022, 0.12, bright, 0, base + 0.004, 0.07);
  });
  for (const s of [-1, 1]) row(fore, [s * 0.625, base + 0.12], [s * 0.625, base + 1.9], 0.1, 0.155, '#6a7b84'); row(fore, [-0.45, base + 2.005], [0.45, base + 2.005], 0.1, 0.15, '#6a7b84');
  under(0, -Z + 0.62, 1.4, 0.3, 0.8);
  buildStairs(kit, [0, base, -Z], 0, 7, '#9fc0ea');
  const slab = new THREE.Group(); slab.position.set(-0.54, base, 0.05); fore.add(slab);
  const bolts: { m: THREE.Mesh; s: number }[] = [], wheel = new THREE.Group(); wheel.position.set(0.54, 0.95, 0); slab.add(wheel);
  put(slab, (g) => {
    box(g, 1.08, 1.94, 0.09, cold, 0.54, 0.97, 0);
    for (const y of [1.66, 1.2, 0.7, 0.22]) box(g, 0.8, 0.06, 0.03, ridge, 0.54, y, 0.055); for (const s of [-1, 1]) box(g, 0.055, 1.5, 0.034, ridge, 0.54 + s * 0.4, 0.94, 0.056);
    const boss = cyl(g, 0.2, 0.23, 0.03, frame, 0.54, 0.95, 0.06, 32); boss.rotation.x = Math.PI / 2; const collar = cyl(g, 0.1, 0.11, 0.05, steel, 0.54, 0.95, 0.085, 24); collar.rotation.x = Math.PI / 2;
    for (const y of [0.4, 0.95, 1.5]) for (const s of [-1, 1]) { box(g, 0.03, 0.12, 0.075, frame, 0.54 + s * 0.335, y, 0.085); box(g, 0.03, 0.12, 0.075, frame, 0.54 + s * 0.46, y, 0.085); flat(box(g, 0.2, 0.05, 0.004, steel, 0.54 + s * 0.4, y, 0.075)); const pin = cyl(g, 0.04, 0.046, 0.02, brass, 0.54 + s * 0.335, y, 0.132, 14); pin.rotation.x = Math.PI / 2; }
    for (const y of [0.26, 1.68]) { box(g, 0.26, 0.09, 0.02, deep, 0.13, y, 0.076); cyl(g, 0.03, 0.03, 0.18, deep, 0.0, y, 0.05, 14); }
  });
  for (const y of [0.4, 0.95, 1.5]) for (const s of [-1, 1]) { const m = box(slab, 0.3, 0.07, 0.06, steel, 0.54 + s * 0.5, y, 0.1); bolts.push({ m, s }); }
  put(wheel, (g) => {
    add(g, new THREE.TorusGeometry(0.27, 0.03, 10, 40), brass, 0, 0, 0.17); const hub = cyl(g, 0.065, 0.065, 0.18, brass, 0, 0, 0.1, 20); hub.rotation.x = Math.PI / 2; const nut = cyl(g, 0.04, 0.045, 0.03, bright, 0, 0, 0.2, 6); nut.rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3, at = (r: number, z = 0.17): P3 => [Math.cos(a) * r, Math.sin(a) * r, z]; rod(g, at(0), at(0.27), 0.021, brass, 0.015); const grip = add(g, new THREE.TorusGeometry(0.27, 0.0315, 10, 9, 0.62), bright, 0, 0, 0.17); grip.rotation.z = a + 0.32; }       // bright between the spokes, where hands go
  });
  const grime = film(slab); grime.patch([0.54, 0.95, 0.0465], [0.46, 0, 0], [0, 0.46, 0], [0.45, 0.45, 0.46], 0.9); for (const y of [0.4, 0.95, 1.5]) for (const s of [-1, 1]) grime.lay((u, v) => [0.54 + s * 0.42 + u * 0.05, y - 0.06 - v * 0.2, 0.0755], RUST, (u, v) => 0.8 * (1 - u * u) * (1 - v), 4, 5); grime.done();
  const rib = many(dome(), mat('#ffffff', { roughness: 0.5, metalness: 0.2 }), 28, (i, o) => { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2); o.position.set(0.54 + s * 0.505, 0.1 + k * 0.134, 0.046); o.rotation.set(Math.PI / 2, 0, 0); o.scale.setScalar(0.016); return '#8499a4'; }); slab.add(rib);
  let gone = 0; const swing = (k: number) => { slab.rotation.y = -1.8 * Math.max(gone, k); };
  fore.userData.way = { kind: 'stairs', rise: RISE * 9, open: swing };
  const clock = hotspot('corridor:clock', 0, [1.12, 1.78, -Z + 0.05]); clock.scale.setScalar(0.92); put(clock, (g) => buildClock(kit, g, 2.1));

  // SOUTH: the door with a hole for every key, and the pipes that go in beside it
  const aft = hotspot('corridor:aft', 2, [0, 0, Z - 0.06], Math.PI), hotIron = paint('iron', '#5e4439', { under: '#3a2a26', worn: 0.5, metalness: 0.15, foot: 0.45, ground: 0.16 }), scale = paint('iron', '#76503f', { under: '#3d2b26', worn: 0.6, metalness: 0.15 }), char = paint('iron', '#3b2c28', { worn: 0.7, under: '#6f4636', metalness: 0.15 });
  put(aft, (g) => {
    box(g, 1.5, 2.2, 0.1, dark, 0, 1.1, 0); for (const s of [-1, 1]) box(g, 0.1, 2.2, 0.13, char, s * 0.72, 1.1, 0.01); box(g, 1.54, 0.1, 0.13, char, 0, 2.16, 0.01); box(g, 1.62, 0.03, 0.17, deep, 0, 2.225, 0.02);
    box(g, 1.5, 0.1, 0.18, char, 0, 0.05, 0.05); box(g, 0.9, 0.006, 0.182, scale, -0.05, 0.1005, 0.05);
  });
  for (const s of [-1, 1]) row(aft, [s * 0.72, 0.24], [s * 0.72, 2.06], 0.075, 0.165, '#6d5a50'); row(aft, [-0.6, 2.16], [0.6, 2.16], 0.075, 0.15, '#6d5a50');
  const leaf = new THREE.Group(); leaf.position.x = -0.65; aft.add(leaf);                    // hinged on the left, and only ever ajar
  const fire = texture(256, 256, (g, w, h) => { g.fillStyle = '#4a1406'; g.fillRect(0, 0, w, h); g.translate(w * 0.9, h * 0.56); g.scale(0.62, 1); const f = g.createRadialGradient(0, 0, 0, 0, 0, h * 0.56); for (const [at, c] of [[0, '#ffc873'], [0.22, '#ff9a3c'], [0.5, '#d2561a'], [0.78, '#7c280c'], [1, '#4a1406']] as const) f.addColorStop(at, c); g.fillStyle = f; g.fillRect(-w * 2, -h, w * 4, h * 2); });
  const gap = add(aft, new THREE.PlaneGeometry(1.3, 2.0), kit.glow({ color: '#2a0f05', emissive: '#ffffff', emissiveMap: fire, emissiveIntensity: 1.35 }), 0, 1.1, 0.055); gap.castShadow = false;
  put(leaf, (g) => {
    box(g, 1.3, 1.96, 0.13, hotIron, 0.65, 1.14, 0.02);
    // A frame of straps with a cross bar, two long hinges, a kick plate and a bar to pull it by
    for (const y of [0.24, 0.9, 1.72, 2.04]) box(g, 1.24, 0.1, 0.02, scale, 0.65, y, 0.092); for (const x of [0.08, 1.22]) box(g, 0.1, 1.86, 0.022, scale, x, 1.14, 0.092); box(g, 0.1, 0.62, 0.02, scale, 0.65, 0.57, 0.091);
    for (const y of [0.57, 1.86]) { add(g, cut([[0, -0.05], [0.022, -0.05], [0.022, 0.05], [0, 0.05]], 0.72), char, 0.38, y, 0.1); const tip = cyl(g, 0.058, 0.058, 0.022, char, 0.75, y, 0.111, 18); tip.rotation.x = Math.PI / 2; cyl(g, 0.036, 0.036, 0.17, deep, 0.005, y, 0.09, 14); for (const x of [0.13, 0.32, 0.52, 0.75]) ball(g, 0.019, scale, x, y, 0.124); }
    rod(g, [1.13, 0.62, 0.17], [1.13, 0.86, 0.17], 0.017, steel); for (const y of [0.64, 0.84]) rod(g, [1.13, y, 0.09], [1.13, y, 0.17], 0.014, steel);
    for (const [x, y, r] of [[0.32, 0.36, 0.05], [0.96, 0.44, 0.07], [0.88, 0.3, 0.045], [0.45, 0.72, 0.035], [1.02, 1.78, 0.04], [0.3, 0.29, 0.03], [0.98, 0.74, 0.04]] as const) { const o = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283, k = r * (0.6 + dice() * 0.5); return new THREE.Vector2(Math.cos(a) * k, Math.sin(a) * k); }); flat(add(g, new THREE.ShapeGeometry(new THREE.Shape(o)), char, x, y, 0.087)); }        // blistered off
  });
  leaf.add(many(dome(), mat('#ffffff', { roughness: 0.55, metalness: 0.2 }), 44, (i, o) => { const side = i < 26, k = side ? Math.floor(i / 2) : i - 26, x = side ? (i % 2 ? 1.22 : 0.08) : 0.2 + (k % 9) * 0.1125, y = side ? 0.32 + k * 0.136 : k < 9 ? 0.24 : 2.04; o.position.set(x, y, 0.102); o.rotation.set(Math.PI / 2, 0, 0); o.scale.setScalar(0.017); return x > 0.9 || y < 0.3 ? '#6b4a3c' : '#a37458'; }));
  const scorch = film(leaf); for (const z of [0.0862, 0.1036]) { scorch.lay((u, v) => [0.65 + u * 0.65, 0.16 + v * 0.95, z], SOOT, (u, v) => 0.95 * (1 - v) ** 1.25 * (0.8 + 0.2 * Math.sin(u * 7 + 1)), 12, 7); scorch.lay((u, v) => [1.3 - v * 0.62, 1.14 + u * 0.98, z], SOOT, (u, v) => 0.95 * (1 - v) ** 1.2 * (0.82 + 0.18 * Math.sin(u * 9)), 14, 6); } scorch.done();
  const ember = kit.glow({ color: '#2a0f05', emissive: '#ff7a2c', emissiveIntensity: 2.2 });
  const slit = box(aft, 1.24, 0.05, 0.02, ember, 0, 0.13, 0.12); slit.castShadow = false;
  aft.userData.way = { kind: 'door', open: (k: number) => { leaf.rotation.y = -0.6 - k; } };
  const panel = new THREE.Group(); panel.position.set(0.65, 1.32, 0.12); leaf.add(panel);
  put(panel, (g) => { box(g, 1.04, 0.58, 0.03, deep, 0, 0, 0); for (const s of [-1, 1]) { box(g, 1.06, 0.03, 0.045, brass, 0, s * 0.285, 0.004); box(g, 0.03, 0.6, 0.045, brass, s * 0.515, 0, 0.004); for (const t of [-1, 1]) ball(g, 0.021, bright, s * 0.515, t * 0.285, 0.026); } });
  const plugged: THREE.Object3D[] = [];
  now.holes.forEach((_, i) => {
    const per = Math.max(1, Math.ceil(now.holes.length / 2)), x = (i % per - (per - 1) / 2) * 0.24, y = i < per ? 0.13 : -0.13;
    const hole = new THREE.Group(); hole.position.set(x, y, 0.016); hole.userData.part = 'keyhole'; panel.add(hole);
    cyl(hole, 0.06, 0.06, 0.012, brass, 0, 0, 0.004, 24).rotation.x = Math.PI / 2; cyl(hole, 0.02, 0.02, 0.016, dark, 0, 0.012, 0.006, 14).rotation.x = Math.PI / 2; box(hole, 0.018, 0.045, 0.016, dark, 0, -0.012, 0.006); fold(hole);
    const key = new THREE.Group(); key.userData.part = 'key'; hole.add(key); plugged.push(key);
    rod(key, [0, 0, 0], [0, 0, 0.07], 0.011, bright); add(key, new THREE.TorusGeometry(0.036, 0.011, 8, 24), bright, 0, 0.0, 0.105).rotation.y = Math.PI / 2; fold(key);
  });
  const hot = hotspot('corridor:pipes', 2, [0, 0, 0]), DROP = Z - 0.3;
  put(hot, (g) => {
    for (const [s, r] of [[-1, 0.11], [1, 0.12]] as const) {
      const x = s * 0.8, out = s * 1.14, R = 0.17, straight = (a: P3, b: P3, n: number) => Array.from({ length: n }, (_, i) => a.map((v, k) => v + (b[k]! - v) * i / n) as P3);
      const line: P3[] = [...straight([x, TOP, 0.6], [x, TOP, DROP - R], 24), ...elbow([x, TOP, DROP - R], [x, TOP, DROP], [s * 0.97, TOP, DROP]), ...elbow([s * 0.97, TOP, DROP], [out, TOP, DROP], [out, TOP - R, DROP]).slice(1), ...straight([out, TOP - R - 0.09, DROP], [out, 0.02, DROP], 18), [out, 0.02, DROP]];
      add(g, wound(line, r), canvas, 0, 0, 0);
      // Drawn in and tied where the bare pipe comes out of it
      const cuff = cyl(g, r + 0.0125, r + 0.0125, 0.12, canvas, x, TOP, 0.655, 24); cuff.rotation.x = Math.PI / 2; rod(g, [x, TOP, 0.63], [x, H - 0.195, 0.4], r, canvas, 0.068); for (const [z, y, w] of [[0.44, H - 0.19, 0.082], [0.55, H - 0.165, 0.108]] as const) add(g, new THREE.TorusGeometry(w, 0.007, 6, 22), brass, x, y, z);
      for (const z of [1.45, 2.9]) { add(g, new THREE.TorusGeometry(r + 0.012, 0.0135, 6, 26), brass, x, TOP, z); box(g, 0.05, 0.03, 0.045, brass, x, TOP - r - 0.02, z); }
      for (const y of [0.5, 1.15, 1.8]) { cyl(g, r + 0.014, r + 0.014, 0.04, brass, out, y, DROP, 26); box(g, 0.05, 0.042, 0.05, brass, out - s * (r + 0.02), y, DROP); box(g, 0.03, 0.05, 0.32, frame, out + s * 0.02, y, Z - 0.17); }
      d.lathe(g, [[0, 0], [r + 0.08, 0], [r + 0.08, 0.02], [r + 0.045, 0.035], [r + 0.03, 0.07], [0, 0.07]], frame, out, 0.005, DROP, 26); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3; rivet(d.spot(out + Math.cos(a) * (r + 0.06), 0.022, DROP + Math.sin(a) * (r + 0.06)), 0, 0, 0, '#87959b', 0.012); }
      under(out, DROP, 0.36, 0.36, 0.8);
      for (const [y, a, long] of [[0.48, 0.5, 0.3], [1.13, -0.4, 0.42], [1.13, 1.1, 0.24], [1.78, 0.1, 0.5], [2.2, -0.9, 0.34]] as const) stains.lay((u, v) => { const t = Math.PI + a * s + u * 0.22 * (1 - v * 0.4); return [out + Math.sin(t) * (r + 0.0135), y - v * long, DROP + Math.cos(t) * (r + 0.0135)]; }, [0.66, 0.5, 0.33], (u, v) => (1 - u * u) * Math.min(1, v * 9) * (1 - v) ** 0.7, 4, 7);      // what has dripped out from under the bands
    }
    // A thin one that leaves the thick one and goes down beside it
    const x = 0.576, out = 0.93, y = TOP; add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...elbow([0.74, y, 0.86], [x, y, 0.86], [x, y, 1.02]), [x, y, 1.6], [x, y, 2.3], [x, y, 3.0], ...elbow([x, y, DROP - 0.12], [x, y, DROP], [x + 0.12, y, DROP]), ...elbow([out - 0.12, y, DROP], [out, y, DROP], [out, y - 0.12, DROP]), [out, 1.9, DROP], [out, 1.2, DROP], [out, 0.6, DROP], [out, 0.02, DROP]].map((p) => new THREE.Vector3(...p))), 120, 0.036, 9), copper, 0, 0, 0);
    { const o = cyl(g, 0.062, 0.062, 0.03, brass, 0.678, y, 0.872, 18); o.rotation.z = Math.PI / 2; } for (const h of [0.5, 1.15, 1.8]) { const nut = cyl(g, 0.05, 0.05, 0.035, bright, out, h + 0.08, DROP, 6); nut.rotation.y = 0.3; } for (const z of [1.5, 2.95]) { const o = cyl(g, 0.045, 0.045, 0.04, quiet, x, y, z, 16); o.rotation.x = Math.PI / 2; flat(o); flat(box(g, 0.02, 0.12, 0.03, quiet, x, H - 0.05, z)); }
    // The valve
    const red = paint('iron', '#b33a26', { roughness: 0.5, under: '#5a4a44', worn: 0.45, metalness: 0.1 }), vy = 1.45, vz = Z - 0.5, neck = (r: number, a: number, b: number, m: THREE.Material, seg = 18) => { const o = cyl(g, r, r, b - a, m, 1.14, vy, (a + b) / 2, seg); o.rotation.x = Math.PI / 2; };
    for (const h of [-0.1, 0.1]) cyl(g, 0.155, 0.155, 0.03, frame, 1.14, vy + h, DROP, 26); cyl(g, 0.128, 0.128, 0.18, deep, 1.14, vy, DROP, 24); neck(0.062, DROP - 0.17, DROP - 0.08, deep); neck(0.05, DROP - 0.19, DROP - 0.165, bright, 6); neck(0.014, vz - 0.02, DROP - 0.1, steel, 10); neck(0.024, vz - 0.03, vz + 0.012, bright, 6);
    add(g, new THREE.TorusGeometry(0.1, 0.018, 8, 28), red, 1.14, vy, vz); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; rod(g, [1.14, vy, vz], [1.14 + Math.cos(a) * 0.1, vy + Math.sin(a) * 0.1, vz], 0.011, red); }
  });
  for (const o of hot.children) if (o instanceof THREE.Mesh && o.material === canvas) o.receiveShadow = false;      // every turn lies on the last, and would throw its shadow on it
  stains.patch([1.02, 0.0135, DROP - 0.16], [0.24, 0, 0], [0, 0, 0.2], [0.62, 0.42, 0.28], 0.9);        // it has never been quite shut

  // Light: a caged lamp at each end and the dark between them, the red and the green, and what comes from under the south door
  scene.add(new THREE.HemisphereLight('#93bbd6', '#688394', 0.7));
  const milk = kit.glow({ color: '#e8c890', emissive: '#ffbe6e', emissiveIntensity: 1.15, roughness: 0.4 });
  for (const z of [-2.6, 2.6]) put(scene, (g) => {
    d.lathe(g, [[0, 0], [0.036, 0], [0.04, 0.04], [0.075, 0.055], [0.125, 0.085], [0.135, 0.12], [0.135, 0.14], [0, 0.14]], deep, 0, H - 0.15, z, 28); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; ball(g, 0.012, brass, Math.cos(a) * 0.11, H - 0.075, z + Math.sin(a) * 0.11); } add(g, new THREE.TorusGeometry(0.082, 0.011, 7, 26), brass, 0, H - 0.115, z).rotation.x = Math.PI / 2;
    const glass = d.lathe(g, [[0, -0.2], [0.03, -0.197], [0.055, -0.183], [0.07, -0.16], [0.074, -0.13], [0.071, -0.122], [0.076, -0.112], [0.073, -0.094], [0.077, -0.084], [0.073, -0.066], [0.076, -0.056], [0.066, -0.02], [0.06, 0]], milk, 0, H - 0.115, z, 24); glass.castShadow = false;
    const wire = (points: P3[]) => add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 12, 0.0072, 6), deep, 0, 0, 0); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI + 0.35, c = Math.cos(a), s = Math.sin(a); wire([[-1, -0.0], [-1.06, -0.12], [-0.86, -0.21], [0, -0.235], [0.86, -0.21], [1.06, -0.12], [1, 0]].map(([r, y]) => [c * r! * 0.1, H - 0.1 + y!, z + s * r! * 0.1])); }
    for (const [y, r] of [[-0.09, 0.106], [-0.175, 0.1]] as const) add(g, new THREE.TorusGeometry(r, 0.0065, 6, 26), deep, 0, H - 0.1 + y, z).rotation.x = Math.PI / 2; ball(g, 0.015, brass, 0, H - 0.34, z);
    rod(g, [0.12, H - 0.026, z], [X, H - 0.026, z], 0.013, deep); for (const x of [0.42, 1.1]) box(g, 0.024, 0.036, 0.05, frame, x, H - 0.02, z);
    stains.patch([0, H - 0.003, z], [0.52, 0, 0], [0, 0, 0.62], SOOT, 0.55);
  });
  const lamp = new THREE.PointLight('#ffd09a', 7, 7, 1.5); lamp.position.set(0, LAMP, 2.6); lamp.shadow.camera.near = 0.05; scene.add(lamp); kit.moving(lamp);      // it never does: its shadows are drawn when the others are
  const down = new THREE.SpotLight('#ffd09a', 19, 9, 1.4, 0.7, 1.3); down.position.set(0, LAMP, -2.6); down.target.position.set(0, 0, -2.6); down.shadow.camera.near = 0.05; scene.add(down, down.target); kit.still(down);
  const spill = new THREE.PointLight('#ffd6a6', 2.2, 3.4, 1.5); spill.position.set(0, LAMP + 0.02, -2.6); scene.add(spill);                                   // the half of it that goes up
  const glowing = new THREE.PointLight('#ff7a30', 2.2, 3.5, 1.5); glowing.position.set(0, 0.2, Z - 0.6); scene.add(glowing);
  for (const [side, talk, view, x, glow] of [['west', 'corridor:redlamp', 3, -X + 0.05, '#ff5a40'], ['east', 'corridor:greenlamp', 1, X - 0.05, '#2fd08a']] as const) { const g = hotspot(talk, view, [x, 1.95, 0], -Math.sign(x) * Math.PI / 2); sideLamp(side, g, 1.8); fold(g); const [wash, tint] = halo(g, glow); wash.patch([0, 0.02, -0.028], [0.36, 0, 0], [0, 0.42, 0], tint(1.7), 1); wash.done(); }
  stains.lay((u, v) => [u * 0.95, 2.24 + v * (H - 2.25), Z - 0.016], SOOT, (u, v) => 0.75 * (1 - u * u) * (1 - v * 0.7), 10, 4); stains.patch([0, H - 0.003, Z], [1.0, 0, 0], [0, 0, 0.8], SOOT, 0.7); for (const [x, z] of [[1.1, -1.1], [-1.2, -3.1], [0.5, 1.2], [-0.4, -0.7]] as const) stains.patch([x, H - 0.0025, z], [0.3, 0, 0], [0, 0, 0.36], WET, 0.6);
  scene.add(many(dome(), mat('#ffffff', { roughness: 0.5, metalness: 0.2 }), heads.length, (i, o) => { const { at, up, r, c } = heads[i]!; o.position.copy(at); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); o.scale.setScalar(r); return c; }));
  d.done(); stains.done(); kit.dropSmallShadows();

  let heat = 2.2;
  const sync = (o: Outside) => {
    for (const { id, m, halo } of lamps) { const on = o.lit.includes(id); m.emissiveIntensity = on ? 1.1 : 0; halo.visible = on; }
    plugged.forEach((key, i) => { key.visible = o.holes[i] ?? false; });
    const ajar = o.ready.includes('aft'), drawn = o.ready.includes('fore');
    gone = o.been?.includes('fore') ? 1 : 0; swing(0);                                      // left open, once somebody has been up there
    leaf.rotation.y = ajar ? -0.6 : 0; gap.visible = ajar; slit.visible = !ajar; heat = ajar ? 5 : 2.2;
    wheel.rotation.z = drawn ? Math.PI / 4 : 0; for (const { m, s } of bolts) m.position.x = 0.54 + s * (drawn ? 0.38 : 0.5);
  };
  const redraw = () => { kit.redraw(); lamp.shadow.needsUpdate = true; };
  sync(now); redraw();
  kit.fill('indoors');
  return {
    scene, views, hotspots: kit.hotspots, sync,
    update(t, { calm }) { const k = calm ? 0 : 1; ember.emissiveIntensity = 2.2 + Math.sin(t * 5.3) * 0.25 * k + Math.sin(t * 1.7) * 0.4 * k; glowing.intensity = heat + Math.sin(t * 1.7) * 0.5 * k; },
    where: 'indoors', redraw, dispose: kit.dispose,
  };
}
