// The screening room: dark red, black and old gold, no windows, and a screen that somebody insists is one. What light there is comes from it.
import * as THREE from 'three';
import type { Work } from '../content/types.ts';
import { cover } from './covers.ts';
import { PAPERS } from './papers.ts';
import { dressing, mergeInto } from './dressing.ts';
import { makeKit, type Draw, type P3 } from './kit.ts';
import { bent, cushion, cut, own, panelled } from './shapes.ts';
import { buildDoor, buildHatch, buildShell } from './shell.ts';
import { grained } from './surface.ts';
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
const papers = PAPERS['screening-room:west']!;
const mix = THREE.MathUtils.lerp;

/** A sheet of cloth facing +z: `at` says where each point of it hangs, `u` from left to right and `v` from bottom to top. */
function sheet(across: number, down: number, at: (u: number, v: number) => P3): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 1, across, down), p = g.attributes.position!, uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(uv.getX(i), uv.getY(i)));
  g.computeVertexNormals(); return grained(g);
}
/** The outline of a seat back `w` by `h`, bowed forwards at the sides, its crown rounded, and pressed down by `dip`: where on it `a` (−1…1 across) and `v` (0…1 up) are. */
const crown = (w: number, h: number, bow: number, a: number, v: number, dip = 0): P3 => { const k = Math.max(0, (v - 0.4) / 0.6); return [a * w / 2 * (1 - 0.16 * k ** 4), h * (v - 0.13 * a * a * a * a * k - 0.05 * a * a * k) - dip * v * v * Math.exp(-(((a - 0.1) / 0.5) ** 2)), bow * a * a]; };
/** Up one side of that outline, over the top and down the other, `z` further forwards. */
const round = (w: number, h: number, bow: number, z = 0, dip = 0): P3[] => Array.from({ length: 23 }, (_, i) => { const t = i / 22 * 3, [x, y, at] = t < 1 ? crown(w, h, bow, -1, t, dip) : t < 2 ? crown(w, h, bow, t * 2 - 3, 1, dip) : crown(w, h, bow, 1, 3 - t, dip); return [x, y, at + z]; });
/** A point on one side of a stuffed back, `deep` in the middle and in five upright rolls. */
const stuffed = (w: number, h: number, bow: number, deep: number, front: boolean, sag: number, a: number, v: number): P3 => {
  const [x, y, z] = crown(w, h, bow, a, v, sag), full = Math.sqrt(Math.max(0, (1 - Math.abs(a) ** 7) * (1 - Math.abs(v * 2 - 1) ** 9)));
  return [x, y, z + full * (front ? deep - 0.016 * (1 - Math.abs(Math.cos(a * Math.PI * 2.5)) ** 0.6) - sag * Math.exp(-((a / 0.5) ** 2) - ((v - 0.55) / 0.35) ** 2) : -deep)];
};

/** Two close reds in stripes a foot wide, with a lozenge and a flower up the middle of each, half a drop apart. */
const wallpaper: Draw = (g, w, h) => {
  const [dark, light, line] = ['#58202a', '#772f36', '#8a5a3c'], half = w / 2;
  g.fillStyle = dark; g.fillRect(0, 0, w, h); g.fillStyle = light; g.fillRect(half, 0, half, h); g.fillStyle = line; for (const x of [0, half]) { g.fillRect(x + 5, 0, 5, h); g.fillRect(x + half - 10, 0, 5, h); }
  const lozenge = (x: number, y: number, wide: number, high: number, c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - high); g.lineTo(x + wide, y); g.lineTo(x, y + high); g.lineTo(x - wide, y); g.fill(); }, dot = (x: number, y: number, size: number) => { g.beginPath(); g.arc(x, y, size, 0, 7); g.fill(); };
  for (const [x, y, c, under] of [[half / 2, h * 0.5, light, dark], [half * 1.5, 0, dark, light], [half * 1.5, h, dark, light]] as const) {
    lozenge(x, y, 104, 178, c); lozenge(x, y, 78, 134, under); g.fillStyle = c; for (const [a, b] of [[0, -34], [0, 34], [-27, 0], [27, 0]] as const) dot(x + a, y + b, 25); g.fillStyle = under; dot(x, y, 13); for (const s of [-1, 1]) { lozenge(x, y + s * 212, 26, 26, c); g.fillStyle = c; for (const t of [-1, 1]) dot(x + t * 52, y + s * 212, 13); }
  }
};
/** A stair carpet's pattern, run lengthwise, with the pile trodden flat along the middle. */
const runner: Draw = (g, w, h) => {
  const [ground, deep, gold, dull] = ['#6d1f2a', '#35101a', '#a57c3c', '#80592f']; g.fillStyle = ground; g.fillRect(0, 0, w, h);
  g.fillStyle = deep; for (const x of [0, w - 58]) g.fillRect(x, 0, 58, h); g.fillStyle = gold; for (const x of [16, w - 28, 62, w - 70]) g.fillRect(x, 0, x === 16 || x === w - 28 ? 12 : 8, h);
  // Down the middle a lozenge in a lozenge with a flower in it, the same whichever way you come
  for (let i = 0; i < 6; i++) { const y = (i + 0.5) * h / 6; for (const [wide, c] of [[116, deep], [96, dull], [84, ground], [58, deep]] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(w / 2, y - wide * 0.72); g.lineTo(w / 2 + wide, y); g.lineTo(w / 2, y + wide * 0.72); g.lineTo(w / 2 - wide, y); g.fill(); } g.fillStyle = dull; for (const [a, b] of [[0, -13], [0, 13], [-18, 0], [18, 0]] as const) { g.beginPath(); g.ellipse(w / 2 + a, y + b, a ? 14 : 9, a ? 8 : 11, 0, 0, 7); g.fill(); } }
  g.globalAlpha = 0.16; g.fillStyle = '#c9a08a'; g.fillRect(w * 0.27, 0, w * 0.46, h); g.fillRect(w * 0.36, 0, w * 0.28, h); g.globalAlpha = 1;
};

