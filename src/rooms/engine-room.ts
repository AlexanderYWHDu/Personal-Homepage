// The engine room, right under the beach: rust on black iron. There is a fire with not much left in it, daylight through a grating, and a wall
// of racks with nothing in them.
import * as THREE from 'three';
import { dressing, mergeInto } from './dressing.ts';
import { buildBallast } from './ballast.ts';
import { makeKit, type P3 } from './kit.ts';
import { bent, cut, own } from './shapes.ts';
import { buildDoor, buildShell } from './shell.ts';
import { grained } from './surface.ts';
import type { Outside, Room, View } from './types.ts';

const X = 2.7, Z = 2.6, H = 2.7;
const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 1.5] },
  { name: 'east', yaw: -Math.PI / 2, eye: [-1.7, 1.6, 0] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.8] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [1.7, 1.6, 0] },
];
/** What each dial measures, and how far round its needle stands: 0 is the stop on the left, 1 the one on the right. */
const DIALS = [{ en: 'SPEED', at: 0.34 }, { en: 'HEADING', at: 0.5 }, { en: 'MILES', at: 0.72 }, { en: 'FUEL', at: 0 }];
const COLS = 9, ROWS = 5, CELL = 0.36;
const { PI, sin, cos, exp, max, min, sqrt, hypot, abs, floor } = Math;

/** Light or dark with no edge to it, as numbers: there is no canvas to draw it on where the tests run. */
function haze(): THREE.DataTexture {
  const N = 32, px = new Uint8Array(N * N * 4), ease = (t: number) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x + 0.5) / N * 2 - 1, v = (y + 0.5) / N * 2 - 1, i = (y * N + x) * 4; px[i] = px[i + 1] = px[i + 2] = 255; px[i + 3] = 255 * ease(max(0, 1 - hypot(u, v))); }
  const t = new THREE.DataTexture(px, N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
/** A plate with a round top and a round hole, `w` wide, its arch springing at `y1`. */
const arched = (w: number, y0: number, y1: number, hole?: THREE.Path) => { const s = new THREE.Shape(); s.moveTo(-w / 2, y0); s.lineTo(w / 2, y0); s.lineTo(w / 2, y1); s.absarc(0, y1, w / 2, 0, PI, false); s.lineTo(-w / 2, y0); if (hole) s.holes.push(hole); return s; };
const slab = (s: THREE.Shape, depth: number, bevel = 0.008) => grained(new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 22 }).translate(0, 0, bevel));

