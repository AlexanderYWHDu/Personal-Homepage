// The contemplation room: green going on black, under the bookshop. A single chair, one candle under glass, and three drawers.
import * as THREE from 'three';
import type { Work } from '../content/types.ts';
import { cover } from './covers.ts';
import { PAPERS } from './papers.ts';
import { abstract, dressing, mergeInto } from './dressing.ts';
import { makeKit, type Draw } from './kit.ts';
import { bent, cushion, cut, own } from './shapes.ts';
import { buildDoor, buildLadder, buildShell } from './shell.ts';
import { grained } from './surface.ts';
import type { Room, View } from './types.ts';
import { buildWhether } from './whether.ts';

const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 2] },
  { name: 'east', yaw: -Math.PI / 2, eye: [-0.5, 1.6, 0] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.15] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [-0.2, 1.6, 0] },
];
const FRAMES = 4, GAP = 0.95, SHEET = { w: 0.78, h: 1.05 };

/** Lines too small to read, and the year at the foot. */
const page = (year: number | undefined): Draw => (g, w, h) => {
  g.fillStyle = '#6f6a5a'; for (let i = 0; i < 6; i++) { g.globalAlpha = 0.42; g.fillRect(48, 486 + i * 19, i === 5 ? 190 : 404 - (i % 3) * 14, 5); }
  g.globalAlpha = 1; g.fillStyle = '#2c4a3c'; g.fillRect(48, h - 76, w - 96, 2);
  if (year) { g.font = '600 34px "Noto Serif SC Variable", SimSun, serif'; g.textBaseline = 'top'; g.fillText(String(year), 48, h - 60); }
};
/** A sheet has room for what comes before the colon. */
const short = (w: Work): Work => ({ ...w, title: { zh: w.title.zh.split(/：|——/)[0]!, en: w.title.en.split(/: | — /)[0]! } });

/** An outline cut out of board, `thick` through, standing up and facing +z. */
const sawn = (shape: THREE.Shape, thick: number) => grained(new THREE.ExtrudeGeometry(shape, { depth: thick, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1, curveSegments: 14 }), 'x');
/** A book as it stands on a shelf, one across and one high, with a round back. */
function spine(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 0.24, 4, 1, 1), p = g.attributes.position!; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setZ(i, 0.12 - 0.016 * (p.getX(i) * 2) ** 2);
  g.computeVertexNormals(); return grained(g, 'y');
}