/** The velvet of the third seat, unrolled over its top: the front of the back below the middle, what you see from behind above it. Where one person has leaned it is thin, then bald. */
const nap: Draw = (g, w, h) => {
  g.fillStyle = '#7a221f'; g.fillRect(0, 0, w, h);
  const rub = (x: number, y: number, a: number, b: number, c: string, dense: number) => { g.save(); g.translate(x * w, y * h); g.scale(a * w, b * h); const f = g.createRadialGradient(0, 0, 0, 0, 0, 1); f.addColorStop(0, c); f.addColorStop(0.3, c); f.addColorStop(1, `${c}00`); g.globalAlpha = dense; g.fillStyle = f; g.fillRect(-1, -1, 2, 2); g.restore(); };
  for (const [x, y, a, b] of [[0.5, 0.67, 0.42, 0.21], [0.47, 0.5, 0.36, 0.13], [0.68, 0.49, 0.2, 0.1], [0.3, 0.5, 0.18, 0.08]] as const) rub(x, y, a, b, '#8e6474', 0.85);
  for (const [x, y, a, b] of [[0.5, 0.68, 0.3, 0.15], [0.44, 0.56, 0.22, 0.1], [0.53, 0.49, 0.25, 0.075], [0.68, 0.5, 0.12, 0.05], [0.36, 0.49, 0.1, 0.045]] as const) rub(x, y, a, b, y < 0.6 ? '#c4aad2' : '#bda9b4', 0.9);
  for (const [x, y, a, b] of [[0.5, 0.43, 0.46, 0.1], [0.48, 0.45, 0.36, 0.075], [0.52, 0.47, 0.3, 0.06]] as const) rub(x, y, a, b, '#e2d6ea', 0.75);          // over the top of it, where whoever comes in sees it
};
/** What age has done, as something to multiply by: AS_IS leaves a thing as it is, darker darkens it and lighter fades it. Three walls one above the other, then the floor round the hatch. */
const AS_IS = '#bcbcbc', AGE = { w: 1024, h: 1280, wall: 320 };
const age: Draw = (g, w, h) => {
  g.fillStyle = AS_IS; g.fillRect(0, 0, w, h); const dice = own(71), H = AGE.wall;
  const blot = (x: number, y: number, a: number, b: number, c: string, dense: number) => { g.save(); g.translate(x, y); g.scale(a, b); const f = g.createRadialGradient(0, 0, 0, 0, 0, 1); f.addColorStop(0, c); f.addColorStop(0.55, c); f.addColorStop(1, `${c}00`); g.globalAlpha = dense; g.fillStyle = f; g.fillRect(-1, -1, 2, 2); g.restore(); };
  /** An edge that has come away from the wall: it catches the light, and lays a soft shadow on the next length. */
  const curl = (x: number, y: number, long: number) => { for (const [s, wide, c, dense] of [[1, 8, '#3a2822', 0.42], [-1, 3, '#ffeed6', 0.3]] as const) { g.save(); g.beginPath(); g.rect(s > 0 ? x : x - wide, 0, wide, H); g.clip(); blot(x, y + long / 2, wide, long / 2, c, dense); g.restore(); } };
  for (let wall = 0; wall < 3; wall++) {
    g.save(); g.beginPath(); g.rect(0, wall * H, w, H); g.clip(); g.translate(0, wall * H);
    // It was hung in lengths, and no two have faded alike
    for (let i = 0; i < 12; i++) { const x = i * w / 12, tone = dice(); g.globalAlpha = Math.abs(tone - 0.5) * 0.42; g.fillStyle = tone < 0.5 ? '#54382c' : '#ffeed6'; g.fillRect(x, 0, w / 12, H); g.globalAlpha = 0.16 * dice(); g.fillStyle = '#ffeed6'; g.fillRect(x + w / 24, 0, w / 24, H); if (dice() < 0.6) curl(x, dice() * H * 0.4, H * (0.4 + dice() * 0.6)); }
    // Hands and backs along the foot of it, damp from above, and pale where it has been rubbed or has caught the light
    for (let i = 0; i < 14; i++) blot(dice() * w, H, 60 + dice() * 90, 34 + dice() * 46, '#5c4034', 0.17);
    for (let i = 0; i < 4; i++) { const x = (i + 0.2 + dice() * 0.6) * w / 4, a = 34 + dice() * 46, b = 80 + dice() * 90; blot(x, 0, a, b, '#6a4c3a', 0.42); g.globalAlpha = 0.13; g.strokeStyle = '#3c281e'; g.lineWidth = 7; g.beginPath(); g.ellipse(x, 0, a * 0.82, b * 0.84, 0, 0.1, Math.PI - 0.1); g.stroke(); }
    for (let i = 0; i < 5; i++) blot((i + dice()) * w / 5, H * (0.35 + dice() * 0.4), 34 + dice() * 60, 30 + dice() * 60, '#fff0dc', 0.5 + dice() * 0.25);
    g.restore();
  }
  // Round the hatch the boards are darker, along its edges there is light coming up, and it is itself a little brighter
  const m = h - 160, half = 94; blot(160, m, 158, 158, '#5a5058', 0.75); g.globalAlpha = 1; g.fillStyle = '#c9c2bc'; g.fillRect(160 - half, m - half, half * 2, half * 2);
  g.strokeStyle = '#ff9d52'; for (const [wide, dense] of [[18, 0.12], [9, 0.75]] as const) { g.globalAlpha = dense; g.lineWidth = wide; g.strokeRect(160 - half, m - half, half * 2, half * 2); }
  g.globalAlpha = 0.9; g.strokeStyle = '#1c1210'; g.lineWidth = 3; g.strokeRect(160 - half, m - half, half * 2, half * 2); g.globalAlpha = 1;
};