/** Something poured out in a heap: `at` says where the point is that lies `a` round it and `r`, 0…1, of the way out. */
const pile = (A: number, B: number, at: (a: number, r: number) => P3): THREE.BufferGeometry => {
  const p: number[] = [], faces: number[] = []; for (let j = 0; j <= B; j++) for (let i = 0; i < A; i++) { p.push(...at(i / A * PI * 2, j / B)); if (j < B) { const n = (i + 1) % A, k = j * A; faces.push(k + i, k + A + i, k + A + n, k + i, k + A + n, k + n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('grain', new THREE.Float32BufferAttribute(p.flatMap((x, i) => i % 3 ? [] : [x, p[i + 2]!, 0, 0]), 4)); g.setIndex(faces); g.computeVertexNormals(); return g;
};

export function buildEngineRoom(now: Outside): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b0808');
  const kit = makeKit(scene, 101), d = dressing(kit), { paint } = d;
  const { rnd, mat, add, box, cyl, ball, rod, hotspot, texture, strokes, sideLamp, pendant, under, inside } = kit;
  /** Parts of one thing that is clicked as a whole: built apart, then put in as a handful of pieces. */
  const put = (into: THREE.Object3D, build: (g: THREE.Group) => void) => { const g = new THREE.Group(); build(g); mergeInto(into, g); };

  const cast = paint('iron', '#121215', { under: '#232226', stain: '#0e0c0c', worn: 0.4, relief: 2.2, roughness: 0.55, metalness: 0.4 }), raised = paint('iron', '#1d1d21', { under: '#4c494c', stain: '#0e0c0c', worn: 0.55, relief: 1.4, roughness: 0.45, metalness: 0.4 }), blued = paint('iron', '#18243a', { under: '#3a2c2c', stain: '#1a1514', worn: 0.5, roughness: 0.45, metalness: 0.4 });
  const burnt = paint('iron', '#23272f', { under: '#3f3230', stain: '#0e0c0c', worn: 0.5, relief: 1.6, roughness: 0.6, metalness: 0.3 }), iron = paint('iron', '#4b3a33', { under: '#8a5233', worn: 0.5 }), black = paint('iron', '#0c0a0a', { worn: 0.2, under: '#2c2320' }), steel = paint('iron', '#8b8680', { under: '#5f4636', worn: 0.4, metalness: 0.4, roughness: 0.4 }), dark = paint('plain', '#171211');
  const brass = paint('brass', '#a87c3e', { worn: 0.4 }), dull = paint('brass', '#77603a', { worn: 0.2 }), bright = paint('brass', '#c99a50', { worn: 0.9, roughness: 0.3 });
  const char = paint('wood', '#1b1a1b', { under: '#8d9cab', worn: 0.55, relief: 1.6, stain: '#0c0908' }), dry = paint('wood', '#3d444c', { under: '#97a6b4', worn: 0.4, relief: 1.8, stain: '#0c0908' }), charred = paint('wood', '#0f0c0b', { under: '#2a2321', worn: 0.5, relief: 1.6 }), plank = paint('wood', '#6a4a34', { foot: 0.2, worn: 0.6 });

  // Soot, worn places and light on things: soft cards, all of one sort drawn at once
  const LAID = { map: haze(), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide } as const, BRING_UP = { blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
  const laid = { soot: LAID, worn: { ...LAID, ...BRING_UP }, fire: { ...LAID, ...BRING_UP }, shaft: { ...LAID, blending: THREE.AdditiveBlending }, heat: { ...LAID, blending: THREE.AdditiveBlending } }, sheets = Object.fromEntries(Object.entries(laid).map(([k, o]) => [k, { m: kit.glint(o), at: [] as number[], up: [] as number[], uv: [] as number[], tone: [] as number[], faces: [] as number[] }])) as Record<keyof typeof laid, { m: THREE.MeshBasicMaterial; at: number[]; up: number[]; uv: number[]; tone: number[]; faces: number[] }>;
  /** Four corners in order round it, each with how strong it is there. `u`: 0…1 across from the first to the second; `v` stays in the middle for something as strong all along. */
  const lay = (kind: keyof typeof laid, color: string, corners: readonly (readonly [P3, number, number, number])[]) => {
    const h = sheets[kind], i = h.at.length / 3, c = new THREE.Color(color), [a, b, , e] = corners.map(([p]) => new THREE.Vector3(...p)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3], n = b.clone().sub(a).cross(e.sub(a)).normalize();
    for (const [p, u, v, k] of corners) { h.at.push(...p); h.up.push(n.x, n.y, n.z); h.uv.push(u, v); if (kind === 'soot') h.tone.push(c.r, c.g, c.b, k); else h.tone.push(c.r * k, c.g * k, c.b * k, 1); } h.faces.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  /** One soft spot round `c`, reaching `u` one way and `v` the other. */
  const spotOf = (kind: keyof typeof laid, color: string, [x, y, z]: P3, u: P3, v: P3, k: number) => lay(kind, color, ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([s, t]) => [[x + s * u[0] + t * v[0], y + s * u[1] + t * v[1], z + s * u[2] + t * v[2]], (s + 1) / 2, (t + 1) / 2, k] as const));

  /** Towards its edge a heap lies so thin that the floor shows through. `edge` is where its rim is, `a` round it. */
  const thins = (y: number, x: number, z: number, edge: (a: number) => readonly [number, number], tone: (x: number) => string) => {
    for (let i = 0, n = 56; i < n; i++) { const at = (k: number, out: number): P3 => { const [u, v] = edge(k / n * PI * 2); return [x + u * out, y, z + v * out]; }, out = (k: number) => 1.2 + 0.09 * sin(k % n * 1.6) + 0.07 * sin(k % n * 0.8); lay('soot', tone(at(i, 1)[0]), [[at(i, 0.93), 0.5, 0.5, 0.8], [at(i, out(i)), 1, 0.5, 0.8], [at(i + 1, out(i + 1)), 1, 0.5, 0.8], [at(i + 1, 0.93), 0.5, 0.5, 0.8]]); }
  };

  // The room: boiler plate, no two sheets the same, with a strap over every joint and a row of rivets down it
  const wall = paint('iron', '#6f4a34', { under: '#a86c40', stain: '#241512', worn: 0.6, room: [X, Z, H] });
  buildShell(kit, { x: X, z: Z, h: H, wall, floor: paint('iron', '#37302d', { under: '#5a3c2b', stain: '#120e0d', worn: 0.4, relief: 0.7, roughness: 0.42, metalness: 0.3, room: [X, Z, H] }), ceiling: '#2a201d', trim: paint('iron', '#33292a', { under: '#7a4a32', worn: 0.5 }) });
  const sheetsOf = [['#83563a', '#b97a48'], ['#5f4738', '#8e6040'], ['#94683f', '#c08a54'], ['#463a35', '#8a5a3c']].map(([a, b], i) => paint('iron', a!, { under: b!, stain: i === 3 ? '#a05a34' : '#2a1712', worn: 0.55 + i * 0.05, relief: 1.3, room: [X, Z, H] })), strap = paint('iron', '#41332d', { under: '#96623f', stain: '#1d1210', worn: 0.7, room: [X, Z, H] });
  const rivets: THREE.Vector3[][] = [], dice = own(303);
  for (const [half, x, z, yaw, joints] of [[X, 0, -Z, 0, [-1.75, -0.6, 0.62, 1.7]], [X, 0, Z, PI, [-1.66, -0.62, 0.62, 1.72]], [Z, -X, 0, PI / 2, [-1.72, -0.55, 0.55, 1.72]], [Z, X, 0, -PI / 2, [-1.8, -0.62, 0.55, 1.84]]] as const) {
    const g = d.spot(x, 0, z, yaw), at = [-half, ...joints, half], row: THREE.Vector3[] = [], nail = (a: number, y: number, out: number) => row.push(new THREE.Vector3(a, y, out).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(new THREE.Vector3(x, 0, z)));
    for (let i = 0; i < at.length - 1; i++) { const w = at[i + 1]! - at[i]!, seam = 1.02 + (i % 2) * 0.34; let last = -1; for (const [y0, y1] of [[0.15, seam], [seam, 2.21], [2.21, H]] as const) { let k = floor(dice() * 4); if (k === last) k = (k + 1) % 4; last = k; box(g, w - 0.01, y1 - y0 - 0.008, 0.02, sheetsOf[k]!, (at[i]! + at[i + 1]!) / 2, (y0 + y1) / 2, 0.004 + dice() * 0.007).castShadow = false; }
      box(g, w, 0.07, 0.013, strap, (at[i]! + at[i + 1]!) / 2, seam, 0.024).castShadow = false; for (let a = at[i]! + 0.12; a < at[i + 1]! - 0.08; a += 0.155) nail(a, seam, 0.03); }
    for (const a of joints) { box(g, 0.1, 2.06, 0.013, strap, a, 1.17, 0.028).castShadow = false; for (let y = 0.24; y < 2.16; y += 0.14) for (const s of [-1, 1]) nail(a + s * 0.028, y + (s > 0 ? 0.07 : 0), 0.034); }
    rivets.push(row);
  }
  for (const [i, x] of [-2.0, -0.65, 0.65, 2.0].entries()) for (const [j, z0, z1] of [[0, -Z, -1.3], [1, -1.3, 0], [2, 0, 1.3], [3, 1.3, Z]] as const) box(d.root, 1.34 + (i % 3 ? 0 : 0.05), 0.012, z1 - z0 - 0.01, paint('iron', (i + j) % 2 ? '#2b2220' : '#362924', { under: '#5a3c2c', stain: '#120d0c', worn: 0.45, relief: 1.3, room: [X, Z, H] }), x, H - 0.004, (z0 + z1) / 2).castShadow = false;
  const heads = new THREE.InstancedMesh(grained(new THREE.SphereGeometry(0.0145, 6, 2, 0, PI * 2, 0, PI / 2).rotateX(PI / 2)), mat('#8a5a40', { roughness: 0.5, relief: 0.4 }), rivets.reduce((n, r) => n + r.length, 0)), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), size = new THREE.Vector3(), tint = new THREE.Color(); let count = 0;
  rivets.forEach((row, i) => { q.setFromEuler(e.set(0, [0, PI, PI / 2, -PI / 2][i]!, 0)); for (const p of row) heads.setMatrixAt(count++, m4.compose(p, q, size.setScalar(0.85 + dice() * 0.3))); }); heads.receiveShadow = true; scene.add(heads);

  // The floor: chequer plate. Where somebody has gone from the racks to the fire and back, the tread is bright and nearly flat
  const walked = (x: number, z: number) => { let k = 0; for (let i = 0; i <= 12; i++) { const t = i / 12, a = -2.2 * (1 - t) ** 2 - 1.25 * 2 * t * (1 - t) - 0.12 * t * t, b = -0.35 * (1 - t) ** 2 + 0.25 * 2 * t * (1 - t) + 1.25 * t * t; k = max(k, exp(-((x - a) ** 2 + (z - b) ** 2) / (0.1 + 0.05 * (1 - t)))); } return k; };
  {
    const bar = new THREE.BufferGeometry(), a = 0.052, b = 0.017, h = 0.007; bar.setAttribute('position', new THREE.Float32BufferAttribute([-a, 0, 0, 0, 0, b, a * 0.45, h, 0, -a * 0.45, h, 0, a, 0, 0, 0, 0, -b], 3)); bar.setIndex([0, 1, 3, 1, 2, 3, 1, 4, 2, 4, 5, 2, 5, 3, 2, 5, 0, 3]); const tread = bar.toNonIndexed(); bar.dispose(); tread.computeVertexNormals();
    const step = 0.118, nx = floor(X * 2 / step), nz = floor(Z * 2 / step), bars = new THREE.InstancedMesh(grained(tread), mat('#ffffff', { roughness: 0.4, metalness: 0.3, relief: 0.4 }), nx * nz); let n = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -X + (i + 0.5) * step, z = -Z + (j + 0.5) * step, k = walked(x, z), old = dice(); bars.setMatrixAt(n, m4.compose(new THREE.Vector3(x, 0.001, z), q.setFromEuler(e.set(0, (i + j) % 2 ? PI / 4 : -PI / 4, 0)), size.set(1, 1 - k * 0.45, 1 + k * 0.25))); bars.setColorAt(n++, tint.set('#5e4f47').lerp(new THREE.Color('#8a5638'), old < 0.2 ? 0.6 : 0).lerp(new THREE.Color('#b3a08c'), k * 0.9).multiplyScalar(0.8 + old * 0.35)); }
    bars.receiveShadow = true; bars.raycast = () => {}; scene.add(bars);
    for (const x of [-1.35, 0, 1.35]) box(d.root, 0.022, 0.006, Z * 2, dark, x, 0.004, 0); for (const z of [-1.3, 0, 1.3]) box(d.root, X * 2, 0.006, 0.022, dark, 0, 0.004, z); for (const x of [-1.35, 0, 1.35]) for (const z of [-1.3, 0, 1.3]) for (const s of [-1, 1]) for (const t of [-1, 1]) cyl(d.root, 0.016, 0.018, 0.008, steel, x + s * 0.06, 0.006, z + t * 0.06, 8);
    for (let i = 0; i <= 9; i++) { const t = i / 9, x = -2.2 * (1 - t) ** 2 - 2.5 * t * (1 - t) - 0.12 * t * t, z = -0.35 * (1 - t) ** 2 + 0.5 * t * (1 - t) + 1.25 * t * t; spotOf('worn', '#ffe9d2', [x, 0.012, z], [0.42, 0, 0], [0, 0, -0.42], 0.3 * (1 - t)); }
  }

  // Pipes: everything that ran along the corridor ends up here. The lagging is scorched where it goes in over the fire
  const canvas = ['#8f8471', '#7a6c5a', '#54463b'].map((c) => paint('cloth', c, { worn: 0.7, under: '#4a3b30', stain: '#2a1f1a', relief: 1.2, scale: 1.7 }));
  /** A strip wound round and round from `a` to `b`, each turn lying over the edge of the one before. */
  const wound = (r: number, a: number, b: number) => {
    const N = 16, PITCH = 0.15, rows = 2 * Math.ceil((b - a) / PITCH + 1), at: number[] = [], faces: number[] = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= N; i++) { const w = i / N * PI * 2, z = a + PITCH * (floor(j / 2) - 1 + (j % 2 ? 0.14 : 0) + i / N), k = r + (j % 2 ? 0.005 : 0) + 0.003 * sin(z * 14 + w * 2); at.push(cos(w) * k, sin(w) * k, min(b, max(a, z))); if (j < rows && i < N) { const o = j * (N + 1) + i; faces.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(at.length / 3 * 2), 2)); g.setIndex(faces); g.computeVertexNormals(); return grained(g);
  };
  const lagging = new THREE.Group(), turns = new THREE.Group(); scene.add(lagging);
  for (const [x, r] of [[-0.8, 0.088], [0.8, 0.098]] as const) {
    const y = H - 0.27; [[-Z, -0.6], [-0.6, 1.1], [1.1, Z]].forEach(([a, b], i) => add(turns, wound(r, a!, b!), canvas[i]!, x, y, 0)); for (const s of [-1, 1]) { const o = cyl(d.root, r + 0.05, r + 0.05, 0.03, iron, x, y, s * (Z - 0.035), 24); o.rotation.x = PI / 2; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; const nut = cyl(d.root, 0.012, 0.012, 0.03, steel, x + cos(a) * (r + 0.028), y + sin(a) * (r + 0.028), s * (Z - 0.06), 6); nut.rotation.x = PI / 2; } }
    for (const z of [-1.7, -0.6, 0.35, 1.1, 1.75]) { const o = cyl(d.root, r + 0.02, r + 0.02, 0.035, iron, x, y, z, 24); o.rotation.x = PI / 2; } for (const z of [-1.5, 0.8]) { box(d.root, r * 2 + 0.17, 0.028, 0.085, iron, x, H - 0.022, z); for (const s of [-1, 1]) rod(d.root, [x + s * (r + 0.02), H - 0.03, z], [x + s * (r + 0.02), y, z], 0.009, iron); add(d.root, new THREE.TorusGeometry(r + 0.018, 0.011, 6, 20), iron, x, y, z); }
  }
  mergeInto(lagging, turns); for (const o of lagging.children) o.castShadow = o.receiveShadow = false;      // the thin pipe's shadow would climb the turns like stairs
  rod(d.root, [-0.52, H - 0.25, -Z], [-0.52, H - 0.25, Z], 0.034, dull); for (const z of [-1.3, 0.5, 1.6]) { const o = cyl(d.root, 0.05, 0.05, 0.06, brass, -0.52, H - 0.25, z, 6); o.rotation.x = PI / 2; }

  // SOUTH: the furnace. A cast front with an arch on it, a round mouth, two leaves folded back, and what is left of the fire
  const furnace = hotspot('aft:furnace', 2, [0, 0, Z - 0.42], PI), MY = 1.0, R = 0.44, BED = (z: number) => 0.655 + 0.16 * min(1, max(0, (0.36 - z) / 0.5));
  put(furnace, (g) => {
    const face = 0.36, hole = new THREE.Path(); hole.absarc(0, MY, R + 0.05, 0, PI * 2, true); const inner = new THREE.Path(arched(1.36, 0.27, MY).getPoints(22).reverse());
    const barrel = add(g, new THREE.CylinderGeometry(0.72, 0.72, 0.7, 40, 1, true), cast, 0, MY, -0.05); barrel.rotation.x = PI / 2; for (const s of [-1, 1]) box(g, 0.24, 0.86, 0.68, cast, s * 0.58, 0.57, -0.06); box(g, 1.2, 0.38, 0.66, cast, 0, 0.33, -0.06);
    const front = add(g, slab(arched(1.52, 0.14, MY, hole), 0.07), cast, 0, 0, face - 0.07); front.castShadow = true; add(g, slab(arched(1.58, 0.13, MY, inner), 0.06, 0.012), raised, 0, 0, face - 0.022);      // the arch
    // A moulding round the mouth, a ring that the heat has turned blue, and nuts that have not been undone since
    add(g, new THREE.TorusGeometry(R + 0.115, 0.022, 8, 48), raised, 0, MY, face); const collar = d.lathe(g, [[R - 0.015, -0.02], [R + 0.075, -0.02], [R + 0.075, 0.02], [R + 0.05, 0.036], [R, 0.036], [R - 0.015, 0.02], [R - 0.015, -0.02]].reverse() as [number, number][], blued, 0, MY, face, 48); collar.rotation.x = PI / 2;
    for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * PI * 2, r = 0.622; if (sin(a) < -0.75) continue; const nut = cyl(g, 0.026, 0.028, 0.03, raised, cos(a) * r, MY + sin(a) * r, face + 0.012, 6); nut.rotation.set(PI / 2, i, 0, 'ZXY'); ball(g, 0.014, steel, cos(a) * r, MY + sin(a) * r, face + 0.03); }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) ball(g, 0.019, raised, s * 0.735, 0.3 + i * 0.14, face + 0.036);
    // Under it a belt, the ash door on its two hinges, and a slide on either side to let in air
    box(g, 1.36, 0.035, 0.03, raised, 0, 0.487, face + 0.012); box(g, 0.62, 0.25, 0.03, raised, 0, 0.32, face + 0.012); box(g, 0.54, 0.19, 0.026, cast, 0, 0.32, face + 0.028); for (const x of [-0.17, 0, 0.17]) box(g, 0.022, 0.17, 0.02, raised, x, 0.32, face + 0.042);
    for (const y of [0.26, 0.38]) { box(g, 0.13, 0.028, 0.016, steel, -0.26, y, face + 0.046); cyl(g, 0.017, 0.017, 0.06, steel, -0.325, y, face + 0.036, 10); } add(g, bent([[0.2, 0.36, face + 0.04], [0.2, 0.352, face + 0.085], [0.2, 0.29, face + 0.085], [0.2, 0.28, face + 0.04]], 0.012, 16), steel, 0, 0, 0);
    for (const s of [-1, 1]) { box(g, 0.25, 0.17, 0.02, raised, s * 0.49, 0.36, face + 0.004); for (let i = 0; i < 4; i++) box(g, 0.022, 0.12, 0.004, dark, s * 0.49 + (i - 1.5) * 0.054, 0.36, face + 0.0155); rod(g, [s * 0.49, 0.41, face + 0.012], [s * 0.49, 0.41, face + 0.055], 0.01, steel); ball(g, 0.018, steel, s * 0.49, 0.41, face + 0.055); }
    // A shelf for the ash, on two brackets, and feet with toes
    add(g, slab(new THREE.Shape([[-0.6, 0], [0.6, 0], [0.55, -0.24], [0.5, -0.27], [-0.5, -0.27], [-0.55, -0.24]].map(([a, b]) => new THREE.Vector2(a, b))), 0.035).rotateX(PI / 2), raised, 0, 0.19, face); for (const s of [-1, 1]) add(g, cut([[0, 0], [0.2, 0], [0.18, -0.03], [0.06, -0.06], [0, -0.13]], 0.04), cast, s * 0.4, 0.155, face);
    for (const s of [-1, 1]) for (const z of [-0.3, 0.27]) { add(g, cut([[-0.08, 0], [0.13, 0], [0.145, 0.03], [0.11, 0.06], [0.05, 0.08], [0.04, 0.15], [-0.08, 0.15]], 0.15), raised, s * 0.62, 0, z); for (const t of [-1, 0, 1]) ball(g, 0.03, raised, s * 0.62 + t * 0.046, 0.026, z + 0.13); }
    // The throat behind the mouth, and the grate the fire lies on
    const throat = add(g, new THREE.CylinderGeometry(R, R, 0.62, 40, 1, true), paint('iron', '#1d1412', { side: THREE.DoubleSide, under: '#4a2618', stain: '#120c0a', worn: 0.7, relief: 2 }), 0, MY, 0.06); throat.rotation.x = PI / 2; throat.castShadow = false; const end = add(g, new THREE.CircleGeometry(R, 32), kit.glint({ color: '#120402' }), 0, MY, -0.22); end.castShadow = false;
    box(g, 0.62, 0.075, 0.03, black, 0, 0.655, 0.375); box(g, 0.76, 0.022, 0.02, black, 0, 1.22, 0.385);
    for (let i = -3; i <= 3; i++) { const h = sqrt((R - 0.005) ** 2 - (i * 0.115) ** 2); rod(g, [i * 0.115, MY - h, 0.392], [i * 0.115, MY + h, 0.392], 0.0165, black).castShadow = false; }
    // The two halves of the door, folded back. Their inner sides are burnt grey and ribbed
    for (const s of [-1, 1]) {
      const leaf = new THREE.Group(); leaf.position.set(s * 0.535, MY, face + 0.055); leaf.rotation.y = -s * 0.36; g.add(leaf); const half = (r: number, x: number) => new THREE.Shape(Array.from({ length: 19 }, (_, i) => { const a = (i / 18 - 0.5) * PI; return new THREE.Vector2(s * (x - cos(a) * r), sin(a) * r); }));
      add(leaf, slab(half(0.445, 0.465), 0.035), raised, 0, 0, -0.02); add(leaf, slab(half(0.385, 0.435), 0.02), burnt, 0, 0, 0.014); for (const y of [-0.17, 0.17]) { const wide = sqrt(0.385 ** 2 - y * y); box(leaf, wide - 0.02, 0.034, 0.024, raised, s * (0.435 - wide / 2 - 0.004), y, 0.042); } box(leaf, 0.034, 0.7, 0.024, raised, s * 0.4, 0, 0.042); const rib = box(leaf, 0.024, 0.4, 0.02, raised, s * 0.24, 0, 0.04); rib.rotation.z = s * 0.5;
      for (const y of [-0.24, 0.24]) { box(leaf, 0.2, 0.05, 0.016, steel, s * 0.12, y, -0.026); cyl(g, 0.024, 0.024, 0.1, steel, s * 0.535, MY + y, face + 0.045, 12); box(g, 0.075, 0.07, 0.03, raised, s * 0.555, MY + y, face + 0.015); }
      add(leaf, bent([[s * 0.452, -0.1, 0.012], [s * 0.452, -0.085, 0.07], [s * 0.452, 0, 0.085], [s * 0.452, 0.085, 0.07], [s * 0.452, 0.1, 0.012]], 0.014, 14), raised, 0, 0, 0).castShadow = false;
    }
    // Up and out: a collar in steps, rings where the lengths join, and a damper with a weight on its arm
    d.lathe(g, [[0, 0], [0.33, 0], [0.33, 0.04], [0.27, 0.06], [0.25, 0.12], [0.2, 0.15], [0.185, 0.2], [0, 0.2]], cast, 0, 1.69, -0.04, 30); rod(g, [0, 1.8, -0.04], [0, H, -0.04], 0.16, cast); for (const y of [2.02, 2.42]) { cyl(g, 0.195, 0.195, 0.035, raised, 0, y, -0.04, 30); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; cyl(g, 0.012, 0.012, 0.055, steel, cos(a) * 0.178, y, -0.04 + sin(a) * 0.178, 6); } }
    rod(g, [-0.2, 2.21, 0.0], [0.26, 2.21, 0.0], 0.013, steel); cyl(g, 0.04, 0.04, 0.03, raised, 0.18, 2.21, 0.0, 14).rotation.z = PI / 2; rod(g, [0.245, 2.21, 0], [0.31, 2.08, 0.05], 0.01, steel); ball(g, 0.032, raised, 0.315, 2.07, 0.052);
  });
  // What still glows: lumps with a black crust, white-hot only in the gaps between them, and cinders on top. Three lots, that come and go in turn
  const embers = [0, 1, 2].map(() => kit.glint({ ...LAID, depthWrite: true }));
  {
    const coal = own(907), at = (z: number) => sqrt(max(0, (R - 0.02) ** 2 - (MY - BED(z)) ** 2)), HOT = [[0, '#0d0403'], [0.3, '#5e1006'], [0.58, '#ff4a10'], [0.82, '#ff9a34'], [1, '#ffd890']] as const, warm = new THREE.Color(), next = new THREE.Color();
    const glowing = (k: number) => { const i = max(1, HOT.findIndex(([t]) => t >= min(1, k))), [a, from] = HOT[i - 1]!, [b, to] = HOT[i]!; return warm.set(from).lerp(next.set(to), max(0, (k - a) / (b - a))); };
    const lump = (r: number, fine: number) => { const o = new THREE.IcosahedronGeometry(r, fine), v = o.attributes.position!, seen = new Map<string, number>(); for (let i = 0; i < v.count; i++) { const k = [v.getX(i), v.getY(i), v.getZ(i)].map((x) => x.toFixed(4)).join(); if (!seen.has(k)) seen.set(k, 0.76 + coal() * 0.42); const s = seen.get(k)!; v.setXYZ(i, v.getX(i) * s, v.getY(i) * s, v.getZ(i) * s); } o.computeVertexNormals(); return o; };
    const lots = embers.map((): THREE.BufferGeometry[] => []), heat = (g: THREE.BufferGeometry, k: (x: number, y: number, z: number) => number, lot: number) => { const p = g.attributes.position!, tone: number[] = []; for (let i = 0; i < p.count; i++) { glowing(k(p.getX(i), p.getY(i), p.getZ(i))); tone.push(warm.r * 1.5, warm.g * 1.5, warm.b * 1.5, 1); } g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.count * 2).fill(0.5), 2)); lots[lot]!.push(g); };
    const bed = new THREE.PlaneGeometry(1, 0.56, 14, 9).rotateX(-PI / 2).toNonIndexed(), p = bed.attributes.position!; for (let i = 0; i < p.count; i++) { const z = 0.08 + p.getZ(i); p.setXYZ(i, p.getX(i) * 2 * at(z), BED(z) - 0.012, z); } heat(bed, (x, _, z) => 0.86 + 0.14 * sin(x * 31 + z * 17), 0);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) { const z = 0.33 - j * 0.078 + (coal() - 0.5) * 0.03, x = ((i + 0.5 + (j % 2 ? 0.25 : -0.25) + (coal() - 0.5) * 0.35) / 8 * 2 - 1) * at(z) * 0.98, y = BED(z) + 0.012 + coal() * 0.022, r = 0.044 + coal() * 0.02, g = lump(r, j < 4 ? 1 : 0).rotateX(coal() * 6).rotateZ(coal() * 6).scale(1, 0.85, 1).translate(x, y, z), cool = 0.35 + coal() * 0.5; heat(g, (_, a) => 0.78 - cool * ((a - y) / r + 0.55) * 0.62 + (coal() - 0.5) * 0.12, floor(coal() * 3)); }
    embers.forEach((m, i) => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) { const all = lots[i]!.map((o) => o.attributes[k]!); g.setAttribute(k, new THREE.Float32BufferAttribute(all.flatMap((a) => [...a.array]), all[0]!.itemSize)); } add(furnace, g, m, 0, 0, 0).castShadow = false; });
    const cinders = new THREE.InstancedMesh(grained(lump(0.03, 0)), mat('#0e0b0b', { roughness: 1, relief: 3 }), 46); for (let i = 0; i < 46; i++) { const z = 0.35 - coal() * 0.5, x = (coal() * 2 - 1) * at(z) * 0.96; cinders.setMatrixAt(i, m4.compose(new THREE.Vector3(x, BED(z) + 0.045 + coal() * 0.02, z), q.setFromEuler(e.set(coal() * 6, coal() * 6, coal() * 6)), size.set(0.5 + coal() * 0.7, 0.45 + coal() * 0.5, 0.5 + coal() * 0.7))); } cinders.receiveShadow = true; furnace.add(cinders);
  }
  const ash = paint('plain', '#25313e', { roughness: 1, relief: 9 }), flake = paint('plain', '#303d4c', { roughness: 1 });
  // Ash that has come over the edge of the shelf and piled up on the floor, with one corner of paper that didn't burn, brown where it is torn from the rest
  const AX = -0.03, AZ = 0.57, rimmed = (a: number) => { const k = 1 + 0.07 * sin(a * 3 + 2) + 0.04 * sin(a * 7 + 4); return [cos(a) * k * 0.5, -sin(a) * k * 0.34] as const; };
  put(furnace, (g) => {
    const crumb = own(44), lumps = own(91), at = (a: number, r: number): P3 => { const [w, d] = rimmed(a), u = w * r, v = d * r, k = max(0, 1 - r ** 1.5) ** 1.5; return [u, 0.27 * k + (0.03 * sin(u * 19 + 1) * sin(v * 23 + 2) + 0.013 * sin(u * 47 + v * 31)) * min(1, k * 3) - 0.004 * r, v]; };
    add(g, pile(44, 13, at), ash, AX, 0.022, AZ).castShadow = false;
    for (let i = 0; i < 38; i++) { const [u, up, v] = at(3.3 + lumps() * 2.8, sqrt(lumps()) * 1.05), o = add(g, new THREE.IcosahedronGeometry(0.009 + lumps() ** 2 * 0.02, 0), i % 3 ? charred : flake, AX + u, up + 0.022, AZ + v, lumps() * 3); o.scale.y = 0.7; o.castShadow = false; }
    for (let i = 0; i < 38; i++) box(g, 0.02 + crumb() * 0.035, 0.012, 0.018 + crumb() * 0.02, i % 3 ? flake : charred, (crumb() - 0.5) * 1.15, 0.009, 0.68 + crumb() ** 1.6 * 0.5, crumb() * 3).castShadow = false;
    const scrap = new THREE.Group(); scrap.position.set(0.01, 0.13, 0.785); scrap.rotation.set(-0.75, 0.12, -0.12, 'YXZ'); g.add(scrap);
    for (const [k, m, up] of [[1, dark, 0], [0.88, paint('plain', '#62686d', { side: THREE.DoubleSide }), 0.003]] as const) { const o = new THREE.ShapeGeometry(new THREE.Shape([[0, 0], [0.17, 0], [0.162, 0.03], [0.137, 0.045], [0.128, 0.075], [0.095, 0.083], [0.08, 0.112], [0.045, 0.118], [0.026, 0.14], [0, 0.144]].map(([a, b]) => new THREE.Vector2(a! * k, b! * k)))), p = o.attributes.position!; for (let i = 0; i < p.count; i++) p.setZ(i, 2.2 * (p.getX(i) / k) ** 2); o.computeVertexNormals(); add(scrap, o, m, 0, 0, up).castShadow = false; }
  });
  for (const [x, z, w, h, k] of [[0, 1.3, 1.1, 0.75, 1], [0.05, 1.25, 0.85, 0.5, 1], [0.5, 1.05, 0.65, 0.42, 0.75], [-0.55, 1.15, 0.6, 0.45, 0.75], [-0.15, 0.95, 0.5, 0.3, 0.5]] as const) spotOf('soot', '#060404', [x, 0.018, z], [w, 0, 0.08], [0.08, 0, -h], k); 
  { const fell = own(58); for (let i = 0; i < 16; i++) { const x = (fell() - 0.5) * 0.95, w = 0.08 + fell() * 0.16; spotOf('soot', i % 3 ? '#4a2b18' : '#5e3a22', [x, 0.0185, 1.44 - fell() ** 1.5 * 0.34], [w, 0, w * (fell() - 0.5) * 0.5], [0.02, 0, -0.035 - fell() * 0.05], 0.4 + fell() * 0.3); } }       // the ash that went furthest
  thins(0.0195, -AX, Z - 0.42 - AZ, (a) => { const [u, v] = rimmed(a); return [-u, -v]; }, () => '#5a3f2b'); for (const x of [-0.36, 0.33]) spotOf('soot', '#40291b', [x, 0.194, Z - 0.42 - 0.49], [0.26, 0, 0], [0, 0, 0.13], 0.7);
  under(0, Z - 0.44, 1.5, 0.8, 0.85);
  for (const [x, y, w, h, k] of [[0, 1.95, 0.95, 0.75, 0.85], [-0.3, 2.3, 0.75, 0.6, 0.7], [0.35, 2.2, 0.7, 0.7, 0.6], [0, 2.55, 1.3, 0.4, 0.6]] as const) spotOf('soot', '#080505', [x, y, Z - 0.045], [w, 0, 0], [0, h, 0], k);
  for (const [y, w, h, k] of [[0.8, 0.44, 0.3, 0.5], [0.98, 0.42, 0.4, 0.16]] as const) spotOf('heat', '#ff5a18', [0, y, Z - 0.42 - 0.3], [w, 0, 0], [0, h, 0], k);
  spotOf('soot', '#070505', [0, 1.58, Z - 0.42 - 0.372], [0.4, 0, 0], [0, 0.3, 0], 0.8);

  for (const [x, z, w, h, k] of [[0, 1.9, 1.7, 0.9, 0.85], [-0.4, 1.0, 1.6, 0.8, 0.6], [1.6, 1.2, 1.2, 1.1, 0.5], [-1.7, 0.9, 1.2, 1.2, 0.6], [0.4, 0.2, 1.8, 0.8, 0.4]] as const) spotOf('soot', '#080505', [x, H - 0.013, z], [w, 0, 0], [0, 0, h], k);       // and all over the ceiling

  const spot = hotspot('aft:keeper', 2, [1.35, 0, 1.45], PI - 0.3); spot.scale.setScalar(0.94);
  const ballast = buildBallast(kit, spot); under(1.35, 1.45, 0.75, 0.75, 0.5);

  const last = hotspot('aft:last', 2, [-1.42, 0, Z - 0.3], PI);
  put(last, (g) => {
    box(g, 0.68, 0.045, 0.38, iron, 0, 1.055, 0); box(g, 0.62, 0.05, 0.3, black, 0, 1.01, 0); rod(g, [-0.31, 1.135, 0.17], [0.31, 1.135, 0.17], 0.009, bright); for (const x of [-0.31, 0, 0.31]) { rod(g, [x, 1.07, 0.17], [x, 1.135, 0.17], 0.008, brass); if (x) ball(g, 0.015, bright, x, 1.135, 0.17); }
    for (const s of [-1, 1]) { d.lathe(g, [[0, 0], [0.045, 0], [0.045, 0.02], [0.022, 0.05], [0.02, 0.3], [0.032, 0.33], [0.02, 0.36], [0.018, 0.86], [0.034, 0.9], [0.034, 0.985], [0, 0.985]], iron, s * 0.27, 0, 0.12, 12); rod(g, [s * 0.27, 0.34, 0.12], [s * 0.27, 0.34, -0.26], 0.012, iron);
      add(g, bent([[s * 0.27, 0.62, 0.12], [s * 0.2, 0.68, 0.12], [s * 0.13, 0.8, 0.12], [s * 0.12, 0.92, 0.12], [s * 0.17, 0.965, 0.12], [s * 0.215, 0.92, 0.12], [s * 0.185, 0.875, 0.12]], 0.009, 34), iron, 0, 0, 0); } rod(g, [-0.27, 0.34, -0.02], [0.27, 0.34, -0.02], 0.012, iron);
    for (const [x, z] of [[-0.235, 0.03], [0.19, -0.03], [0.245, 0.06]] as const) { const o = add(g, new THREE.RingGeometry(0.082, 0.096, 30), paint('plain', '#1d1614'), x * 0.97, 1.0785, z); o.rotation.x = -PI / 2; o.castShadow = false; }       // where others stood
  });
  under(-1.42, Z - 0.3, 0.6, 0.36, 0.5);
  const glass = mat('#7fae95', { roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.62 }), profile = [[0, 0], [0.085, 0], [0.095, 0.02], [0.095, 0.2], [0.075, 0.26], [0.034, 0.3], [0.032, 0.38], [0.042, 0.385], [0.042, 0.405], [0, 0.405]].map(([x, y]) => new THREE.Vector2(x, y));
  const bottle = add(last, new THREE.LatheGeometry(profile, 32), glass, 0, 1.08, 0.02); bottle.castShadow = false; cyl(last, 0.036, 0.036, 0.05, dark, 0, 1.45, 0.02, 20).castShadow = false;
  add(last, new THREE.CylinderGeometry(0.0975, 0.0975, 0.13, 24, 1, true, -0.85, 1.7), kit.print({ side: THREE.DoubleSide, map: texture(256, 128, (g, w, h) => {
    strokes('#eadfc0', ['#dccfa9', '#f3ead2'], 14, 60)(g, w, h); g.fillStyle = '#2b1d16'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 700 40px "Noto Serif SC Variable", Georgia, serif'; g.fillText('burn this', w / 2, 40); g.fillText('one last', w / 2, 88);
  }) }), 0, 1.19, 0.02).castShadow = false;
  const cork = cyl(last, 0.03, 0.026, 0.06, paint('wood', '#b98d5a'), 0, 1.5, 0.02, 18), key = new THREE.Group(); cork.userData.part = 'cork'; last.add(key);
  add(key, new THREE.TorusGeometry(0.028, 0.009, 8, 20), bright, 0.02, 1.125, 0.02).rotation.x = 0.5; rod(key, [0.02, 1.1, 0.02], [-0.045, 1.095, 0.05], 0.007, bright);

  // EAST: four dials in a row on one long plate, each with its own pipe, cock and union under it
  const gauges = hotspot('aft:gauges', 1, [X - 0.06, 1.55, 0], -PI / 2);
  put(gauges, (g) => {
    box(g, 3.5, 0.98, 0.05, cast, 0, 0, 0); for (const y of [-0.47, 0.47]) box(g, 3.54, 0.05, 0.085, raised, 0, y, 0.01); for (const x of [-1.75, 1.75]) box(g, 0.05, 0.98, 0.085, raised, x, 0, 0.01); for (const x of [-1.7, -0.85, 0, 0.85, 1.7]) for (const y of [-0.41, 0.41]) { const nut = cyl(g, 0.026, 0.028, 0.03, steel, x, y, 0.035, 6); nut.rotation.x = PI / 2; }
    DIALS.forEach(({ at }, i) => {
      const x = (i - 1.5) * 0.85, y = 0.02, ring = (line: [number, number][], m: THREE.Material) => { const o = d.lathe(g, line, m, x, y, 0.02, 44); o.rotation.x = PI / 2; };
      ring([[0.34, 0.066], [0.405, 0.066], [0.405, 0.02], [0.435, 0.014], [0.435, 0], [0.34, 0]].reverse() as [number, number][], iron); ring([[0.342, 0.068], [0.352, 0.09], [0.37, 0.096], [0.392, 0.086], [0.397, 0.062]].reverse() as [number, number][], i === 3 ? bright : brass);
      for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * PI * 2, nut = cyl(g, 0.0155, 0.0155, 0.02, steel, x + cos(a) * 0.419, y + sin(a) * 0.419, 0.044, 6); nut.rotation.x = PI / 2; } if (!at) rod(g, [x - 0.245, y - 0.145, 0.068], [x - 0.245, y - 0.145, 0.096], 0.006, steel);        // the stop it lies against
      const down = -1.55, z = 0.02, m = i % 2 ? dull : iron, r = 0.026;
      if (i === 1) add(g, bent([[x, -0.45, z], [x, -0.62, z], [x + 0.05, -0.7, z], [x + 0.085, -0.62, z + 0.012], [x, -0.555, z + 0.055], [x - 0.085, -0.63, z + 0.03], [x - 0.04, -0.72, z + 0.004], [x, -0.8, z], [x, -0.95, z]], 0.02, 70), m, 0, 0, 0); else rod(g, [x, -0.45, z], [x, -0.95, z], r, m);      // a loop to keep the steam out of the works
      rod(g, [x, -0.92, z], [x, down, z], r, m); for (const [b, w, h] of [[-0.52, 0.044, 0.045], [-0.97, 0.048, 0.04], [-1.03, 0.04, 0.03]] as const) cyl(g, w, w, h, i % 2 ? brass : steel, x, b, z, 6); cyl(g, 0.075, 0.08, 0.025, iron, x, down + 0.0125, z, 18);
      ball(g, 0.042, brass, x, -0.84, z).scale.set(1, 0.8, 1); rod(g, [x, -0.84, z], [x, -0.84, z + 0.075], 0.013, brass); const lever = box(g, 0.15, 0.022, 0.012, bright, x + (i === 3 ? 0 : 0.045), -0.84 - (i === 3 ? 0.045 : 0), z + 0.08); if (i === 3) lever.rotation.z = PI / 2;        // the last one is shut
      box(g, 0.13, 0.03, 0.05, iron, x, -1.28, -0.005);
    });
    rod(g, [-1.275, -1.2, 0.0], [1.275, -1.2, 0.0], 0.016, iron);
  });
  const red = paint('iron', '#8e2a1c', { worn: 0.2, metalness: 0.1 });
  const needles = DIALS.map(({ en, at }, i) => {
    const g = new THREE.Group(); g.position.set((i - 1.5) * 0.85, 0.02, 0.04); gauges.add(g);
    add(g, new THREE.CircleGeometry(0.345, 48), kit.print({ map: texture(384, 384, (c, w) => {
      c.fillStyle = '#eadfc4'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); c.strokeStyle = c.fillStyle = '#2a201a'; c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let k = 0; k <= 20; k++) { const a = Math.PI * (0.8 + k / 20 * 1.4), long = k % 5 ? 12 : 24; c.lineWidth = k % 5 ? 4 : 8; c.beginPath(); c.moveTo(Math.cos(a) * 168, Math.sin(a) * 168); c.lineTo(Math.cos(a) * (168 - long), Math.sin(a) * (168 - long)); c.stroke(); }
      if (en === 'HEADING') { c.font = '700 40px Georgia, serif'; c.fillText('N', 0, -118); }
      if (en === 'MILES') { c.fillStyle = '#231a16'; c.fillRect(-72, 12, 144, 46); c.fillStyle = '#eadfc4'; c.font = '700 36px monospace'; c.fillText('0207', 0, 36); c.fillStyle = '#2a201a'; }
      c.font = '700 34px "Noto Serif SC Variable", Georgia, serif'; c.fillText(en, 0, 112);
    }), transparent: true, opacity: 0.6, blending: THREE.NoBlending }), 0, 0, 0.046).castShadow = false;
    const n = new THREE.Group(); n.position.z = 0.06; g.add(n); rod(n, [0, -0.07, 0], [0, 0.26, 0], 0.014, red, 0.005).castShadow = false; cyl(n, 0.036, 0.036, 0.03, bright, 0, 0, 0, 20).rotation.x = PI / 2;
    return { n, rest: PI * (0.7 - at * 1.4), shake: at };
  });
  {   // a crate somebody sits on
    const g = d.spot(2.2, 0, 1.95, 0.2); box(g, 0.42, 0.36, 0.42, charred, 0, 0.2, 0); for (const y of [0.09, 0.215, 0.34]) for (const [x, z, ry] of [[0, 0.225, 0], [0, -0.225, 0], [0.225, 0, PI / 2], [-0.225, 0, PI / 2]] as const) box(g, 0.47, 0.105, 0.02, plank, x, y, z, ry); for (const s of [-1, 1]) for (const t of [-1, 1]) box(g, 0.05, 0.42, 0.05, plank, s * 0.228, 0.21, t * 0.228); for (const z of [-0.17, 0, 0.17]) box(g, 0.5, 0.022, 0.15, plank, 0, 0.432, z); under(2.2, 1.95, 0.5, 0.5, 0.6);
  }

  // WEST: racks from wall to wall, charred, blacker the nearer they are to the fire. The dry edges have gone silver
  const racks = hotspot('aft:racks', 3, [-X + 0.16, 0.24, 0], PI / 2), long = COLS * CELL, tall = ROWS * CELL;
  put(racks, (g) => {
    const rest = paint('wood', '#59564f', { under: '#a8a79c', worn: 0.5, relief: 1.6, stain: '#1c1512' }), roll = own(613), off = (k: number) => (roll() - 0.5) * k; box(g, long, tall, 0.02, kit.glint({ color: '#060404' }), 0, tall / 2, -0.03);
    for (let x = 0; x <= COLS; x++) { const end = x % COLS === 0; box(g, end ? 0.075 : 0.034, tall + (end ? 0.1 : 0), (end ? 0.28 : 0.25) + off(0.012), dry, (x - COLS / 2) * CELL + (end ? 0 : off(0.01)), tall / 2 + (end ? 0.03 : 0), 0.1).rotation.z = end ? 0 : off(0.007); }
    // Shelves that have sagged a little between the posts, laid in lengths that don't quite meet
    for (let y = 0; y <= ROWS; y++) { const joint = y === 0 || y === ROWS ? COLS : 3 + (y * 5) % 4, thick = y === 0 || y === ROWS ? 0.05 : 0.03; for (const [a, b] of [[0, joint], [joint, COLS]] as const) if (b > a) { const w = (b - a) * CELL - 0.006, o = new THREE.BoxGeometry(w, thick, 0.26, (b - a) * 4, 1, 1), p = o.attributes.position!; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + w / 2) / CELL; p.setY(i, p.getY(i) - 0.007 * abs(sin(u * PI)) - 0.004 * sin(u * 1.7 + y)); } add(g, grained(o), char, ((a + b) / 2 - COLS / 2) * CELL, y * CELL, 0.105); } }
    // In front of every hole a rest with a notch for one bottle
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const s = new THREE.Shape(), split = x === 6 && y === 3, w = CELL / 2 - 0.02, h = 0.122 + off(0.008), r = 0.108; s.moveTo(split ? -0.05 : -w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.lineTo(r, h); for (let i = 1; i < 9; i++) { const a = -i / 9 * PI; s.lineTo(cos(a) * r, h + sin(a) * r * 0.92); } if (split) { s.lineTo(-0.075, 0.03); s.lineTo(-0.05, 0.018); s.lineTo(-0.066, 0.008); s.lineTo(-0.05, 0); } else { s.lineTo(-r, h); s.lineTo(-w, h); } const o = add(g, slab(s, 0.022, 0.003), rest, (x + 0.5 - COLS / 2) * CELL, y * CELL + 0.013, 0.195); o.rotation.z = x === 2 && y === 1 ? -0.09 : off(0.02); o.castShadow = false; }
    for (const x of [-long / 2, long / 2]) for (const y of [0.22, 1.6]) { box(g, 0.085, 0.05, 0.3, iron, x, y, 0.1); ball(g, 0.014, steel, x, y, 0.254); } for (const x of [-1.35, 0, 1.35]) box(g, 0.09, 0.24, 0.2, char, x, -0.13, 0.08);
  });
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const bay = new THREE.Group(), mx = (x + 0.5 - COLS / 2) * CELL, near = 1 - x / (COLS - 1); bay.position.set(mx, (y + 0.5) * CELL, 0.1); racks.add(bay); inside(bay, CELL - 0.035, CELL - 0.03, 0.25, 1); racks.remove(bay);
    // …and where the flame came out of it, it has licked up over the board above
    const wx = -X + 0.16 + 0.242, k = 0.45 + near * 0.5, high = 0.045 + near * 0.05 + 0.02 * sin(x * 5 + y * 3); spotOf('soot', '#060404', [wx, 0.24 + (y + 1) * CELL - 0.01, -mx + sin(x * 3 + y * 5) * 0.03], [0, 0, 0.11], [0, high, 0], k); spotOf('soot', '#060404', [wx - 0.005, 0.24 + y * CELL + 0.045, -mx], [0, 0, 0.12], [0, 0.04, 0], 0.2 + near * 0.15);
  }
  for (const [z, y, w, h, k] of [[1.5, 1.2, 0.7, 1.3, 0.75], [1.0, 1.75, 0.9, 0.6, 0.6], [0.6, 0.8, 0.9, 0.55, 0.5]] as const) spotOf('soot', '#070505', [-X + 0.41, y, z], [0, 0, w], [0, h, 0], k);
  for (const [z, w, k] of [[1.1, 0.8, 0.75], [0.3, 0.9, 0.5], [-0.6, 0.8, 0.3]] as const) spotOf('soot', '#070505', [-X + 0.045, 2.2, z], [0, 0, w], [0, 0.42, 0], k); under(-X + 0.26, 0, 0.3, long, 0.85);

  // NORTH: the way out, and the sand that comes down from the beach
  const door = hotspot('aft:door', 0, [0, 0, -Z + 0.06]), plates = [paint('iron', '#3b4348', { under: '#6b4632', worn: 0.5, foot: 0.35 }), paint('iron', '#262b2f', { under: '#5a3a2a', worn: 0.4, foot: 0.35 })]; buildDoor(kit, door, '#3b4348', iron);
  { const sorts: THREE.Material[] = []; door.traverse((o) => { if (!(o instanceof THREE.Mesh) || (o.material as THREE.Material).userData.kind !== 'painted') return; if (!sorts.includes(o.material)) sorts.push(o.material); o.material = plates[sorts.indexOf(o.material)]!; }); }       // the usual door is wood, and this one is iron
  const GX = 1.6, GZ = -1.75, chute = hotspot('aft:chute', 0, [GX, 0, GZ]), sand = mat('#735a34', { roughness: 1, relief: 4 }), day = kit.glow({ color: '#1c2630', emissive: '#a9c9e6', emissiveIntensity: 0.85 });
  add(chute, new THREE.PlaneGeometry(0.66, 0.66), day, 0, H - 0.014, 0).rotation.x = PI / 2; chute.children[0]!.castShadow = false;
  const grating = paint('iron', '#4a3026', { under: '#a45c34', stain: '#cbb48c', worn: 0.8 });
  put(chute, (g) => {
    for (const s of [-1, 1]) { box(g, 0.8, 0.07, 0.075, grating, 0, H - 0.035, s * 0.36); box(g, 0.075, 0.07, 0.8, grating, s * 0.36, H - 0.035, 0); for (const t of [-1, 1]) { ball(g, 0.02, steel, s * 0.36, H - 0.075, t * 0.36); ball(g, 0.016, steel, s * 0.36, H - 0.073, t * 0.12); ball(g, 0.016, steel, t * 0.12, H - 0.073, s * 0.36); } }
    const drip = own(77); for (let i = 0; i < 9; i++) { const l = 0.03 + drip() * 0.05; cyl(g, 0.014, 0.003, l, sand, -0.26 + drip() * 0.52, H - 0.07 - l / 2, (i % 5 - 2) * 0.118 + 0.01, 7).castShadow = false; }         // damp sand hangs on
  });
  put(chute, (g) => { for (let i = -2; i <= 2; i++) box(g, 0.66, 0.018, 0.016, grating, 0, H - 0.036, i * 0.118); for (const x of [-0.12, 0.12]) rod(g, [x, H - 0.05, -0.33], [x, H - 0.05, 0.33], 0.009, steel); g.traverse((o) => { o.castShadow = false; }); });      // drawn out over the heap their shadows would be stripes
  // The heap: steep at the back, where it leans on the lockers, and slid forward once
  {
    const rim = (a: number) => { const off = abs(a - 4.1) > PI ? PI * 2 - abs(a - 4.1) : abs(a - 4.1), fan = exp(-(off ** 2) / 0.3); return [0.52 + 0.045 * sin(a * 2 + 0.6) + 0.028 * sin(a * 5 + 2) + 0.012 * sin(a * 11) + 0.008 * sin(a * 19 + 1) + fan * 0.26, fan] as const; };
    add(chute, pile(56, 14, (a, j) => {
      const [edge, fan] = rim(a), r = j ** 0.85, top = sqrt(r * r + 0.012), lean = (1 - r) ** 2, x = cos(a) * r * edge + 0.04 * lean, z = -sin(a) * r * edge - 0.03 * lean;
      return [x, 0.38 * (max(0, 1 - top) ** 1.7 * 0.6 + 0.4 * max(0, 1 - top * 1.6)) + (fan * 0.05 * exp(-((r - 0.45) ** 2) / 0.05) + 0.02 * sin(x * 21 + 1) * sin(z * 17 + 2) + 0.01 * sin(x * 43 + z * 31)) * r * (1 - r) * 4 - (j === 1 ? 0.014 : 0), z];
    }), sand, 0, 0.0125, -0.1);
    // On the far side the day doesn't reach it
    thins(0.0135, GX, GZ - 0.1, (a) => { const [r] = rim(a); return [cos(a) * r, -sin(a) * r]; }, (x) => `#${new THREE.Color('#90765d').multiplyScalar(1 - 0.7 * min(1, max(0, x - GX - 0.44) / 0.1)).getHexString()}`);
    put(chute, (g) => { const grain = own(12); for (let i = 0; i < 70; i++) { const a = grain() * 6.28, r = 0.47 + grain() ** 2 * 0.4, o = add(g, new THREE.SphereGeometry(0.005 + grain() * 0.007, 5, 3), sand, cos(a) * r, 0.007, -0.12 + sin(a) * r * 0.9); o.scale.y = 0.5; o.castShadow = false; } });
  }
  const GRAINS = 44, fall = new THREE.InstancedMesh(grained(new THREE.SphereGeometry(0.0055, 5, 3)), sand, GRAINS), grains = Array.from({ length: GRAINS }, (_, i) => [(rnd() - 0.5) * 0.05, (i + rnd() * 1.6) / GRAINS, (rnd() - 0.5) * 0.05 - 0.09] as const); fall.frustumCulled = false; fall.raycast = () => {}; chute.add(fall);
  under(GX + 0.05, -1.95, 1.0, 0.7, 0.35); for (const [x, z, w, h, k] of [[-0.1, -1.75, 0.95, 0.6, 0.6], [-0.45, -1.5, 0.5, 0.3, 0.45]] as const) spotOf('soot', '#6b4f28', [GX + x, 0.0125, z], [w, 0, 0], [0, 0, -h], k);
  {   // a rail with a rake, a shovel and a hooked bar for the fire on it, blacker towards their business ends
    const g = d.spot(-2.06, 0, -Z), shaft = paint('wood', '#94704e', { worn: 0.8, under: '#b08a62', foot: 0.7 }); box(g, 0.86, 0.05, 0.025, iron, 0.02, 1.42, 0.045); for (const x of [-0.32, 0.02, 0.3]) for (const s of [-1, 1]) add(g, bent([[x + s * 0.03, 1.42, 0.05], [x + s * 0.03, 1.41, 0.1], [x + s * 0.03, 1.44, 0.115]], 0.007, 10), steel, 0, 0, 0);
    // shovel
    rod(g, [0.02, 0.33, 0.1], [0.02, 1.2, 0.09], 0.016, shaft); rod(g, [0.02, 0.27, 0.105], [0.02, 0.5, 0.1], 0.021, black); const pan = new THREE.PlaneGeometry(0.26, 0.32, 8, 8), p = pan.attributes.position!; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / 0.13, b = p.getY(i) / 0.16; p.setXYZ(i, p.getX(i) * (b < -0.4 ? 1 - (-0.4 - b) * 0.55 : 1), p.getY(i) - 0.03 * (1 - a * a) * (b < 0 ? -b : 0), 0.035 * a * a - 0.02 * (1 - b) * 0.5 + (b > 0.8 ? 0.012 : 0)); } pan.computeVertexNormals(); add(g, pan, paint('iron', '#99918a', { side: THREE.DoubleSide, under: '#6a4a38', worn: 0.6 }), 0.02, 0.17, 0.11);
    for (const s of [-1, 1]) rod(g, [0.02, 1.19, 0.09], [0.02 + s * 0.052, 1.28, 0.09], 0.009, steel); rod(g, [-0.04, 1.285, 0.09], [0.08, 1.285, 0.09], 0.013, shaft);
    // rake, its head up
    rod(g, [-0.36, 0.0, 0.16], [-0.32, 1.66, 0.075], 0.014, shaft); box(g, 0.34, 0.035, 0.03, black, -0.32, 1.67, 0.075); for (let i = 0; i < 7; i++) add(g, bent([[-0.47 + i * 0.05, 1.67, 0.08], [-0.47 + i * 0.05, 1.675, 0.14], [-0.47 + i * 0.05, 1.65, 0.175]], 0.007, 8), black, 0, 0, 0); for (const s of [-1, 1]) rod(g, [-0.323, 1.56, 0.08], [-0.32 + s * 0.09, 1.66, 0.078], 0.006, steel);
    // and the bar, with an eye at the top and a hook at the bottom
    rod(g, [0.3, 0.12, 0.12], [0.3, 1.46, 0.08], 0.0115, steel); add(g, new THREE.TorusGeometry(0.045, 0.01, 7, 20), steel, 0.3, 1.51, 0.078); add(g, bent([[0.3, 0.13, 0.12], [0.3, 0.05, 0.12], [0.33, 0.025, 0.125], [0.385, 0.03, 0.125], [0.4, 0.07, 0.125]], 0.011, 18), black, 0, 0, 0);
  }

  d.valves(-1.12, -Z + 0.03, 0, H, '#54433b', ['#8f3526', '#a5843c', '#46626a']); d.extinguisher(0.86, -Z + 0.03, 0); d.lockers(1.68, -Z + 0.03, 0, 3, '#4f5d5b'); add(d.root, grained(new THREE.BoxGeometry(1.266, 0.044, 0.406)), black, 1.68, 1.832, -Z + 0.23); d.bucket(-0.75, -Z + 0.42, '#7b7f7e'); d.doormat(0, -Z + 0.5, '#2c2624');
  under(1.68, -Z + 0.25, 1.26, 0.42, 0.75); under(-0.75, -Z + 0.42, 0.26, 0.26, 0.6); under(-2.06, -Z + 0.1, 0.8, 0.2, 0.5);
  d.done();

  // Light: a fire at one end, and day through a hole at the other. Above the hole there is a shaft, or it would come in everywhere
  scene.add(new THREE.HemisphereLight('#8f9db0', '#3a2016', 0.55));
  const swing = pendant([0, H, -1.35], '#3a2a24', 4.5, 0.05);
  const fire = new THREE.PointLight('#ff9448', 9, 7, 1.5); fire.userData.part = 'fire'; fire.position.set(0, 0.95, 1.42); scene.add(fire);
  const mouth = new THREE.SpotLight('#ff8a3c', 10, 6, 1.05, 0.9, 1.3); mouth.position.set(0, 1.05, 1.7); mouth.target.position.set(-0.7, 0, 0); scene.add(mouth, mouth.target);
  const cold = new THREE.SpotLight('#b6d2ff', 40, 9, 0.215, 0.25, 1.2), from = new THREE.Vector3(GX + 0.12, H * 2, GZ + 0.05); cold.userData.part = 'grille'; cold.position.copy(from); cold.target.position.set(GX, H, GZ); cold.shadow.camera.near = 1; scene.add(cold, cold.target); kit.still(cold); cold.shadow.radius = 5;
  put(scene, (g) => { for (const s of [-1, 1]) { box(g, 1.7, 0.1, 0.55, black, GX, H + 0.08, GZ + s * 0.6); box(g, 0.55, 0.1, 1.7, black, GX + s * 0.6, H + 0.08, GZ); } });
  const back = new THREE.PointLight('#a4c4ec', 1.3, 3.2, 1.5); back.position.set(1.35, 0.75, -1.35); scene.add(back);
  { const l = new THREE.PointLight('#ffc090', 3.8, 5.5, 1.4); l.position.set(-0.15, 1.8, -0.4); scene.add(l); }
  sideLamp('west', hotspot('aft:redlamp', 3, [-X + 0.05, 2.36, 0], PI / 2), 1.2, { age: 0.8 }); sideLamp('east', hotspot('aft:greenlamp', 1, [X - 0.05, 2.36, 0], -PI / 2), 1.2, { age: 0.7 });
  // The shaft itself, for there is sand in the air; and the bars of the grate, thrown out over the floor
  const down = (x: number, y: number, z: number): P3 => { const t = (from.y - y) / (from.y - H); return [from.x + (x - from.x) * t, y, from.z + (z - from.z) * t]; };
  for (const [x, w, z, k] of [[0, 0.36, -0.14, 0.035], [0.02, 0.36, 0.16, 0.04], [-0.17, 0.1, 0, 0.03], [0.06, 0.08, 0.05, 0.03], [0.2, 0.06, -0.05, 0.025]] as const) lay('shaft', '#8fb8e6', [[down(GX + x - w, H - 0.08, GZ + z), 0, 0.5, k], [down(GX + x + w, H - 0.08, GZ + z), 1, 0.5, k], [down(GX + x + w, 0.05, GZ + z), 1, 0.5, k * 0.4], [down(GX + x - w, 0.05, GZ + z), 0, 0.5, k * 0.4]]);
  for (const [x, k] of [[-0.12, 0.03], [0.14, 0.03]] as const) lay('shaft', '#8fb8e6', [[down(GX + x, H - 0.08, GZ - 0.34), 0, 0.5, k], [down(GX + x, H - 0.08, GZ + 0.34), 1, 0.5, k], [down(GX + x, 0.05, GZ + 0.34), 1, 0.5, k * 0.4], [down(GX + x, 0.05, GZ - 0.34), 0, 0.5, k * 0.4]]);
  for (let i = -4; i < 4; i++) { const out = (x: number, z: number): P3 => [x * (2.1 - z) / 0.33, 0.0165, z], a = i * 0.115 + 0.012, b = (i + 1) * 0.115 - 0.012; [1.42, 1.1, 0.6, -0.2, -1.2].forEach((z, j, all) => { const to = all[j + 1], ks = [0.1, 0.45, 0.5, 0.35, 0]; if (to !== undefined) lay('fire', '#ff8a3c', [[out(a, z), 0, 0.5, ks[j]!], [out(b, z), 1, 0.5, ks[j]!], [out(b, to), 1, 0.5, ks[j + 1]!], [out(a, to), 0, 0.5, ks[j + 1]!]]); }); }
  Object.entries(sheets).forEach(([k, { m, at, up, uv, tone, faces }], i) => { const g = new THREE.BufferGeometry(); for (const [name, n, a] of [['position', 3, at], ['normal', 3, up], ['uv', 2, uv], ['color', 4, tone]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n)); g.setIndex(faces); const o = new THREE.Mesh(g, m); o.userData.part = k; o.raycast = () => {}; o.renderOrder = 5 - i; scene.add(o); });
  const MOTES = 30, motes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0032, 5, 4), kit.glint({ color: '#cfe2f6', transparent: true, opacity: 0.45 }), MOTES), specks = Array.from({ length: MOTES }, () => [(rnd() - 0.5) * 0.6, rnd(), (rnd() - 0.5) * 0.6, rnd() * 6.28] as const); motes.frustumCulled = false; motes.raycast = () => {}; scene.add(motes);

  kit.dropSmallShadows();
  const sync = (o: Outside) => { const full = !o.ready.includes('fore'); cork.visible = key.visible = full; };      // the key to the other door was in it
  sync(now);
  kit.fill('indoors');
  return {
    scene, views, hotspots: kit.hotspots, sync,
    update(t, mood) {
      const s = mood.calm ? 0 : t; swing(t, mood.calm); ballast.update(t, mood);
      // It dies down and comes back by itself, and no two lumps of it together
      const breath = sin(s * 0.8) * 0.2 + sin(s * 4.7) * 0.05 + sin(s * 11.3 + sin(s * 3.1)) * 0.03; fire.intensity = 9 * (1 + breath); mouth.intensity = 10 * (1 + breath); for (const k of ['fire', 'heat'] as const) sheets[k].m.color.setScalar(1 + breath);
      embers.forEach((m, i) => { m.color.setScalar(1 + 0.24 * sin(s * 0.8 + i * 0.9) + 0.08 * sin(s * (3.7 + i * 1.3))); });
      needles.forEach(({ n, rest, shake }, i) => { n.rotation.z = rest + (shake ? sin(s * (2.3 + i)) * 0.018 + sin(s * 9.1 + i) * 0.007 : 0); });
      grains.forEach(([x, a, z], i) => { const k = (s * 0.7 + a) % 1; fall.setMatrixAt(i, m4.makeTranslation(x * (0.6 + k), H - 0.1 - k * k * (H - 0.36), z)); }); fall.instanceMatrix.needsUpdate = true;
      specks.forEach(([x, y, z, a], i) => { const h = 0.1 + ((y * 2.5 - s * 0.03) % 2.5 + 2.5) % 2.5, [px, , pz] = down(GX + x + sin(s * 0.2 + a) * 0.03, h, GZ + z + cos(s * 0.16 + a) * 0.03); motes.setMatrixAt(i, m4.makeTranslation(px, h, pz)); }); motes.instanceMatrix.needsUpdate = true;
    },
    where: 'indoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