export function buildContemplation(works: Work[]): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#070c0a');
  const kit = makeKit(scene, 83), d = dressing(kit), { paint, lathe } = d;
  const { rnd, mat, stuff, add, box, cyl, ball, rod, hotspot, texture, strokes, sideLamp, under, inside } = kit;
  const X = 3.6, Z = 3.4, H = 2.7, RAIL = 0.92, dice = own(61), one = <T,>(a: readonly T[]) => a[Math.floor(dice() * a.length)]!;

  const wood = paint('wood', '#6a452e', { foot: 0.2, worn: 0.5 }), deep = paint('wood', '#40291c', { foot: 0.2 }), pale = paint('wood', '#85583a', { worn: 0.6, under: '#a67a50' }), rubbed = paint('wood', '#8a5c38', { worn: 0.9, roughness: 0.45, under: '#a5774c' }), black = paint('plain', '#191613');
  const brass = paint('brass', '#b58a45'), dull = paint('brass', '#8a7040', { worn: 0.15 }), bright = paint('brass', '#d3aa5a', { worn: 0.95, roughness: 0.3 });
  /** Parts of one thing that is clicked as a whole: built apart, then put in as a handful of pieces. */
  const put = (into: THREE.Object3D, build: (g: THREE.Group) => void) => { const g = new THREE.Group(); build(g); mergeInto(into, g); };

  // Soft-edged marks, all of them one thing to draw: soot, rubbed varnish, the dark behind a frame. And the light round a flame, which is another
  const blur = texture(64, 64, (g, w) => { const f = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); for (let i = 0; i <= 8; i++) f.addColorStop(i / 8, `rgba(255,255,255,${(Math.cos(i / 8 * Math.PI) + 1) / 2})`); g.clearRect(0, 0, w, w); g.fillStyle = f; g.fillRect(0, 0, w, w); });
  const soft = { map: blur, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }, smear = kit.glint(soft), halo = kit.glint({ ...soft, blending: THREE.AdditiveBlending });
  const marks = new THREE.Group(), glows = new THREE.Group();
  const dab = (to: THREE.Group, m: THREE.Material, color: string, a: number, w: number, h: number, x: number, y: number, z: number, yaw: number, flat = 0) => {
    const g = new THREE.PlaneGeometry(w, h), c = new THREE.Color(color); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: 4 }, () => [c.r, c.g, c.b, a]).flat(), 4));
    const o = add(to, g, m, x, y, z, yaw); o.rotation.order = 'YXZ'; o.rotation.x = flat; o.castShadow = false;
  };

  // The walls in three heights: panelling, a paper with a stripe that has nearly faded into it, and bare plaster over the rail
  const room = [X, Z, H] as const, floor = stuff('boards', '#5d4130', { under: '#8d6a49', worn: 0.35, relief: 0.6 });
  buildShell(kit, { x: X, z: Z, h: H, wall: stuff('plaster', '#2c4a3b', { under: '#3d5c49', worn: 0.4, stain: '#16241d', relief: 0.6 }), floor, ceiling: '#1d2a23', trim: deep });
  {
    const stripe = paint('cloth', '#43684f', { worn: 0.5, under: '#5d7a58', room }), h = 2.17 - RAIL, N = 14;
    const run = (long: number, x: number, z: number, yaw: number) => { const w = d.spot(x, RAIL + h / 2, z, yaw), step = long / N; for (let i = 0; i < N; i++) for (const [at, wide] of [[0, 0.21], [0.155, 0.022], [-0.155, 0.022]] as const) add(w, new THREE.PlaneGeometry(wide, h), stripe, (i + 0.5 - N / 2) * step + at, 0, 0.006).castShadow = false; };
    run(X * 2, 0, -Z, 0); run(X * 2, 0, Z, Math.PI); run(Z * 2, -X, 0, Math.PI / 2); run(Z * 2, X, 0, -Math.PI / 2);
  }
  kit.plane(X * 2, Z * 2, stuff('boards', '#212c26', { worn: 0.25, under: '#3f4a3a', relief: 0.5, room }), [0, H - 0.004, 0], Math.PI / 2, 0);
  d.wainscot(X, Z, RAIL, '#343c2d', '#5d3d29');

  /** A picture frame: a square outside, a step down, and a thin gilt edge next to what is in it. */
  const frame = (g: THREE.Object3D, x: number, y: number, z: number, w: number, h: number) => {
    for (const s of [-1, 1]) {
      box(g, 0.05, h + 0.09, 0.045, wood, x + s * (w / 2 + 0.02), y, z); box(g, w + 0.09, 0.05, 0.045, wood, x, y + s * (h / 2 + 0.02), z); box(g, 0.022, h + 0.09, 0.02, pale, x + s * (w / 2 + 0.034), y, z + 0.024); box(g, w + 0.09, 0.022, 0.02, pale, x, y + s * (h / 2 + 0.034), z + 0.024);
      box(g, 0.012, h, 0.012, dull, x + s * (w / 2 + 0.002), y, z + 0.021); box(g, w, 0.012, 0.012, dull, x, y + s * (h / 2 + 0.002), z + 0.021);
    }
  };

  {   // the round rug: a circle that stops before it meets itself
    const g = d.spot(0.5, 0, -0.55), pile = (c: string, o = {}) => paint('cloth', c, { worn: 0.6, ...o }), R = 1.5, flat = (geo: THREE.BufferGeometry, m: THREE.Material, y: number) => { const o = add(g, geo, m, 0, y, 0); o.rotation.x = -Math.PI / 2; o.castShadow = false; return o; };
    const field = pile('#24513f', { under: '#5b7350' }), edge = pile('#173227'), gold = pile('#b2925a', { under: '#7d7048' }), wine = pile('#5c2e25', { under: '#7a5a44' });
    cyl(g, R, R + 0.012, 0.012, edge, 0, 0.006, 0, 72).castShadow = false; flat(new THREE.CircleGeometry(R - 0.13, 64), field, 0.0135); flat(new THREE.RingGeometry(1.29, 1.345, 64, 1, 0.4, 5.5), gold, 0.0155); flat(new THREE.RingGeometry(0.93, 0.955, 64), gold, 0.0155); flat(new THREE.CircleGeometry(0.4, 48), edge, 0.015); flat(new THREE.RingGeometry(0.33, 0.35, 40, 1, 0.9, 5.4), gold, 0.0165);
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; for (const [r, m, long, wide] of [[1.12, i % 2 ? wine : gold, 0.1, 0.055], [0.66, edge, i % 2 ? 0.2 : 0.13, 0.05]] as const) { const leaf = new THREE.CircleGeometry(1, 4); leaf.scale(long, wide, 1); leaf.rotateZ(a); leaf.translate(Math.cos(a) * r, Math.sin(a) * r, 0); flat(grained(leaf), m, 0.0155); } }
    for (let i = 0; i < 120; i++) { const a = i / 120 * 6.283; box(g, 0.055, 0.004, 0.018, gold, Math.cos(a) * (R + 0.03), 0.004, Math.sin(a) * (R + 0.03), -a + (dice() - 0.5) * 0.7).castShadow = false; }
  }

  // Books. All of them together are two things to draw: the backs, and what is stamped on them
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at3 = new THREE.Vector3(), size = new THREE.Vector3(), tint = new THREE.Color();
  const rack = (geo: THREE.BufferGeometry, most: number) => {
    const all = new THREE.InstancedMesh(geo, mat('#ffffff'), most); all.count = 0; all.receiveShadow = true;
    return { all, set: (M: THREE.Matrix4, [x, y, z]: readonly number[], turn: number, [w, h, l]: readonly number[], color: string, k = 1) => { all.setMatrixAt(all.count, m4.compose(at3.set(x!, y!, z!), q.setFromEuler(e.set(0, 0, turn)), size.set(w!, h!, l!)).premultiply(M)); all.setColorAt(all.count++, tint.set(color).multiplyScalar(k)); } };
  };
  const SPINES = ['#4a2a20', '#2f4a3c', '#6b5a35', '#22302a', '#7d4a34', '#a89164', '#33313a', '#5b2f28', '#3f5a48'], books = rack(spine(), 640), stamps = rack(grained(new THREE.BoxGeometry(1, 1, 0.006)), 1300); scene.add(books.all, stamps.all);
  interface Bay { x0: number; x1: number; y: number; high: number }
  /** A case with a foot, a cornice and a brass rail to every shelf. Says where there is room in it. */
  const bookcase = (g: THREE.Object3D, { long, tall, rows, bays }: { long: number; tall: number; rows: number; bays: number }, sides: THREE.Material): Bay[] => {
    const step = (tall - 0.15) / rows, out: Bay[] = [], bay = (long - 0.045) / bays;
    box(g, long, tall - 0.04, 0.02, deep, 0, tall / 2, -0.2); box(g, long + 0.03, 0.1, 0.45, sides, 0, 0.05, 0); box(g, long + 0.06, 0.018, 0.47, pale, 0, 0.108, 0); box(g, long + 0.03, 0.04, 0.46, sides, 0, tall - 0.045, 0); box(g, long + 0.09, 0.035, 0.5, pale, 0, tall - 0.008, 0.005);
    for (let i = 0; i <= bays; i++) { const x = (i - bays / 2) * bay; box(g, 0.04, tall - 0.15, 0.4, sides, x, tall / 2 + 0.03, 0); box(g, 0.05, tall - 0.17, 0.02, pale, x, tall / 2 + 0.026, 0.21); }
    for (let r = 0; r < rows; r++) {
      const y = 0.12 + r * step; if (r) box(g, long - 0.04, 0.03, 0.41, sides, 0, y - 0.015, 0); rod(g, [-long / 2, y + 0.05, 0.217], [long / 2, y + 0.05, 0.217], 0.007, dull);
      for (let b = 0; b < bays; b++) { const x = (b + 0.5 - bays / 2) * bay; out.push({ x0: x - bay / 2 + 0.028, x1: x + bay / 2 - 0.028, y, high: step - 0.055 }); }
    }
    return out;
  };
  /** And the dark in it, once it stands where it will stay. */
  const hollow = (g: THREE.Object3D, bays: Bay[]) => { for (const { x0, x1, y, high } of bays) { const hole = new THREE.Group(); hole.position.set((x0 + x1) / 2, y + (high + 0.025) / 2, 0); g.add(hole); inside(hole, x1 - x0 + 0.016, high + 0.025, 0.4, 0.85); } };
  /** Books as people leave them: sets of a height, a few that lean on the rest, some lying down, and room for more. */
  const shelve = (M: THREE.Matrix4, bays: Bay[]) => {
    const volume = (x: number, y: number, z: number, turn: number, w: number, h: number, color: string) => {
      books.set(M, [x, y, z], turn, [w, h, 1], color, 0.8 + dice() * 0.35); const up = (by: number, high: number, c: string, wide = 0.82) => stamps.set(M, [x - Math.sin(turn) * by, y + Math.cos(turn) * by, z + 0.116], turn, [w * wide, high, 1], c);
      const gilt = one(['#b08c4a', '#8a7443', '#c4b486']); if (dice() < 0.62) { up(h * 0.36, 0.008, gilt); up(-h * 0.36, 0.008, gilt); if (dice() < 0.55) up(h * 0.2, h * 0.15, one(['#d0bf92', '#7a2f26', '#20261f', gilt]), 0.74); }
    };
    for (const { x0, x1, y, high } of bays) for (let x = x0; x < x1 - 0.03;) {
      const how = dice();
      if (how < 0.13 && x1 - x > 0.24) { let t = 0; for (let i = 0; i < 2 + dice() * 4 && t < high - 0.07; i++) { const h = 0.028 + dice() * 0.03, w = 0.17 + dice() * 0.05; volume(x + 0.115, y + t + h / 2, 0.03 + dice() * 0.03, Math.PI / 2, h, w, one(SPINES)); t += h; } x += 0.245; continue; }
      const family = one(SPINES), h0 = high * (0.7 + dice() * 0.28), many = 2 + Math.floor(dice() * 7), z = 0.02 + dice() * 0.05;
      for (let i = 0; i < many; i++) { const w = 0.026 + dice() * 0.032, h = h0 * (0.96 + dice() * 0.04); if (x + w > x1) { x = x1; break; } volume(x + w / 2, y + h / 2, z + (dice() - 0.5) * 0.02, 0, w - 0.003, h, dice() < 0.6 ? family : one(SPINES)); x += w; }
      if (dice() < 0.3 && x1 - x > 0.16) { const lean = 0.13 + dice() * 0.1, h = high * 0.8, w = 0.034; volume(x + w / 2 + Math.sin(lean) * h / 2 + 0.004, y + Math.cos(lean) * h / 2 + Math.sin(lean) * w / 2, 0.03, lean, w, h, one(SPINES)); x += Math.sin(lean) * h + w + 0.01 + (dice() < 0.4 ? 0.09 : 0); }
    }
  };
  const tomes = (x: number, z: number, yaw: number, long: number, tall: number, rows: number) => { const g = d.spot(x, 0, z, yaw), bays = bookcase(g, { long, tall, rows, bays: 2 }, wood); g.updateMatrixWorld(true); shelve(g.matrixWorld, bays); hollow(g, bays); under(x, z, long, 0.46, 0.75); };
  /** A book lying on its side: boards, a back, and the pages a little way in. */
  const tome = (p: THREE.Object3D, w: number, h: number, l: number, color: string, x: number, y: number, z: number, yaw: number) => {
    const g = new THREE.Group(), c = paint('cloth', color, { worn: 0.6 }); g.position.set(x, y, z); g.rotation.y = yaw; p.add(g); for (const s of [-1, 1]) box(g, w, 0.007, l, c, 0, s * (h / 2 - 0.0035), 0); box(g, w - 0.018, h - 0.012, l - 0.014, paint('plain', '#b3a37a'), 0, 0, -0.006);
    const back = cyl(g, h / 2, h / 2, w, c, 0, 0, l / 2 - 0.004, 12); back.rotation.z = Math.PI / 2; back.scale.z = 0.5;
  };
  const heap = (x: number, y: number, z: number, n: number, yaw: number, w = 0.32) => { const g = d.spot(x, y, z, yaw); for (let i = 0, t = 0; i < n; i++) { const h = 0.036 + dice() * 0.034; tome(g, w * (0.8 + dice() * 0.2), h, w * 0.72, SPINES[(i * 5 + n) % SPINES.length]!, (dice() - 0.5) * 0.05, t + h / 2, (dice() - 0.5) * 0.04, (dice() - 0.5) * 0.6); t += h; } };

  // NORTH: three drawers side by side in one chest, and a circle somebody nearly finished
  {
    const g = d.spot(-1.0, 0, -2.98), apron = new THREE.Shape(); apron.moveTo(-1.34, 0.36); apron.lineTo(-1.34, 0.2); apron.quadraticCurveTo(-1.2, 0.2, -1.14, 0.26); apron.quadraticCurveTo(-1.06, 0.32, -0.8, 0.32); apron.lineTo(-0.22, 0.32); apron.quadraticCurveTo(-0.12, 0.32, 0, 0.25); apron.quadraticCurveTo(0.12, 0.32, 0.22, 0.32); apron.lineTo(0.8, 0.32); apron.quadraticCurveTo(1.06, 0.32, 1.14, 0.26); apron.quadraticCurveTo(1.2, 0.2, 1.34, 0.2); apron.lineTo(1.34, 0.36);
    box(g, 2.94, 0.045, 0.75, pale, 0, 1.0625, 0.01); box(g, 2.86, 0.03, 0.69, wood, 0, 1.027, 0); box(g, 2.8, 0.64, 0.56, deep, 0, 0.69, -0.05); box(g, 2.9, 0.045, 0.71, wood, 0, 0.375, 0); add(g, sawn(apron, 0.02), wood, 0, 0, 0.3);
    for (const x of [-1.39, -0.46, 0.46, 1.39]) { box(g, 0.05, 0.64, 0.06, wood, x, 0.69, 0.275); if (Math.abs(x) > 1) for (const y of [0.42, 0.98]) box(g, 0.07, 0.05, 0.075, pale, x, y, 0.28); }
    for (const x of [-1.33, 1.33]) for (const z of [-0.27, 0.27]) lathe(g, [[0, 0], [0.026, 0], [0.036, 0.03], [0.02, 0.06], [0.028, 0.09], [0.048, 0.2], [0.036, 0.29], [0.05, 0.31], [0.05, 0.36], [0, 0.36]], deep, x, 0, z, 16);
    under(-1.0, -2.98, 2.8, 0.7, 0.75); heap(-2.2, 1.085, -3.0, 3, 0.15, 0.3);
  }
  /** A card in a brass holder; `ink` presses harder. */
  const label = (text: string, paper: string, ink: number) => mat('#ffffff', { transparent: true, opacity: 0.5, blending: THREE.NoBlending, map: texture(384, 192, (g, w, h) => {
    strokes(paper, [paper, '#cdbb8c'], 14, 90)(g, w, h); g.fillStyle = g.strokeStyle = '#241c16'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = ink;
    g.font = '700 54px "Noto Serif SC Variable", Georgia, serif';
    const lines = text.split('\n'); lines.forEach((line, i) => { const y = h / 2 + (i - (lines.length - 1) / 2) * 62; g.fillText(line, w / 2, y); if (ink) g.strokeText(line, w / 2, y); });
  }) });
  const cream = paint('plain', '#d9cda6'), front = paint('wood', '#5f3b26', { worn: 0.55, under: '#96683f' }), drawer = (talk: string, x: number, out: number, card: THREE.Material, pull: THREE.Material, more?: (g: THREE.Group) => void) => put(hotspot(talk, 0, [-1.0 + x, 0.69, -2.66 + out]), (g) => {
    box(g, 0.86, 0.56, 0.036, wood, 0, 0, 0.006); box(g, 0.775, 0.475, 0.012, deep, 0, 0, 0.022); box(g, 0.72, 0.42, 0.05, front, 0, 0, 0.028); if (out) box(g, 0.8, 0.48, out + 0.2, deep, 0, -0.02, -(out + 0.2) / 2);
    for (const s of [-1, 1]) { box(g, 0.45, 0.032, 0.02, bright, 0, 0.08 + s * 0.107, 0.06); box(g, 0.036, 0.24, 0.02, bright, s * 0.207, 0.08, 0.06); ball(g, 0.011, deep, s * 0.207, 0.08, 0.071); } add(g, new THREE.PlaneGeometry(0.385, 0.19), card, 0, 0.08, 0.058).castShadow = false;
    for (const s of [-1, 1]) { const rose = cyl(g, 0.026, 0.034, 0.014, brass, s * 0.115, -0.105, 0.058, 16); rose.rotation.x = Math.PI / 2; ball(g, 0.018, pull, s * 0.115, -0.105, 0.072); } const ring = add(g, new THREE.TorusGeometry(0.115, 0.02, 8, 26, Math.PI), pull, 0, -0.112, 0.08); ring.rotation.set(0.25, 0, Math.PI); more?.(g);
  });
  drawer('contemplation:answered', -0.92, 0, label('ANSWERED', '#d8c593', 0), bright); dab(marks, smear, '#d07a34', 0.2, 0.62, 0.34, -1.92, 0.6, -2.606, 0);        // somebody comes often
  drawer('contemplation:unanswered', 0, 0.12, label('NOT YET\nANSWERED', '#d8c593', 0), brass, (g) => {
    g.rotation.z = 0.013;                                             // it has to be lifted a little: the runners are low on one side
    const papers = [cream, paint('plain', '#c0ae7e'), paint('plain', '#a89a78')], low = own(17);
    for (let i = 0; i < 20; i++) { const s = new THREE.Group(), w = 0.09 + low() * 0.1, l = 0.12 + low() * 0.05, m = papers[i % 3 === 1 ? 1 : i % 5 === 4 ? 2 : 0]!, fold = i % 3 ? 0.25 + low() * 0.6 : 0.04; s.position.set(-0.34 + i * 0.036, 0.236 + low() * 0.05, -0.06 + low() * 0.05); s.rotation.set((low() - 0.5) * 0.9, (low() - 0.5) * 0.9, (low() - 0.5) * 0.5); g.add(s); for (const k of [-1, 1]) box(s, w / 2, 0.004, l, m, k * w / 4 * Math.cos(fold), w / 4 * Math.sin(fold), 0).rotation.z = k * fold; }
  });
  drawer('contemplation:unasked', 0.92, 0, label('BETTER\nNOT ASKED', '#f4eedb', 5), paint('brass', '#7f7356', { worn: 0, dust: 0.9, roughness: 0.8, metalness: 0.15 }));
  put(scene, (g) => {
    add(g, new THREE.PlaneGeometry(1.0, 0.86), kit.print({ map: texture(512, 440, (g, w, h) => {
      strokes('#e5dcc2', ['#d8cda9', '#eee6cf'], 60, 160)(g, w, h); g.lineCap = 'round'; g.strokeStyle = '#1c1a18';
      for (let k = 0; k < 26; k++) { g.globalAlpha = 0.3 + rnd() * 0.5; g.lineWidth = 2 + rnd() * 5; g.beginPath(); g.arc(w / 2 + (rnd() - 0.5) * 5, h / 2 + (rnd() - 0.5) * 5, 126 + k * 1.35, -0.55 + rnd() * 0.16, 4.95 - rnd() * 0.55 + k * 0.012); g.stroke(); } g.globalAlpha = 1;
    }) }), -1.0, 1.69, -Z + 0.075).castShadow = false; frame(g, -1.0, 1.69, -Z + 0.07, 1.0, 0.86);
  });
  dab(marks, smear, '#050806', 0.75, 1.5, 1.3, -1.03, 1.64, -Z + 0.02, 0);

  const spot = hotspot('contemplation:keeper', 0, [1.3, 0, -1.72], -0.2); spot.scale.setScalar(0.96);
  const whether = buildWhether(kit, spot); under(1.3, -1.72, 1.0, 1.0, 0.35);
  tomes(2.62, -Z + 0.27, 0, 1.5, 2.1, 5);

  // EAST: the chair, the table and the only lamp; behind them a board that has been wiped
  const table = new THREE.Vector3(2.72, 0, -0.62);
  {
    const g = d.spot(table.x, 0, table.z), crust = new THREE.Shape(Array.from({ length: 96 }, (_, i) => { const a = i / 96 * Math.PI * 2, r = 0.345 + 0.018 * Math.abs(Math.sin(a * 5)); return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }));       // a pie-crust edge, so that even its shadow is not a disc
    const top = add(g, sawn(crust, 0.022), wood, 0, 0.6885, 0); top.rotation.x = -Math.PI / 2; lathe(g, [[0, 0], [0.3, 0], [0.306, 0.003], [0, 0.0035]], wood, 0, 0.7175, 0, 40);
    lathe(g, [[0, 0.16], [0.03, 0.16], [0.046, 0.2], [0.05, 0.25], [0.03, 0.29], [0.038, 0.31], [0.024, 0.34], [0.03, 0.42], [0.044, 0.5], [0.04, 0.56], [0.024, 0.6], [0.05, 0.63], [0.11, 0.675], [0.12, 0.69], [0, 0.69]], deep, 0, 0, 0, 22);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, leg = add(g, bent([[0.02, 0.27, 0], [0.1, 0.25, 0], [0.175, 0.13, 0], [0.235, 0.04, 0], [0.3, 0.024, 0]], 0.021, 18), deep, 0, 0, 0); leg.rotation.y = -a; const x = Math.cos(a) * 0.29, z = Math.sin(a) * 0.29; cyl(g, 0.036, 0.04, 0.012, brass, x, 0.006, z, 14).castShadow = false; ball(g, 0.014, bright, Math.cos(a) * 0.318, 0.014, Math.sin(a) * 0.318); }
    const open = new THREE.Group(); open.position.set(-0.15, 0.7225, 0.17); open.rotation.y = -Math.PI / 2 + 0.5; g.add(open); box(open, 0.31, 0.008, 0.225, paint('leather', '#6b3024'), 0, 0.004, 0);
    for (const s of [-1, 1]) { const half = cut([[0, 0.008], [0.145, 0.008], [0.145, 0.018], [0.1, 0.031], [0.05, 0.034], [0.015, 0.026], [0, 0.014]], 0.205, 0.001); add(open, half, paint('plain', '#a59672'), 0, 0, 0, s * Math.PI / 2); }
    under(table.x, table.z, 0.5, 0.5, 0.35);
  }
  const candle = hotspot('contemplation:candle', 1, [table.x + 0.02, 0.7225, table.z - 0.04]);
  put(candle, (g) => {   // a chamber lamp: a dish with a finger ring, four screws, a turned stem and a pierced gallery to hold the glass
    lathe(g, [[0, 0], [0.12, 0], [0.142, 0.022], [0.136, 0.024], [0.112, 0.008], [0, 0.008]], paint('brass', '#5e4624', { worn: 0.1 }), 0, 0, 0, 34); lathe(g, [[0.062, 0.008], [0.064, 0.018], [0.052, 0.024], [0.028, 0.034], [0.018, 0.06], [0.034, 0.078], [0.034, 0.088], [0.016, 0.1], [0.014, 0.13], [0.03, 0.15], [0.075, 0.168], [0.084, 0.186], [0.078, 0.188], [0.06, 0.176], [0, 0.176]], brass, 0, 0, 0, 34); add(g, new THREE.TorusGeometry(0.139, 0.005, 6, 40), bright, 0, 0.023, 0).rotation.x = Math.PI / 2; add(g, new THREE.TorusGeometry(0.034, 0.007, 6, 24), bright, 0, 0.083, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) cyl(g, 0.011, 0.012, 0.01, black, Math.cos(i * 1.57 + 0.5) * 0.09, 0.015, Math.sin(i * 1.57 + 0.5) * 0.09, 8);
    const loop = add(g, new THREE.TorusGeometry(0.036, 0.008, 6, 20), bright, 0, 0.036, 0.168); loop.rotation.y = Math.PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; rod(g, [Math.cos(a) * 0.081, 0.185, Math.sin(a) * 0.081], [Math.cos(a) * 0.086, 0.215, Math.sin(a) * 0.086], 0.004, bright); } add(g, new THREE.TorusGeometry(0.086, 0.005, 6, 36), brass, 0, 0.214, 0).rotation.x = Math.PI / 2;
    // The wax glows by its own flame, not by the room's lamp: that would only bleach it
    lathe(g, [[0, 0], [0.034, 0], [0.032, 0.03], [0.029, 0.075], [0.026, 0.084], [0.012, 0.08], [0, 0.08]], kit.glint({ map: texture(8, 64, (c, w, h) => { const f = c.createLinearGradient(0, h, 0, 0); f.addColorStop(0, '#8a3d10'); f.addColorStop(0.3, '#d98a2e'); f.addColorStop(0.6, '#ffd07a'); f.addColorStop(1, '#fff0c0'); c.fillStyle = f; c.fillRect(0, 0, w, h); }) }), 0, 0.177, 0, 18);
  }); for (const o of candle.children) o.castShadow = false;                    // it is where the light comes from
  // The flame: orange all round it, white-hot in the middle, and the wick dark at its foot. The heart is thicker than the rest, so you see it through the front
  const fire = new THREE.Group(); fire.position.set(0, 0.262, 0); fire.scale.setScalar(1.15); candle.add(fire);
  const tongue = (line: [number, number][], m: THREE.Material, thick: number) => { const o = lathe(fire, line, m, 0, 0, 0, 18); o.scale.x = thick; o.castShadow = o.receiveShadow = false; o.userData.part = 'flame'; };
  tongue([[0, 0], [0.018, 0.01], [0.035, 0.035], [0.034, 0.065], [0.021, 0.105], [0.007, 0.142], [0, 0.165]], kit.glow({ color: '#000000', emissive: '#ff4a04', emissiveIntensity: 1.5 }), 0.5);
  tongue([[0, 0.022], [0.012, 0.03], [0.019, 0.05], [0.016, 0.078], [0.008, 0.105], [0, 0.12]], kit.glow({ color: '#000000', emissive: '#ffc04a', emissiveIntensity: 1.3 }), 1.2);
  const wick = rod(fire, [-0.017, -0.012, 0], [-0.0235, 0.036, 0.003], 0.0045, kit.glint({ color: '#2a120a' })); wick.castShadow = false; wick.userData.part = 'flame';
  {   // the glass: next to nothing in the middle, smoked at the top, and thick where you look along it
    const line: [number, number][] = [[0.07, 0.19], [0.078, 0.215], [0.1, 0.27], [0.104, 0.31], [0.092, 0.36], [0.066, 0.43], [0.054, 0.49], [0.052, 0.56], [0.056, 0.572]], g = new THREE.LatheGeometry(line.map(([a, b]) => new THREE.Vector2(a, b)), 36), p = g.attributes.position!, tone: number[] = [], hot = new THREE.Color('#ffc878'), soot = new THREE.Color('#2a1a10'), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const side = Math.abs(p.getZ(i)) / Math.hypot(p.getX(i), p.getZ(i)), up = (p.getY(i) - 0.19) / 0.38, smoke = THREE.MathUtils.smoothstep(up, 0.62, 1); c.copy(hot).lerp(soot, smoke * 0.75); tone.push(c.r, c.g, c.b, 0.05 + 0.5 * side ** 7 + smoke * 0.22 + (Math.abs(p.getZ(i) / Math.hypot(p.getX(i), p.getZ(i)) + 0.6) < 0.09 ? 0.3 : 0)); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 4)); const chimney = add(candle, g, kit.glint({ map: texture(4, 4, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); }), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0); chimney.castShadow = chimney.receiveShadow = false; chimney.renderOrder = 2; chimney.userData.part = 'chimney';
  }
  dab(glows, halo, '#ff8a2c', 0.36, 1.05, 1.05, table.x + 0.16, 1.06, table.z - 0.04, -Math.PI / 2); dab(glows, halo, '#ff8a30', 0.08, 0.3, 0.4, table.x - 0.11, 1.05, table.z - 0.04, -Math.PI / 2);
  dab(glows, halo, '#1fae62', 0.3, 1.3, 0.95, X - 0.024, 2.36, 0, -Math.PI / 2); dab(glows, halo, '#ff3a22', 0.24, 1.3, 0.95, -X + 0.024, 2.38, 0, Math.PI / 2);      // a patch of the wall lit up by each of the small lamps
  dab(marks, smear, '#070504', 0.6, 1.5, 1.5, table.x, H - 0.012, table.z, 0, Math.PI / 2);

  const chair = hotspot('contemplation:chair', 1, [2.62, 0, 0.62], -Math.PI / 2 - 0.22), velvet = paint('cloth', '#2a5c45', { worn: 0.5, under: '#66835a', relief: 0.5 }), RAKE = -0.085;
  const plump = (g: THREE.BufferGeometry, x: number, y: number, z: number, tilt = 0, m = velvet) => { const o = add(chair, g, m, x, y, z); o.rotation.x = tilt; o.userData.part = 'cushion'; o.castShadow = m === velvet; };
  plump(cushion(0.61, 0.14, 0.57, { puff: 0.035, sag: 0.055, round: 0.05 }), 0, 0.475, 0.035);
  const holes = [-0.42, 0.42].flatMap((x) => [-0.62, -0.2, 0.22, 0.64].map((y) => [x, y] as const)), stuffed = cushion(0.53, 0.12, 0.88, { puff: 0.035, buttons: holes }); stuffed.rotateX(Math.PI / 2); plump(stuffed, 0, 0.998, -0.277, RAKE);
  {   // a cord sewn round the seam of both
    const cord = paint('cloth', '#4d6b45', { worn: 0.6 }), seam = (a: number, b: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, k]) => [0, 0.5, 1].map((t) => { const turn = (i! * k! > 0 ? 1 - t : t) * Math.PI / 2; return new THREE.Vector3(i! * (a - 0.05 + 0.05 * Math.sin(turn)), k! * (b - 0.05 + 0.05 * Math.cos(turn)), 0); })), true, 'centripetal'), 64, 0.009, 6, true);
    plump(seam(0.267, 0.442), 0, 0.998, -0.262, RAKE, cord); plump(seam(0.307, 0.287).rotateX(Math.PI / 2), 0, 0.487, 0.035, 0, cord);
  }
  put(chair, (g) => {
    const back = new THREE.Group(); back.position.set(0, 0.45, -0.29); back.rotation.x = RAKE; g.add(back); for (const [x, y] of holes) ball(back, 0.016, bright, x * 0.265, 0.55 - y * 0.44, 0.12);
    box(back, 0.6, 1.16, 0.02, deep, 0, 0.63, -0.012); for (const y of [0.075, 1.04]) box(back, 0.62, 0.06, 0.05, wood, 0, y, 0); for (let i = 0; i < 7; i++) lathe(back, [[0, 0], [0.008, 0], [0.015, 0.06], [0.008, 0.12], [0, 0.12]], pale, (i - 3) * 0.085, 1.07, 0, 10);
    const crest = new THREE.Shape(); crest.moveTo(-0.32, 1.19); crest.lineTo(-0.32, 1.27); crest.quadraticCurveTo(-0.22, 1.28, -0.17, 1.34); crest.quadraticCurveTo(-0.1, 1.42, 0, 1.42); crest.quadraticCurveTo(0.1, 1.42, 0.17, 1.34); crest.quadraticCurveTo(0.22, 1.28, 0.32, 1.27); crest.lineTo(0.32, 1.19); crest.quadraticCurveTo(0, 1.23, -0.32, 1.19); const eye = new THREE.Path(); eye.absellipse(0, 1.315, 0.075, 0.042, 0, Math.PI * 2, true); crest.holes.push(eye); add(back, sawn(crest, 0.035), pale, 0, 0, -0.018);
    box(g, 0.68, 0.075, 0.6, wood, 0, 0.375, 0.02); const skirt = new THREE.Shape(); skirt.moveTo(-0.3, 0.36); skirt.lineTo(-0.3, 0.27); skirt.quadraticCurveTo(-0.24, 0.33, 0, 0.33); skirt.quadraticCurveTo(0.24, 0.33, 0.3, 0.27); skirt.lineTo(0.3, 0.36); add(g, sawn(skirt, 0.018), wood, 0, 0, 0.3); for (let i = 0; i < 13; i++) ball(g, 0.0095, brass, (i - 6) * 0.05, 0.385, 0.326);
    for (const s of [-1, 1]) {
      add(g, bent([[s * 0.32, 0.0, -0.39], [s * 0.325, 0.36, -0.29], [s * 0.33, 0.8, -0.32], [s * 0.33, 1.3, -0.365], [s * 0.33, 1.8, -0.41]], 0.028, 20), wood, 0, 0, 0); lathe(g, [[0, 0], [0.034, 0], [0.036, 0.018], [0.018, 0.03], [0.036, 0.06], [0.03, 0.085], [0.008, 0.11], [0, 0.112]], brass, s * 0.33, 1.79, -0.41, 14);
      lathe(g, [[0, 0], [0.022, 0], [0.032, 0.03], [0.018, 0.06], [0.024, 0.09], [0.038, 0.2], [0.026, 0.28], [0.036, 0.3], [0.036, 0.41], [0, 0.41]], wood, s * 0.315, 0, 0.29, 16); lathe(g, [[0, 0], [0.026, 0], [0.018, 0.03], [0.028, 0.12], [0.016, 0.2], [0.024, 0.27], [0, 0.27]], wood, s * 0.355, 0.41, 0.24, 14); box(g, 0.07, 0.05, 0.07, wood, s * 0.35, 0.39, 0.24);
      add(g, cut([[-0.36, 0.7], [0.05, 0.67], [0.22, 0.675], [0.29, 0.65], [0.34, 0.665], [0.345, 0.7], [0.31, 0.73], [0.2, 0.728], [0.02, 0.712], [-0.36, 0.745]], 0.076, 0.012), wood, s * 0.36, 0, 0);
      add(g, cut([[0.1, 0.715], [0.2, 0.7295], [0.31, 0.732], [0.348, 0.7], [0.36, 0.703], [0.316, 0.744], [0.2, 0.7375], [0.08, 0.721]], 0.056, 0.002), rubbed, s * 0.36, 0, 0);                    // where the varnish has gone, under two hands
      rod(g, [s * 0.318, 0.16, -0.34], [s * 0.316, 0.16, 0.29], 0.014, wood);
    }
    rod(g, [-0.316, 0.16, 0.0], [0.316, 0.16, 0.0], 0.014, wood);
  });
  under(2.62, 0.62, 0.62, 0.66, 0.5);
  const wiped: Draw = (g, w, h) => {
    strokes('#22332c', ['#2b3f36', '#1b2923', '#3a5147'], 90, 210)(g, w, h); g.strokeStyle = g.fillStyle = '#dfe6d8'; g.lineCap = 'round'; g.lineWidth = 4;
    g.globalAlpha = 0.24; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(40, 60 + i * 34); g.lineTo(120 + rnd() * 90, 58 + i * 34); g.stroke(); }
    g.globalAlpha = 0.5; g.beginPath(); g.arc(322, 138, 74, 0.5, 5.8); g.stroke(); g.beginPath(); g.moveTo(410, 150); g.lineTo(470, 150); g.stroke(); g.globalAlpha = 0.9; g.font = '700 92px Georgia, serif'; g.fillText('?', 300, 170); g.globalAlpha = 1;
  };
  {
    const g = new THREE.Group(); g.position.set(X - 0.06, 1.7, 0); g.rotation.y = -Math.PI / 2; add(g, new THREE.PlaneGeometry(2.2, 0.8), kit.print({ map: texture(704, 256, wiped) }), 0, 0, 0); frame(g, 0, 0, 0.0, 2.2, 0.8);
    box(g, 2.16, 0.022, 0.11, pale, 0, -0.46, 0.045); box(g, 2.16, 0.03, 0.012, wood, 0, -0.45, 0.1); for (const x of [-0.8, 0.8]) add(g, cut([[0, 0], [0.085, 0], [0.02, -0.07], [0, -0.09]], 0.03), wood, x, -0.472, -0.01); for (const [x, turn] of [[-0.4, 0.1], [-0.28, -0.2], [0.5, 0.05]] as const) { const chalk = cyl(g, 0.009, 0.009, 0.075, cream, x, -0.44, 0.06, 8); chalk.rotation.set(0, turn, Math.PI / 2); }
    g.traverse((o) => { o.castShadow = false; }); mergeInto(scene, g); dab(marks, smear, '#050806', 0.7, 2.75, 1.25, X - 0.02, 1.64, 0, -Math.PI / 2);      // so close to the wall a shadow is only a fringe: the dark behind it is painted on
  }
  heap(2.95, 0, -1.95, 9, 0.2, 0.36); under(2.95, -1.95, 0.32, 0.26); heap(3.02, 0, 1.62, 6, -Math.PI / 2, 0.36); under(3.02, 1.62, 0.26, 0.32);

  // WEST: the papers, frames for the ones that aren't written yet, and a case of folders
  const at = (i: number) => GAP * ((FRAMES - 1) / 2 - i), sheets = PAPERS['contemplation:west']![0]!, shown = works.filter((w) => w.featured).slice(0, FRAMES);
  shown.forEach((w, i) => {
    const g = hotspot(`work:${w.id}`, 3, [-X + 0.1, 1.61, at(i)], Math.PI / 2); cover(kit, g, short(w), SHEET, { ...sheets, sketch: page(w.year) }, deep); put(g, (p) => frame(p, 0, 0, 0, SHEET.w, SHEET.h));
  });
  if (shown.length < FRAMES) put(hotspot('contemplation:frames', 3, [-X + 0.1, 1.61, 0], Math.PI / 2), (g) => {
    const glass = kit.print({ map: texture(256, 344, (c, w, h) => { strokes('#1d3329', ['#24402f', '#182b23'], 40, 120)(c, w, h); c.strokeStyle = '#b9d8c6'; c.lineCap = 'round'; for (const [x, a, n] of [[70, 0.3, 14], [104, 0.18, 6]] as const) { c.globalAlpha = a; c.lineWidth = n; c.beginPath(); c.moveTo(x + 84, 40); c.lineTo(x - 40, 250); c.stroke(); } c.globalAlpha = 1; }) });
    for (let i = shown.length; i < FRAMES; i++) { frame(g, -at(i), 0, 0, SHEET.w, SHEET.h); add(g, new THREE.PlaneGeometry(SHEET.w, SHEET.h), glass, -at(i), 0, 0.005).castShadow = false; }
  });
  for (let i = 0; i < FRAMES; i++) dab(marks, smear, '#040605', 0.85, 1.2, 1.5, -X + 0.02, 1.55, at(i), Math.PI / 2);
  {   // folders, shoulder to shoulder: a card on every back and a hole to pull it out by
    const g = hotspot('contemplation:folders', 3, [-X + 0.28, 0, 0], Math.PI / 2), M = new THREE.Matrix4(), files = rack(grained(new THREE.BoxGeometry(1, 1, 0.34), 'y'), 200), cards = rack(grained(new THREE.BoxGeometry(1, 1, 0.004)), 200), pulls = rack(grained(new THREE.CylinderGeometry(1, 1, 0.006, 10).rotateX(Math.PI / 2)), 200); let bays: Bay[] = []; put(g, (p) => { bays = bookcase(p, { long: 3.5, tall: 0.8, rows: 2, bays: 3 }, wood); });
    for (const { x0, x1, y, high } of bays) for (let x = x0, color = '', left = 0; ;) {
      const w = 0.05 + Math.floor(dice() * 3) * 0.014, h = high * (0.93 + dice() * 0.05), z = (dice() < 0.1 ? 0.02 : dice() * 0.01), k = 0.8 + dice() * 0.25; if (x + w > x1) break; if (!left--) { color = one(['#c9b987', '#a98f56', '#8b9c80', '#4f6b58', '#7a4030', '#d3c59c', '#3f5a4c']); left = 2 + Math.floor(dice() * 5); }
      files.set(M, [x + w / 2, y + h / 2, z], 0, [w - 0.005, h, 1], color, k); cards.set(M, [x + w / 2, y + h * 0.68, z + 0.172], 0, [w * 0.62, h * 0.3, 1], '#cdbf95', k); pulls.set(M, [x + w / 2, y + h * 0.27, z + 0.172], 0, [0.011, 0.011, 1], '#17130f'); x += w;
    }
    g.add(files.all, cards.all, pulls.all); hollow(g, bays); under(-X + 0.28, 0, 0.46, 3.4, 0.75);
  }

  // SOUTH: the door, the ladder, and more books than shelves
  const leaf = hotspot('contemplation:door', 2, [0.55, 0, Z - 0.06], Math.PI); buildDoor(kit, leaf, '#234a3c', wood); buildLadder(kit, hotspot('contemplation:ladder', 2, [-1.2, 0, Z - 0.02], Math.PI), H);
  leaf.traverse((o) => { if (o instanceof THREE.Mesh && o.material.userData.kind === 'painted') o.material.userData.uniforms.uUnder.value.set(0.075, 0.115, 0.07, 1); });      // a green door, and where it has peeled an older green
  tomes(2.5, Z - 0.27, Math.PI, 1.6, 1.3, 3); heap(2.1, 1.31, Z - 0.28, 5, Math.PI); tomes(-2.65, Z - 0.27, Math.PI, 1.3, 1.7, 4);
  d.doormat(0.55, Z - 0.5); d.rug(-0.2, 1.7, 2.2, 1.5, ['#28483a', '#a98a52', '#6b3527'], 0.03); d.plant(3.1, 0, -1.6, 1.15, '#6b4630', '#4f7a4c'); under(3.1, -1.6, 0.36, 0.36); d.plant(-3.1, 0, -2.85, 1.0, '#8a6a30', '#48704a'); under(-3.1, -2.85, 0.3, 0.3); d.stool(-0.42, Z - 0.36, '#6b4630', 0.44); under(-0.42, Z - 0.36, 0.3, 0.3); heap(-0.42, 0.465, Z - 0.36, 4, Math.PI + 0.2, 0.26);
  d.picture(1.62, 1.86, Z - 0.03, Math.PI, 0.5, 0.5, abstract('#d6caa6', ['#2a3a32', '#8c3a2c', '#c79a4e', '#37585c'])); dab(marks, smear, '#050806', 0.7, 0.85, 0.85, 1.62, 1.83, Z - 0.015, Math.PI);
  {   // a tall clock with no hands
    const g = d.spot(X - 0.03, 0, 2.0, -Math.PI / 2), ivory = paint('plain', '#d8cba4'), hood = new THREE.Shape(); hood.moveTo(-0.27, 1.8); hood.lineTo(-0.27, 1.85); hood.quadraticCurveTo(-0.17, 1.86, -0.14, 1.91); hood.absarc(0, 1.9, 0.14, Math.PI, 0, true); hood.quadraticCurveTo(0.17, 1.86, 0.27, 1.85); hood.lineTo(0.27, 1.8);
    box(g, 0.52, 0.09, 0.33, deep, 0, 0.045, 0.15); box(g, 0.46, 0.34, 0.28, wood, 0, 0.25, 0.14); box(g, 0.32, 0.22, 0.02, pale, 0, 0.255, 0.285); box(g, 0.5, 0.035, 0.31, pale, 0, 0.43, 0.145); box(g, 0.32, 0.92, 0.18, wood, 0, 0.9, 0.09); for (const s of [-1, 1]) { box(g, 0.05, 0.86, 0.03, pale, s * 0.135, 0.9, 0.2); box(g, 0.32, 0.045, 0.03, pale, 0, 0.9 + s * 0.41, 0.2); lathe(g, [[0, 0], [0.024, 0], [0.024, 0.02], [0.016, 0.035], [0.016, 0.37], [0.024, 0.39], [0.024, 0.41], [0, 0.41]], pale, s * 0.215, 1.395, 0.27, 12); ball(g, 0.026, bright, s * 0.25, 1.885, 0.17); }
    box(g, 0.24, 0.8, 0.012, black, 0, 0.9, 0.184); box(g, 0.5, 0.04, 0.32, pale, 0, 1.375, 0.15); box(g, 0.44, 0.42, 0.26, wood, 0, 1.6, 0.13); add(g, sawn(hood, 0.3), wood, 0, 0, 0.0); box(g, 0.56, 0.03, 0.34, pale, 0, 1.81, 0.16); ball(g, 0.03, bright, 0, 2.06, 0.17); cyl(g, 0.012, 0.02, 0.03, brass, 0, 2.035, 0.17, 10);
    cyl(g, 0.165, 0.165, 0.012, ivory, 0, 1.6, 0.268, 40).rotation.x = Math.PI / 2; add(g, new THREE.TorusGeometry(0.172, 0.014, 8, 40), brass, 0, 1.6, 0.276); add(g, new THREE.TorusGeometry(0.115, 0.0035, 5, 36), dull, 0, 1.6, 0.275); ball(g, 0.012, brass, 0, 1.6, 0.276); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; box(g, 0.014, 0.036, 0.006, black, Math.sin(a) * 0.138, 1.6 + Math.cos(a) * 0.138, 0.277).rotation.z = -a; }
    rod(g, [0, 1.28, 0.205], [0, 0.7, 0.205], 0.006, brass); cyl(g, 0.056, 0.056, 0.014, bright, 0, 0.68, 0.207, 28).rotation.x = Math.PI / 2; for (const [x, y] of [[-0.065, 1.02], [0.065, 0.9]] as const) { rod(g, [x, 1.28, 0.2], [x, y, 0.2], 0.003, dull); cyl(g, 0.021, 0.021, 0.15, dull, x, y - 0.07, 0.2, 14); }
    under(X - 0.17, 2.0, 0.3, 0.46, 0.7);
  }
  d.done(); mergeInto(scene, marks); mergeInto(scene, glows); for (const o of scene.children.slice(-2)) { o.raycast = () => {}; o.renderOrder = 1; }

  // Light. There is one flame, and it stands low: what it reaches is warm, what it doesn't is dark, but never so dark that you can't tell what it is
  scene.add(new THREE.HemisphereLight('#8fb8a2', '#33261b', 0.7));
  const lamp = new THREE.PointLight('#ffb35c', 10, 10, 1.5), home = new THREE.Vector3(table.x - 0.3, 1.52, table.z + 0.06); lamp.position.copy(home); scene.add(lamp); const tick = kit.moving(lamp); lamp.shadow.radius = 11;
  // The same flame again, as the ceiling gives it back: from higher up, so that the table has two half shadows and not one black one
  const high = new THREE.SpotLight('#ffb974', 27, 9, 1.18, 0.9, 1.25); high.position.set(table.x - 1.0, 2.5, table.z + 0.75); high.target.position.set(0.9, 0, -0.5); scene.add(high, high.target); kit.still(high); high.shadow.radius = 9;
  const wash = new THREE.SpotLight('#ffe4b8', 9.5, 6, 0.9, 0.85, 1.2); wash.position.set(-0.6, 2.6, 0); wash.target.position.set(-X, 1.45, 0); scene.add(wash, wash.target);
  const above = new THREE.SpotLight('#ffe0a8', 4.5, 5, 0.42, 0.9, 1.1); above.position.set(-1.2, H - 0.03, Z - 0.36); above.target.position.set(-1.15, 0, Z - 0.62); scene.add(above, above.target);      // what falls down the ladder from the bookshop
  for (const [color, power, far, x, y, z] of [['#ff9a4a', 3.6, 2.2, table.x - 0.25, 0.36, table.z - 0.12], ['#ffc98c', 2.4, 5, -1.0, 1.6, -1.6], ['#ffc48a', 4.6, 5, 0.3, 1.65, 1.7]] as const) { const l = new THREE.PointLight(color, power, far, 1.5); l.position.set(x, y, z); scene.add(l); }
  sideLamp('west', hotspot('contemplation:redlamp', 3, [-X + 0.05, 2.42, 0], Math.PI / 2), 4.5); sideLamp('east', hotspot('contemplation:greenlamp', 1, [X - 0.05, 2.38, 0], -Math.PI / 2), 4.4);

  kit.dropSmallShadows(); for (const h of kit.hotspots) if (/^work:|:frames$/.test(h.userData.talk)) h.traverse((o) => { o.castShadow = false; });      // flat on the wall: the dark behind them is painted on it
  kit.fill('indoors');
  return {
    scene, views, hotspots: kit.hotspots,
    update(t, mood) {
      const s = mood.calm ? 0 : t, breath = Math.sin(s * 5.1) * 0.6 + Math.sin(s * 3.1) * 0.4;
      tick(); fire.scale.y = 1.15 + breath * 0.07; lamp.intensity = 10 + breath * 0.25; lamp.position.x = home.x + Math.sin(s * 1.7) * 0.012; lamp.position.y = home.y + breath * 0.012;
      fire.rotation.x = Math.sin(s * 0.9) * 0.14; fire.rotation.z = Math.sin(s * 0.7) * 0.03;      // there's no wind in here: it leans the way the floor does
      whether.update(t, mood);
    },
    where: 'indoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