export function buildScreeningRoom(works: Work[]): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#120a10');
  const kit = makeKit(scene, 24), d = dressing(kit), { paint } = d;
  const { mat, stuff, add, box, cyl, ball, rod, hotspot, texture, sideLamp, pendant, under, inside } = kit;

  const wood = paint('wood', '#4b2d25', { foot: 0.25, worn: 0.5, under: '#84553a' }), rail = paint('wood', '#6f4230', { worn: 0.7, under: '#a9764c' }), walnut = paint('wood', '#7a4a32', { worn: 0.55, under: '#b07c50' }), dark = paint('plain', '#1d181b');
  const lacquer = paint('painted', '#2a1c20', { worn: 0.35, under: '#6a4433', roughness: 0.5 }), brass = paint('brass', '#b08a48'), bright = paint('brass', '#cfa455', { worn: 0.95, roughness: 0.3 }), gilt = paint('brass', '#c4934a', { worn: 0.5, under: '#8a4a34', roughness: 0.42 }), gold = paint('cloth', '#b48b40', { worn: 0.3 });
  const velvet = paint('cloth', '#8f2630', { worn: 0.15, foot: 0.2, roughness: 0.85 }), fold = paint('cloth', '#470f1a', { worn: 0.1, foot: 0.2 }), iron = paint('iron', '#38383d', { worn: 0.55, under: '#8b8378', foot: 0.12 });
  const X = 3.6, Z = 3.4, H = 3.1;
  /** Parts of one thing that is clicked as a whole: built apart, then put in as a handful of pieces. */
  const put = (into: THREE.Object3D, build: (g: THREE.Group) => void) => { const g = new THREE.Group(); build(g); mergeInto(into, g); };
  /** One shape made of several stuffs: `which` says for the middle of each square of it which of them it is. */
  const split = (geo: THREE.BufferGeometry, which: (p: THREE.Vector3) => number, to: readonly (readonly [THREE.Object3D, THREE.Material])[]) => {
    if (!geo.attributes.grain) grained(geo); const p = geo.attributes.position!, all = to.map(() => [] as number[]), m = new THREE.Vector3(), v = new THREE.Vector3(), ix = geo.index!;
    for (let i = 0; i < ix.count; i += 6) { const two = [0, 1, 2, 3, 4, 5].map((k) => ix.getX(i + k)), four = new Set(two); m.set(0, 0, 0); for (const k of four) m.add(v.fromBufferAttribute(p, k)); all[which(m.divideScalar(four.size))]!.push(...two); }
    all.forEach((faces, k) => { if (!faces.length) return; const g = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(geo.attributes)) g.setAttribute(name, a); g.setIndex(faces); add(to[k]![0], g, to[k]![1], 0, 0, 0); });
  };
  /** Moves what the wear on a thing is read from, so that no two of a kind are worn alike. */
  const apart = (geo: THREE.BufferGeometry, by: number) => { const g = (geo.attributes.grain ? geo : grained(geo)).attributes.grain!; for (let i = 0; i < g.count; i++) g.setXY(i, g.getX(i) + by, g.getY(i) + by * 0.7); return geo; };

  const floor = stuff('boards', '#54403c', { under: '#8a6a58', worn: 0.4, relief: 0.7 });
  buildShell(kit, { x: X, z: Z, h: H, wall: mat('#ffffff', { map: texture(512, 512, wallpaper, [12, 5]), roughness: 0.8 }), floor, ceiling: '#443430', trim: wood, hatch: HATCH });

  /** One curtain of a pair (`s`: which), hung from `top` and drawn aside at `tie`. All distances are from the middle of the opening. */
  const drape = (p: THREE.Object3D, s: number, o: { top: number; foot: number; inner: number; outer: number; tie: number; held: number; hem: number; folds: number; deep: number; seed: number }) => {
    const dice = own(o.seed), steps = [0]; for (let i = 0; i < o.folds; i++) steps.push(steps[i]! + (i ? 0.6 + dice() * 0.9 : 1.7)); const all = steps[o.folds]!;          // the one at the edge is the heaviest
    const ridge = (t: number) => { const a = t * all, i = Math.max(0, steps.findIndex((e, k) => k > 0 && a <= e) - 1), w = steps[i + 1]! - steps[i]!; return Math.sin((a - steps[i]!) / w * Math.PI) ** 0.75 * (0.65 + w * 0.3); };
    const tall = o.top - o.foot, high = (o.tie - o.foot) / tall, last = o.outer - 0.03;
    const span = (v: number): [number, number, number] => { const up = Math.max(0, (v - high) / (1 - high)), low = Math.max(0, (high - v) / high), near = Math.exp(-(((v - high) / 0.05) ** 2)); return [v >= high ? mix(o.held, o.inner, 1 - (1 - up) ** 2.3) : mix(o.held, o.hem, low ** 0.55), mix(last - 0.1, o.outer, Math.max(up, low) ** 0.5), 1 - near * 0.45]; };
    split(sheet(o.folds * 7, 22, (u, v) => {
      const t = s > 0 ? u : 1 - u, [a, b, open] = span(v), x = mix(a, b, t), full = Math.min(1.6, (o.outer - o.inner) / (b - a)), low = Math.max(0, 0.12 - v) / 0.12;
      return [s * x, o.foot + v * tall + (v ? 0 : Math.sin(t * 23) * 0.012), o.deep * ridge(t) * (0.6 + full * 0.4) * open + low * low * 0.05 + Math.sin(t * 5 + v * 4) * 0.012];
    }), (m) => { const [a, b] = span((m.y - o.foot) / tall); return ridge(THREE.MathUtils.clamp((m.x * s - a) / (b - a), 0, 1)) < 0.5 ? 1 : 0; }, [[p, velvet], [p, fold]]);
    const y = o.tie, z = o.deep * 1.25; add(p, bent([[s * o.outer, y + 0.1, 0], [s * mix(o.held, o.outer, 0.6), y + 0.02, z], [s * (o.held + 0.03), y - 0.02, z * 0.9], [s * (o.held - 0.02), y, 0.01]], 0.017, 18), gold, 0, 0, 0); tassel(p, s * mix(o.held, o.outer, 0.45), y - 0.01, z + 0.015, 1.2);
  };
  const tassel = (p: THREE.Object3D, x: number, y: number, z: number, size = 1) => { ball(p, 0.022 * size, gilt, x, y, z); d.lathe(p, ([[0.006, -0.15], [0.032, -0.15], [0.026, -0.07], [0.012, -0.045], [0.02, -0.03], [0, -0.012]] as const).map(([a, b]) => [a * size, b * size]), gold, x, y, z, 10); };

  // NORTH: the screen, or the window, in a stepped gilt frame
  const SW = 3.5, SH = 1.96, SY = 1.72;
  const sea = kit.sea(SW, SH, [0, SY, -Z + 0.13], 0, { eye: [0, SY - 0.12, -Z + 3] });
  const screen = hotspot('screening-room:screen', 0, [0, SY, -Z + 0.14]);
  screen.add(new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ visible: false })));
  put(screen, (g) => {
    let out = 0; for (const [wide, deep, m] of [[0.035, 0.03, dark], [0.05, 0.075, gilt], [0.03, 0.05, lacquer], [0.075, 0.13, gilt]] as const) {
      const w = SW / 2 + out, h = SH / 2 + out; for (const s of [-1, 1]) { box(g, wide, h * 2, deep, m, s * (w + wide / 2), 0, deep / 2 - 0.02); box(g, (w + wide) * 2, wide, deep, m, 0, s * (h + wide / 2), deep / 2 - 0.02); } out += wide;
    }
    for (const s of [-1, 1]) for (const t of [-1, 1]) { const x = s * (SW / 2 + 0.115), y = t * (SH / 2 + 0.115); box(g, 0.2, 0.2, 0.15, gilt, x, y, 0.06); box(g, 0.13, 0.13, 0.03, lacquer, x, y, 0.145); cyl(g, 0.045, 0.055, 0.03, bright, x, y, 0.165, 16).rotation.x = Math.PI / 2; }
    for (const s of [-1, 1]) drape(g, s, { top: 1.3, foot: -SY + 0.02, inner: 1.86, outer: 3.4, tie: -0.62, held: 2.72, hem: 2.42, folds: 10, deep: 0.11, seed: 40 + s });
    // The valance: five swags with a fringe, and a tassel where each is caught up
    const N = 5, W = X * 2 / N, top = 1.34, line = (u: number) => 0.09 + 0.23 * Math.sin(Math.PI * u);
    box(g, X * 2, 0.07, 0.3, gilt, 0, 1.345, 0.17); box(g, X * 2, 0.03, 0.34, lacquer, 0, 1.3, 0.17); box(g, X * 2, 0.025, 0.31, gilt, 0, 1.275, 0.17);
    for (let i = 0; i < N; i++) {
      const x = (i + 0.5 - N / 2) * W, hang = (u: number, v: number): P3 => [x + (u - 0.5) * W, top - 0.07 - v * line(u), 0.27 + 0.055 * Math.sin(Math.PI * u) * v + 0.026 * Math.abs(Math.sin(Math.PI * 4 * v)) * Math.sin(Math.PI * u) ** 0.5];
      split(sheet(18, 16, (u, v) => hang(u, 1 - v)), (m) => { const u = (m.x - x) / W + 0.5, v = (top - 0.07 - m.y) / line(u); return Math.abs(Math.sin(Math.PI * 4 * v)) < 0.42 ? 1 : 0; }, [[g, velvet], [g, fold]]);
      add(g, sheet(18, 1, (u, v) => { const [a, b, c] = hang(u, 1); return [a, b + 0.008 - (1 - v) * 0.05, c + 0.012]; }), gold, 0, 0, 0);
    }
    for (let i = 0; i <= N; i++) { const x = THREE.MathUtils.clamp((i - N / 2) * W, -X + 0.06, X - 0.06); add(g, sheet(6, 1, (u, v) => [x + (u - 0.5) * mix(0.17, 0.09, v), top - 0.07 - (1 - v) * (0.2 + Math.abs(u - 0.5) * 0.08), 0.31 + Math.abs(Math.sin(u * Math.PI * 3)) * 0.03]), velvet, 0, 0, 0); tassel(g, x, 1.2, 0.36); }
  });
  {   // a low stage, its front in sunk panels, with footlight shells along the edge
    const g = d.spot(0, 0, -Z + 0.4), front = new THREE.Group(); box(g, 4.5, 0.29, 0.64, lacquer, 0, 0.145, 0); front.position.z = 0.32; g.add(front); panelled(kit, front, { w: 4.56, h: 0.29, n: 9, frame: lacquer, field: paint('painted', '#6b2430', { worn: 0.4, under: '#a5764f' }), bar: 0.036 });
    box(g, 4.7, 0.05, 0.8, rail, 0, 0.32, 0.02); rod(g, [-2.34, 0.318, 0.424], [2.34, 0.318, 0.424], 0.017, gilt); box(g, 4.62, 0.03, 0.04, gilt, 0, 0.02, 0.36);
    for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.62, dome = new THREE.SphereGeometry(0.085, 18, 7, 0, Math.PI, 0, Math.PI / 2), p = dome.attributes.position!; for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getZ(k), p.getX(k)); p.setXYZ(k, p.getX(k) * (1 + 0.07 * Math.cos(a * 12)), p.getY(k), p.getZ(k) * (0.8 + 0.07 * Math.cos(a * 12))); } dome.computeVertexNormals(); add(g, dome, gilt, x, 0.35, 0.31); box(g, 0.2, 0.014, 0.1, gilt, x, 0.352, 0.31); }
    under(0, -Z + 0.42, 4.7, 0.9, 0.7);
  }

  // Four folding seats, bolted down: a cast frame, a bowed back of plywood, velvet in five rolls. The third is worn, and its top pressed down.
  const seats = hotspot('screening-room:seats', 0, [0.87, 0, -1]), plush = paint('cloth', '#7a221f', { worn: 0.15, roughness: 0.8, scale: 3, relief: 1.5 }), bald = mat('#ffffff', { map: texture(512, 1024, nap), roughness: 0.8 }), cord = paint('leather', '#84696a', { roughness: 0.5, worn: 0.3 }), shell = paint('wood', '#452820', { worn: 0.4, under: '#7c5236', roughness: 0.55 }), arm = paint('wood', '#744731', { worn: 0.9, under: '#a9764c', roughness: 0.6 });
  const side = new THREE.Shape(([[-0.16, 0.02], [0.17, 0.02], [0.17, 0.05], [0.075, 0.09], [0.055, 0.2], [0.075, 0.33], [0.15, 0.46], [0.2, 0.6], [-0.17, 0.6], [-0.15, 0.46], [-0.085, 0.33], [-0.055, 0.2], [-0.07, 0.09], [-0.16, 0.05]] as const).map(([a, b]) => new THREE.Vector2(a, b)));
  for (const hole of [[[-0.1, 0.55], [-0.05, 0.55], [-0.02, 0.38], [-0.045, 0.38]], [[-0.022, 0.55], [0.042, 0.55], [0.022, 0.38], [0.004, 0.38]], [[0.07, 0.55], [0.13, 0.55], [0.07, 0.38], [0.046, 0.38]]] as const) side.holes.push(new THREE.Path(hole.map(([a, b]) => new THREE.Vector2(a, b))));
  for (let i = 0; i < 4; i++) {
    const seat = new THREE.Group(), g = new THREE.Group(), third = i === 2, cloth = third ? bald : plush, SAG = third ? 0.022 : 0; seat.position.x = (i - 1.5) * 0.66; seat.userData.part = 'seat'; seats.add(seat); g.rotation.y = Math.PI;      // built facing you, then turned to the screen
    for (const s of i === 3 ? [-1, 1] : [1]) {
      const cast = new THREE.ExtrudeGeometry(side, { depth: 0.03, bevelSize: 0.005, bevelThickness: 0.006, bevelSegments: 1 }); cast.translate(0, 0, -0.015); cast.rotateY(-Math.PI / 2); add(g, cast, iron, s * 0.33, 0, 0);
      box(g, 0.15, 0.028, 0.37, iron, s * 0.33, 0.014, 0); for (const z of [-0.13, 0.13]) for (const e of [-0.05, 0.05]) cyl(g, 0.015, 0.018, 0.016, bright, s * 0.33 + e, 0.035, z, 6);
      add(g, cut([[-0.2, 0.6], [0.19, 0.605], [0.235, 0.588], [0.262, 0.612], [0.245, 0.655], [0.19, 0.664], [0.05, 0.65], [-0.12, 0.652], [-0.2, 0.64]], 0.075, 0.012), arm, s * 0.33, 0, 0); cyl(g, 0.034, 0.034, 0.05, iron, s * 0.31, 0.44, -0.02, 14).rotation.z = Math.PI / 2;
    }
    const back = new THREE.Group(), W = 0.6, HIGH = 0.61; back.position.set(0, 0.41, -0.16); back.rotation.x = -0.17; g.add(back);
    for (const front of [true, false]) {
      const s = front ? 1 : -1, face = sheet(front ? 30 : 16, 14, (u, v) => stuffed(W, HIGH, 0.05, front ? 0.075 : 0.035, front, SAG, (u * 2 - 1) * s, v)), uv = face.attributes.uv!;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, front ? uv.getX(k) : 1 - uv.getX(k), front ? uv.getY(k) / 2 : 1 - uv.getY(k) / 2);      // the cloth goes over the top in one piece
      add(back, face, cloth, 0, 0, 0);
    }
    add(back, bent(round(W, HIGH, 0.05, 0, SAG), 0.011, 36), cord, 0, 0, 0);
    // The wood stops short of the top, so that there is a rim of velvet over it
    add(back, sheet(16, 8, (u, v) => { const [x, y, z] = crown(0.57, 0.5, 0.045, 1 - u * 2, v); return [x, y, z - 0.052 - 0.012 * Math.sin(Math.PI * v)]; }), shell, 0, 0, 0); add(back, bent(round(0.57, 0.5, 0.045, -0.048), 0.01, 44), arm, 0, 0, 0);
    for (const [x, y] of [[-0.2, 0.1], [0.2, 0.1], [0, 0.4]] as const) ball(back, 0.015, bright, x, y, -0.066 + 0.045 * (x / 0.285) ** 2); for (const s of [-1, 1]) box(back, 0.05, 0.16, 0.03, iron, s * 0.29, 0.1, -0.01);
    const pad = new THREE.Group(), seatPad = cushion(0.54, 0.11, 0.42, { puff: 0.025, sag: third ? 0.055 : 0 }), at = seatPad.attributes.position!; pad.position.set(0, 0.45, -0.02); pad.rotation.x = third ? 0.03 : -1.22; g.add(pad);
    for (let k = 0; k < at.count; k++) if (at.getY(k) > 0) seatPad.attributes.uv!.setXY(k, at.getX(k) / 0.56 + 0.5, 0.31 + at.getZ(k) * 1.2); else seatPad.attributes.uv!.setXY(k, 0.03, 0.03);
    add(pad, seatPad, cloth, 0, 0.03, 0.17); box(pad, 0.5, 0.018, 0.37, shell, 0, -0.032, 0.17); rod(pad, [-0.3, -0.015, 0], [0.3, -0.015, 0], 0.013, iron);
    mergeInto(seat, g); if (third) seat.children.find((o) => o instanceof THREE.Mesh && o.material === bald)!.userData.part = 'bald';
    under(0.87 + (i - 1.5) * 0.66, -1, 0.56, 0.4, 0.45);
  }
  {   // and in front of it the boards have gone pale, one board at a time
    const dice = own(5), at: number[] = [], grain: number[] = [], faces: number[] = [], STEP = 0.135; for (let k = -14; k < -9; k++) { const a = 1.2 - 0.1 - dice() * 0.32, b = 1.2 + 0.1 + dice() * 0.32, i = at.length / 3; for (const [x, z] of [[a, k + 1], [b, k + 1], [b, k + 0.1], [a, k + 0.1]] as const) { at.push(x, 0.003, z * STEP); grain.push(z * STEP, x, 0, 0); } faces.push(i, i + 1, i + 2, i, i + 2, i + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('grain', new THREE.Float32BufferAttribute(grain, 4)); g.setIndex(faces); add(d.root, g, paint('boards', '#614b45', { worn: 0.6, under: '#7d685c', relief: 0.7 }), 0, 0, 0).castShadow = false;
  }

  const trap = hotspot('screening-room:hatch', 0, [HATCH[0], 0, HATCH[1]]); buildHatch(kit, trap, { x: X, z: Z, floor }, '#ff9a45');
  {   // and a ring to lift it by, let into the boards
    const lid = trap.children.find((o) => o.userData.part === 'hatch')!, ring = add(lid, new THREE.TorusGeometry(0.052, 0.009, 8, 28), brass, 0.02, 0.012, 0.82); ring.rotation.x = Math.PI / 2; ring.castShadow = false; box(lid, 0.15, 0.004, 0.15, dark, 0.02, 0.003, 0.82).castShadow = false; box(lid, 0.05, 0.016, 0.022, brass, 0.02, 0.012, 0.768).castShadow = false;
  }

  const spot = hotspot('screening-room:keeper', 0, [-1.74, 0, -1.9], 0.45);
  spot.scale.setScalar(0.92);
  const keeper = buildTwentyFour(kit, spot);

  // EAST: the film cabinet, one can apart from the rest, and a bench for winding
  const cabinet = hotspot('screening-room:cabinet', 1, [X - 0.24, 0, 0.35], -Math.PI / 2), COLS = 5, ROWS = 4, CW = 0.44, CH = 0.42, BASE = 0.1;
  const steel = paint('iron', '#566a69', { worn: 0.6, under: '#8f8d80', foot: 0.2 }), lip = paint('iron', '#6e827e', { worn: 0.8, under: '#a5a294' }), strap = paint('leather', '#74452a', { worn: 0.2 }), tag = paint('plain', '#d9cda8');
  const tins = [paint('iron', '#a3a498', { metalness: 0.45, roughness: 0.4, worn: 0.35, under: '#7d5f45', relief: 0.5 }), paint('iron', '#87867c', { metalness: 0.4, roughness: 0.5, worn: 0.75, under: '#74503a', relief: 0.5 }), paint('iron', '#7d7258', { metalness: 0.25, roughness: 0.6, worn: 0.6, under: '#5f4632', relief: 0.5 })];
  /** A film can on its back, `r` across and `deep` thick, with the rings that are pressed into its lid. */
  const canister = (r: number, deep: number, seg = 26) => new THREE.LatheGeometry(([[0, 0], [r, 0], [r, deep * 0.5], [r + 0.006, deep * 0.52], [r + 0.006, deep], [r - 0.014, deep + 0.006], [r - 0.026, deep - 0.006], [r * 0.7, deep - 0.006], [r * 0.64, deep + 0.004], [r * 0.56, deep - 0.006], [r * 0.24, deep - 0.006], [r * 0.2, deep + 0.004], [0, deep + 0.004]] as const).map(([a, b]) => new THREE.Vector2(a, b)), seg);
  put(cabinet, (g) => {
    const w = COLS * CW, h = ROWS * CH, dice = own(9); box(g, w + 0.06, h + 0.04, 0.03, dark, 0, h / 2 + BASE, -0.2);
    for (let c = 0; c <= COLS; c++) box(g, c % COLS ? 0.03 : 0.05, h + 0.04, c % COLS ? 0.4 : 0.44, steel, (c - COLS / 2) * CW + (c === 0 ? -0.01 : c === COLS ? 0.01 : 0), h / 2 + BASE, 0);
    for (let r = 0; r <= ROWS; r++) { box(g, w, 0.03, 0.4, steel, 0, r * CH + BASE, 0); if (r < ROWS) box(g, w - 0.02, 0.05, 0.018, lip, 0, r * CH + BASE + 0.012, 0.206); }
    box(g, w + 0.2, 0.05, 0.47, steel, 0, h + BASE + 0.012, 0); box(g, w + 0.13, 0.03, 0.45, lip, 0, h + BASE - 0.026, 0.005); box(g, w + 0.14, 0.05, 0.45, steel, 0, BASE - 0.012, 0);
    for (const x of [-w / 2 + 0.04, 0, w / 2 - 0.04]) for (const z of [-0.15, 0.16]) d.lathe(g, [[0, 0], [0.032, 0], [0.05, 0.022], [0.044, 0.05], [0.026, 0.07], [0.04, 0.085], [0, 0.085]], iron, x, 0, z, 14);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) ball(g, 0.011, lip, s * (w / 2 + 0.012), BASE + 0.08 + i * (h - 0.12) / 8, 0.222);
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
      const x = (c + 0.5 - COLS / 2) * CW, y = (r + 0.5) * CH + BASE + 0.008, R = [0.166, 0.166, 0.158, 0.15][Math.floor(dice() * 4)]!, deep = 0.06 + dice() * 0.03, bed = y - CH / 2 + 0.022 + R;
      const can = add(g, apart(canister(R, deep), dice() * 9), tins[dice() < 0.5 ? 0 : dice() < 0.6 ? 1 : 2]!, x + (dice() - 0.5) * 0.03, bed, 0.14 - deep); can.rotation.set(Math.PI / 2 - 0.03, 0, 0);
      // The straps came later than the cabinet: over the lid, through a buckle, and a tongue left hanging
      const T = CH / 2 - 0.02, f = 0.158, line = [[0.06, T], [f, T * 0.68], [f, -T * 0.72], [0.125, -T]] as const, off = 0.009; add(g, cut([...line.map(([a, b]) => [a + off, b] as const), ...[...line].reverse().map(([a, b]) => [a, b] as const)], 0.046, 0.002), strap, x, y, 0);
      const by = y - 0.03 + (dice() - 0.5) * 0.06; for (const s of [-1, 1]) { box(g, 0.012, 0.062, 0.012, brass, x + s * 0.03, by, f + 0.013); box(g, 0.07, 0.012, 0.012, brass, x, by + s * 0.028, f + 0.013); } box(g, 0.036, 0.085, 0.007, strap, x + 0.004, by - 0.055, f + 0.02).rotation.set(-0.12, 0, (dice() - 0.5) * 0.24);
      box(g, 0.2, 0.066, 0.008, brass, x, r * CH + BASE + 0.012, 0.217); box(g, 0.175, 0.045, 0.006, tag, x, r * CH + BASE + 0.012, 0.222);
    }
  });
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { const bay = new THREE.Group(); bay.position.set(X - 0.24, (r + 0.5) * CH + BASE, 0.35 + (c + 0.5 - COLS / 2) * CW); bay.rotation.y = -Math.PI / 2; inside(bay, CW - 0.035, CH - 0.035, 0.36, 0.7); }
  under(X - 0.24, 0.35, 0.46, COLS * CW, 0.75);
  const lone = hotspot('screening-room:can', 1, [X - 0.24, ROWS * CH + 0.13, -0.15], -Math.PI / 2 + 0.22), shiny = paint('iron', '#b9b4a2', { metalness: 0.4, roughness: 0.4, worn: 0.3, under: '#8d8571' });
  put(lone, (g) => { const can = add(g, canister(0.2, 0.09, 44), shiny, 0, 0.198, -0.07); can.rotation.x = Math.PI / 2 - 0.24; for (const s of [-1, 1]) box(g, 0.05, 0.02, 0.09, wood, s * 0.09, 0.011, 0.045); });
  const bench = d.spot(X - 0.36, 0, 2.3, -Math.PI / 2), tin = tins[0]!, film = paint('plain', '#1d1517', { roughness: 0.3 });
  box(bench, 1.4, 0.055, 0.62, rail, 0, 0.822, 0); box(bench, 1.3, 0.13, 0.54, wood, 0, 0.735, 0); for (const x of [-0.3, 0.3]) { box(bench, 0.52, 0.09, 0.02, walnut, x, 0.735, 0.276); ball(bench, 0.018, bright, x, 0.735, 0.296); }
  for (const x of [-0.6, 0.6]) { for (const z of [-0.24, 0.24]) box(bench, 0.07, 0.8, 0.07, wood, x, 0.4, z); box(bench, 0.045, 0.06, 0.44, wood, x, 0.2, 0); } box(bench, 1.2, 0.05, 0.05, wood, 0, 0.2, 0); under(X - 0.36, 2.3, 0.62, 1.35, 0.7);
  box(bench, 0.34, 0.03, 0.26, iron, 0, 0.862, 0.08); box(bench, 0.28, 0.016, 0.2, kit.glow({ color: '#6f6446', emissive: '#ffd98a', emissiveIntensity: 0.62 }), 0, 0.874, 0.08).castShadow = false;
  const turning = new THREE.Group(); turning.position.copy(bench.position); turning.rotation.copy(bench.rotation); scene.add(turning);
  const winders = [-0.42, 0.42].map((x) => {
    add(bench, cut([[-0.1, 0], [0.13, 0], [0.13, 0.03], [0.05, 0.07], [0.03, 0.2], [0.035, 0.36], [0.0, 0.39], [-0.035, 0.36], [-0.03, 0.2], [-0.06, 0.07], [-0.1, 0.03]], 0.05), iron, x, 0.85, -0.015); box(bench, 0.17, 0.022, 0.24, iron, x, 0.86, 0);
    const g = new THREE.Group(), plate = new THREE.Shape(); g.position.set(x, 1.2, 0.09); turning.add(g); plate.absarc(0, 0, 0.23, 0, Math.PI * 2, false);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + x, hole = new THREE.Path(); hole.absarc(Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0.07, 0, Math.PI * 2, true); plate.holes.push(hole); }
    put(g, (p) => {
      add(p, apart(new THREE.ExtrudeGeometry(plate, { depth: 0.01, bevelEnabled: false, curveSegments: 20 }), x * 7), tin, 0, 0, 0.024); for (const [at, thick, m] of [[0.226, 0.013, iron], [0.206, 0.0045, tin], [0.046, 0.006, iron]] as const) add(p, new THREE.TorusGeometry(at, thick, 5, 32), m, 0, 0, 0.034); add(p, new THREE.CircleGeometry(0.23, 36), tin, 0, 0, -0.024);
      const r = x < 0 ? 0.19 : 0.1; cyl(p, r, r, 0.04, film, 0, 0, 0, 32).rotation.x = Math.PI / 2; cyl(p, 0.036, 0.04, 0.05, brass, 0, 0, 0.05, 16).rotation.x = Math.PI / 2; rod(p, [0, 0, 0.075], [x < 0 ? -0.1 : 0.1, -0.11, 0.075], 0.011, iron); cyl(p, 0.017, 0.021, 0.075, arm, x < 0 ? -0.1 : 0.1, -0.11, 0.115, 12).rotation.x = Math.PI / 2;
    });
    return g;
  });
  add(bench, bent([[-0.42, 1.01, 0], [-0.25, 0.94, 0], [-0.08, 0.89, 0], [0.1, 0.89, 0], [0.27, 0.97, 0], [0.42, 1.1, 0]], 0.0045, 36), film, 0, 0, 0.09).scale.z = 4;                      // a strip of film, slack, over the light
  { const loupe = new THREE.Group(); loupe.position.set(0.2, 0.85, -0.12); bench.add(loupe); cyl(loupe, 0.05, 0.06, 0.02, iron, 0, 0.01, 0, 18); add(loupe, bent([[0, 0.01, 0], [0.02, 0.2, -0.01], [-0.06, 0.3, 0.06], [-0.16, 0.25, 0.18]], 0.008, 22), brass, 0, 0, 0); const o = add(loupe, new THREE.TorusGeometry(0.052, 0.01, 7, 24), brass, -0.18, 0.225, 0.22); o.rotation.x = 1.25; }

  // SOUTH: the door behind its curtain, and the box of stubs
  buildDoor(kit, hotspot('screening-room:door', 2, [0.5, 0, Z - 0.06], Math.PI), '#742a26', rail);
  const hung = d.spot(0.5, 0, Z - 0.24, Math.PI);
  rod(hung, [-1.27, 2.5, 0], [1.27, 2.5, 0], 0.024, brass); for (const s of [-1, 1]) { d.lathe(hung, [[0, 0], [0.03, 0], [0.026, 0.02], [0.046, 0.05], [0.03, 0.085], [0, 0.1]], bright, s * 1.27, 2.5, 0, 16).rotation.z = -s * Math.PI / 2; rod(hung, [s * 1.18, 2.5, 0], [s * 1.18, 2.52, -0.22], 0.016, brass); drape(hung, s, { top: 2.46, foot: 0.02, inner: 0.6, outer: 1.2, tie: 1.12, held: 0.86, hem: 0.7, folds: 6, deep: 0.075, seed: 60 + s }); for (let i = 0; i < 6; i++) add(hung, new THREE.TorusGeometry(0.036, 0.007, 6, 16), brass, s * (0.64 + i * 0.105), 2.49, 0).rotation.y = Math.PI / 2; }
  {   // the ticket stand: a panelled counter with a grille behind it
    const g = d.spot(-1.35, 0, Z - 0.4, Math.PI), front = new THREE.Group(), felt = paint('cloth', '#7a2026', { worn: 0.3 }), slat = paint('wood', '#7a4a32', { worn: 0.2, under: '#93603e' }); box(g, 0.94, 0.88, 0.46, wood, 0, 0.5, 0); front.position.set(0, 0.09, 0.23); g.add(front); panelled(kit, front, { w: 0.96, h: 0.82, n: 3, frame: slat, field: felt, bar: 0.07 }); box(g, 1.04, 0.09, 0.54, lacquer, 0, 0.045, 0); box(g, 1.0, 0.03, 0.5, walnut, 0, 0.105, 0);
    for (const s of [-1, 1]) { cyl(g, 0.034, 0.034, 0.8, walnut, s * 0.485, 0.51, 0.235, 12); for (const y of [0.13, 0.89]) cyl(g, 0.045, 0.045, 0.035, gilt, s * 0.485, y, 0.235, 14); }
    box(g, 1.04, 0.03, 0.54, walnut, 0, 0.945, 0); box(g, 1.1, 0.045, 0.62, rail, 0, 0.98, 0); rod(g, [-0.55, 0.98, 0.312], [0.55, 0.98, 0.312], 0.012, bright);
    const arch = (r: number): P3[] => Array.from({ length: 15 }, (_, i) => { const a = Math.PI * (1 - i / 14); return [Math.cos(a) * r, 1.3 + Math.sin(a) * r * 0.62, -0.24]; });
    for (const [r, t] of [[0.48, 0.028], [0.41, 0.012]] as const) { add(g, bent(arch(r), t, 36), t > 0.02 ? walnut : gilt, 0, 0, 0); for (const s of [-1, 1]) rod(g, [s * r, 1.0, -0.24], [s * r, 1.31, -0.24], t, t > 0.02 ? walnut : gilt); }
    for (let i = -3; i <= 3; i++) { const x = i * 0.1; rod(g, [x, 1.13, -0.24], [x, 1.3 + Math.sqrt(Math.max(0, 0.41 ** 2 - x * x)) * 0.62, -0.24], 0.0085, brass); } rod(g, [-0.41, 1.13, -0.24], [0.41, 1.13, -0.24], 0.011, brass); rod(g, [-0.41, 1.33, -0.24], [0.41, 1.33, -0.24], 0.0085, brass);
    under(-1.35, Z - 0.4, 1.02, 0.52, 0.7);
  }
  const tickets = hotspot('screening-room:tickets', 2, [-1.35, 1.005, Z - 0.42], Math.PI + 0.12), stubs = ['#e6b04e', '#ded3ae', '#d07a42'];
  put(tickets, (g) => {
    for (const s of [-1, 1]) { box(g, 0.46, 0.17, 0.022, walnut, 0, 0.085, s * 0.14); box(g, 0.022, 0.17, 0.3, walnut, s * 0.22, 0.085, 0); box(g, 0.47, 0.018, 0.03, rail, 0, 0.172, s * 0.14); box(g, 0.03, 0.018, 0.3, rail, s * 0.22, 0.172, 0); for (const y of [0.03, 0.14]) box(g, 0.05, 0.03, 0.006, brass, s * 0.205, y, 0.154); } box(g, 0.44, 0.02, 0.28, wood, 0, 0.01, 0);
    const paper = paint('plain', '#dcae62'), P = 0.11; add(g, new THREE.LatheGeometry([[0.028, -0.027], [P, -0.027], [P, 0.027], [0.028, 0.027], [0.028, -0.027]].map(([a, b]) => new THREE.Vector2(a, b)), 30), paper, 0.4, P + 0.003, 0).rotation.x = Math.PI / 2; for (const r of [0.05, 0.075]) add(g, new THREE.TorusGeometry(r, 0.003, 5, 26), wood, 0.4, P + 0.003, 0.028);
    for (let i = 0; i < 4; i++) box(g, 0.05, 0.004, 0.076, paper, 0.4, 0.007, 0.04 + i * 0.081);                                       // and off the end of it, a strip still to be torn
  });
  {
    const torn = new THREE.ExtrudeGeometry(new THREE.Shape(([[-0.045, -0.026], [0.03, -0.026], [0.05, 0.026], [-0.045, 0.026]] as const).map(([a, b]) => new THREE.Vector2(a, b))), { depth: 0.003, bevelEnabled: false }), dice = own(33), all = new THREE.InstancedMesh(grained(torn), mat('#ffffff'), 60), o = new THREE.Object3D(); o.rotation.order = 'YXZ';        // every one of them torn at the same slant
    for (let i = 0; i < 60; i++) { o.position.set((dice() - 0.5) * 0.34, 0.165 + dice() * 0.05, (dice() - 0.5) * 0.17); o.rotation.set(-Math.PI / 2 + (dice() - 0.5) * 0.8, dice() * 6.3, (dice() - 0.5) * 0.4); o.updateMatrix(); all.setMatrixAt(i, o.matrix); all.setColorAt(i, new THREE.Color(stubs[i % 3]!).multiplyScalar(0.7 + dice() * 0.35)); } all.receiveShadow = true; tickets.add(all);
  }

  // The rest of the house: panelling, a red carpet, two wall lamps, a rope nobody has to queue behind
  d.wainscot(X, Z, 0.92, '#5a2a2d', '#6b4232'); d.plant(2.14, 0, Z - 0.4, 1.05, '#7d5c2c', '#4b7050'); under(2.14, Z - 0.4, 0.34, 0.34);
  { const g = d.spot(0.5, 0, 1.72); add(g, new THREE.PlaneGeometry(1.12, 2.5), mat('#ffffff', { roughness: 1, map: texture(512, 1024, runner) }), 0, 0.017, 0).rotation.x = -Math.PI / 2; box(g, 1.15, 0.014, 2.54, paint('cloth', '#35101a'), 0, 0.007, 0); box(g, 1.18, 0.018, 0.035, brass, 0, 0.011, -1.27); }
  for (const x of [2.15, -2.6]) {   // a fan of fluted glass on a stepped plate
    const g = d.spot(x, 1.72, Z - 0.03, Math.PI); for (const [w, h, z] of [[0.13, 0.34, 0.012], [0.09, 0.28, 0.026], [0.05, 0.22, 0.04]] as const) box(g, w, h, 0.02, brass, 0, -0.02, z); d.lathe(g, [[0, -0.1], [0.012, -0.09], [0.02, -0.06], [0.05, -0.02], [0.058, 0.0], [0, 0.0]], bright, 0, 0, 0.085, 18);
    add(g, sheet(40, 5, (u, v) => { const a = Math.PI * u, flute = Math.abs(Math.sin(a * 5)), r = (0.045 + 0.105 * v ** 0.8) * (0.93 + 0.1 * flute); return [-Math.cos(a) * r, v * 0.2 + v * v * 0.028 * flute, 0.03 + Math.sin(a) * r * 0.75]; }), kit.glow({ color: '#7a5a38', emissive: '#ffae58', emissiveIntensity: 0.72 }), 0, 0.0, 0).castShadow = false;
    const l = new THREE.PointLight('#ffae5e', 2.5, 3.6, 1.6); l.position.set(x, 2.02, Z - 0.3); scene.add(l);
  }
  const rope = paint('cloth', '#962a2c', { worn: 0.2 }), twist = paint('cloth', '#5e181c', { worn: 0.2 });
  for (const z of [-0.9, 0.5, 1.9]) { const g = d.spot(-2.3, 0, z); d.lathe(g, [[0, 0], [0.155, 0], [0.16, 0.012], [0.15, 0.02], [0, 0.02]], dark, 0, 0, 0, 30); d.lathe(g, [[0.148, 0.018], [0.13, 0.045], [0.07, 0.066], [0.03, 0.08], [0.022, 0.12], [0.022, 0.72], [0.034, 0.735], [0.034, 0.755], [0.024, 0.765], [0.024, 0.83], [0.036, 0.845], [0.02, 0.862], [0, 0.862]], brass, 0, 0, 0, 24); ball(g, 0.038, bright, 0, 0.892, 0); add(g, new THREE.TorusGeometry(0.036, 0.007, 6, 18), bright, 0, 0.8, 0).rotation.x = Math.PI / 2; under(-2.3, z, 0.2, 0.2, 0.55); }
  for (const z of [-0.9, 0.5]) { const hang = (k: number): P3 => [0, 0.8 - Math.sin(Math.PI * k) * 0.23, z + 0.05 + k * 1.3], g = d.spot(-2.3, 0, 0); for (const [m, turn] of [[rope, 0], [twist, Math.PI]] as const) add(g, bent(Array.from({ length: 57 }, (_, i) => { const [, y, at] = hang(i / 56), a = i * 0.75 + turn; return [Math.cos(a) * 0.012, y + Math.sin(a) * 0.012, at] as P3; }), 0.017, 90), m, 0, 0, 0); for (const k of [0.015, 0.985]) { const [, y, at] = hang(k); const s = k < 0.5 ? 1 : -1; cyl(g, 0.031, 0.031, 0.06, bright, 0, y, at, 14).rotation.x = Math.PI / 2 + s * 0.45; add(g, bent([[0, y, at], [0, y + 0.028, at - s * 0.045], [0, 0.812, at - s * 0.058], [0, 0.79, at - s * 0.04]], 0.009, 8), bright, 0, 0, 0); } }

  // WEST: up to five, side by side round the middle however many there are, each in a deep frame with its own lamp
  const tube = kit.glow({ color: '#8a7550', emissive: '#ffd08a', emissiveIntensity: 1 });
  works.filter((w) => w.featured).slice(0, FRAMES).forEach((w, i, all) => {
    const g = hotspot(`work:${w.id}`, 3, [-X + 0.09, 1.62, GAP * ((all.length - 1) / 2 - i) + SHIFT], Math.PI / 2);
    cover(kit, g, w, { w: 0.72, h: 1.07 }, papers[i]!, dark);
    put(g, (p) => {
      let out = 0; for (const [wide, deep, m] of [[0.022, 0.035, bright], [0.026, 0.06, lacquer], [0.04, 0.095, gilt]] as const) { const a = 0.36 + out, b = 0.535 + out; for (const s of [-1, 1]) { box(p, wide, b * 2, deep, m, s * (a + wide / 2), 0, deep / 2 - 0.02); box(p, (a + wide) * 2, wide, deep, m, 0, s * (b + wide / 2), deep / 2 - 0.02); } out += wide; }
      for (const s of [-1, 1]) for (const t of [-1, 1]) { box(p, 0.078, 0.078, 0.1, gilt, s * 0.422, t * 0.597, 0.035); ball(p, 0.018, bright, s * 0.422, t * 0.597, 0.087); }
      add(p, bent([[0, 0.62, 0.0], [0, 0.69, 0.05], [0, 0.7, 0.13]], 0.009, 12), brass, 0, 0, 0); const hood = add(p, new THREE.CylinderGeometry(0.03, 0.03, 0.34, 14, 1, false, -Math.PI / 2, Math.PI), brass, 0, 0.69, 0.14); hood.rotation.set(-0.5, 0, Math.PI / 2, 'YXZ'); rod(p, [-0.155, 0.662, 0.156], [0.155, 0.662, 0.156], 0.014, tube).castShadow = false;
    });
  });
  // and under them the chest where the rest are kept flat, its drawers latched and its top edged. One has slid out again on its own
  const chest = hotspot('screening-room:chest', 3, [-X + 0.3, 0, SHIFT], Math.PI / 2), CHEST = 3.6, ACROSS = 3, DOWN = 4;
  put(chest, (g) => {
    box(g, CHEST, 0.62, 0.38, wood, 0, 0.37, -0.01); box(g, CHEST - 0.06, 0.07, 0.38, lacquer, 0, 0.035, 0); box(g, CHEST + 0.08, 0.04, 0.46, rail, 0, 0.7, 0.01); box(g, CHEST + 0.03, 0.022, 0.42, walnut, 0, 0.67, 0.005);
    const veneer = (['#7a4a32', '#835137', '#70432e'] as const).map((c) => paint('wood', c, { worn: 0.35, under: '#9c6844' })), dice = own(17);
    for (let c = 0; c < ACROSS; c++) for (let r = 0; r < DOWN; r++) {
      const w = CHEST / ACROSS, x = (c + 0.5 - ACROSS / 2) * w, y = 0.145 + r * 0.147, out = c === 2 && r === 2 ? 0.055 : (dice() - 0.5) * 0.006; box(g, w - 0.06, 0.124, 0.03, veneer[Math.floor(dice() * 3)]!, x, y, 0.198 + out); if (out > 0.03) box(g, w - 0.1, 0.1, out, dark, x, y, 0.19 + out / 2);
      for (const s of [-0.3, 0.3]) { box(g, 0.15, 0.052, 0.008, brass, x + s, y + 0.004, 0.217 + out); const cup = add(g, new THREE.SphereGeometry(0.056, 14, 5, 0, Math.PI, 0, Math.PI / 2), bright, x + s, y - 0.014, 0.217 + out); cup.scale.set(1.05, 0.62, 0.5); } box(g, 0.05, 0.036, 0.012, brass, x, y + 0.03, 0.218 + out); ball(g, 0.011, bright, x, y + 0.03, 0.228 + out);
    }
    for (let i = 0; i <= ACROSS; i++) { const x = (i / ACROSS - 0.5) * (CHEST - 0.03); box(g, 0.05, 0.6, 0.026, wood, x, 0.37, 0.196); d.lathe(g, [[0, 0], [0.014, 0], [0.008, 0.014], [0.012, 0.035], [0, 0.045]], brass, x, 0.718, 0.205, 10); } rod(g, [-CHEST / 2, 0.768, 0.205], [CHEST / 2, 0.768, 0.205], 0.011, bright);
  });
  under(-X + 0.3, SHIFT, 0.42, CHEST, 0.75);
  d.done();
  {   // Age lies over the paper and the boards, and the blue of the room over the screen: one sheet of glass in pieces, that only multiplies what is behind it
    const at: number[] = [], uv: number[] = [], tone: number[] = [], faces: number[] = [], [LOW, HIGH] = [0.93, H - 0.01];
    const pane = (corners: readonly P3[], [u0, v0, u1, v1]: readonly [number, number, number, number], top: P3 = [1, 1, 1], foot: P3 = top) => { const i = at.length / 3; at.push(...corners.flat()); uv.push(u0, v0, u1, v0, u1, v1, u0, v1); for (const c of [foot, foot, top, top]) tone.push(...c, 1); faces.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const strip = (k: number) => [0, 1 - (k + 1) * AGE.wall / AGE.h, 1, 1 - k * AGE.wall / AGE.h] as const, e = 0.007;
    pane([[X, LOW, Z - e], [-X, LOW, Z - e], [-X, HIGH, Z - e], [X, HIGH, Z - e]], strip(0)); pane([[X - e, LOW, -Z], [X - e, LOW, Z], [X - e, HIGH, Z], [X - e, HIGH, -Z]], strip(1)); pane([[-X + e, LOW, Z], [-X + e, LOW, -Z], [-X + e, HIGH, -Z], [-X + e, HIGH, Z]], strip(2)); pane([[-X, LOW, -Z + e], [X, LOW, -Z + e], [X, HIGH, -Z + e], [-X, HIGH, -Z + e]], strip(1));
    const [hx, hz] = HATCH, r = 0.8; pane([[hx - r, 0.009, hz + r], [hx + r, 0.009, hz + r], [hx + r, 0.009, hz - r], [hx - r, 0.009, hz - r]], [0, 0, 320 / AGE.w, 320 / AGE.h]);
    const z = -Z + 0.134, sky = SY - 0.17, plain = [0.6, 0.1, 0.6, 0.1] as const, [high, line, deep]: P3[] = [[0.25, 0.47, 0.95], [0.38, 0.63, 1.05], [0.5, 0.82, 1.1]];
    for (const [y0, y1, a, b] of [[SY - SH / 2, sky, line, deep], [sky, SY + SH / 2, high, line]] as const) pane([[-SW / 2, y0, z], [SW / 2, y0, z], [SW / 2, y1, z], [-SW / 2, y1, z]], plain, a, b);
    const g = new THREE.BufferGeometry(); for (const [name, n, a] of [['position', 3, at], ['normal', 3, at], ['uv', 2, uv], ['color', 4, tone]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n)); g.setIndex(faces);
    const glass = new THREE.Mesh(g, kit.glint({ color: new THREE.Color(2, 2, 2), map: texture(AGE.w, AGE.h, age), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); glass.raycast = () => {}; scene.add(glass);
  }

  // light: it is the screen's. The lamps only keep what is far from it from going out
  scene.add(new THREE.HemisphereLight('#948a8c', '#4a2826', 0.95));
  const swing = pendant([0, H, 1.45], '#5c1f2c', 4.8);
  scene.traverse((o) => { if (o instanceof THREE.PointLight && o.userData.part === 'moving') { o.position.y -= 0.07; o.shadow.radius = 22; } });      // it hangs a little below its shade, or the shade would cut the curtains in two
  sideLamp('west', hotspot('screening-room:redlamp', 3, [-X + 0.05, 2.56, SHIFT], Math.PI / 2), 2.4);
  sideLamp('east', hotspot('screening-room:greenlamp', 1, [X - 0.05, 2.6, -1.5], -Math.PI / 2), 3.4);
  const beam = new THREE.SpotLight('#6fa8e2', 42, 7, 1.05, 0.75, 1.25);
  beam.position.set(0, 2.25, -Z + 0.45); beam.target.position.set(0, 0, 0); beam.userData.part = 'screen'; scene.add(beam, beam.target); kit.still(beam);
  const spill = new THREE.PointLight('#a9b8e2', 7.5, 4.2, 1.3); spill.position.set(0, 1.25, -Z + 1.25); scene.add(spill);                  // what a screen that size gives its own frame and curtains
  const wash = new THREE.SpotLight('#ffe0b0', 9, 7.5, 0.7, 0.9, 1.2);  // picture light on the posters
  wash.position.set(-0.6, 2.95, SHIFT); wash.target.position.set(-X, 1.45, SHIFT); scene.add(wash, wash.target);
  const desk = new THREE.SpotLight('#ffd9a0', 11, 7, 0.75, 0.9, 1.2);     // and one on the cabinet
  desk.position.set(0.9, 2.95, 0.7); desk.target.position.set(X, 0.95, 0.5); scene.add(desk, desk.target);

  for (const h of [screen, ...kit.hotspots.filter((x) => x.userData.talk.startsWith('work:'))]) h.traverse((o) => { o.castShadow = false; });      // flat against a wall, behind the light
  for (const h of [cabinet, chest, tickets, seats]) h.traverse((o) => { if (o instanceof THREE.Mesh && ['brass', 'leather', 'plain'].includes((o.material as THREE.Material).userData.kind) && o.material !== bald) o.castShadow = false; });      // nor do buckles and handles
  kit.dropSmallShadows(); kit.fill('indoors');
  const full = [beam.intensity, spill.intensity] as const;
  return {
    scene, views, hotspots: kit.hotspots,
    update(t, mood) {
      const k = mood.calm ? 0 : 1, light = 1 + (Math.sin(t * 0.7) * 0.05 + Math.sin(t * 1.9 + 1) * 0.03) * k;      // it comes and goes with the waves
      sea.update(t * k, mood.spare); beam.intensity = full[0] * light; spill.intensity = full[1] * light;
      swing(t, mood.calm);
      winders.forEach((g, i) => { g.rotation.z = Math.sin(t * 0.9 + i) * 0.05 * k; });   // slack film, rocking with the floor
      keeper.update(t, mood);
    },
    where: 'indoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
