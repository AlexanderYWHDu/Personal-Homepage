// The bookshop: deep blue, narrow windows like spines, and everything buckled down for the night.
import * as THREE from 'three';
import { grained } from './surface.ts';
import type { Work } from '../content/types.ts';
import { buildCatalogue } from './catalogue.ts';
import { cover } from './covers.ts';
import { PAPERS } from './papers.ts';
import { dressing, mergeInto, seascape } from './dressing.ts';
import { makeKit, type Draw, type P3 } from './kit.ts';
import { bent, cushion, cut, own, panelled } from './shapes.ts';
import { buildDoor, buildHatch, buildShell, opening } from './shell.ts';
import type { Room, View } from './types.ts';

/** Where the hatch is in the floor. */
const HATCH: [number, number] = [0.44, -1.14];
const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 2] },
  { name: 'east', yaw: -Math.PI / 2, eye: [-1.15, 1.6, 0] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.15] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [-0.25, 1.6, 0] },
];
const SHELVES = 4, GAP = 0.94, MOST = 1200;
const papers = PAPERS['bookshop:west']!;

/** Something made of flat pieces, each given by its corners in turn. */
function facets(all: readonly (readonly P3[])[]): THREE.BufferGeometry {
  const at: number[] = [], uv: number[] = [], faces: number[] = [];
  for (const q of all) { const i = at.length / 3; for (const c of q) at.push(...c); uv.push(0, 0, 1, 0, 1, 1, 0, 1); faces.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(faces); g.computeVertexNormals(); return g;
}
/** Cloth hung in a tube: `at` says where the point is that is `a` of the way round and `v` of the way down. It is sewn up at the back. */
function draped(around: number, along: number, at: (a: number, v: number) => P3): THREE.BufferGeometry {
  const from = new THREE.CylinderGeometry(1, 1, 1, around, along, true), p = from.attributes.position!, uv = from.attributes.uv!, g = new THREE.BufferGeometry();
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at((uv.getX(i) * 2 + 1) * Math.PI, 1 - uv.getY(i)));
  from.computeVertexNormals(); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, from.attributes[k]!); g.setIndex(from.index); return g;
}

/** One book a metre each way, its spine to the front: the case it is bound in, and what is inside it, with the bands and the label that are of the same colour. */
function volume(): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const round = [[-0.5, 0.455], [-0.2, 0.496], [0.2, 0.496], [0.5, 0.455]] as const, label = [[-0.35, 0.475], [-0.2, 0.496], [0.2, 0.496], [0.35, 0.475]] as const, shell: P3[][] = [[[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.455], [-0.5, 0.5, 0.455], [-0.5, 0.5, -0.5]], [[0.5, -0.5, 0.455], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.455]]];
  const strip = (y0: number, y1: number, out: number, line: readonly (readonly [number, number])[] = round): P3[][] => line.slice(1).map(([x, z], i) => { const [a, b] = line[i]!; return [[a, y0, b + out], [x, y0, z + out], [x, y1, z + out], [a, y1, b + out]]; });
  for (const s of [-1, 1]) shell.push(s < 0 ? [[-0.5, 0.5, 0.455], [-0.34, 0.5, 0.44], [-0.34, 0.5, -0.5], [-0.5, 0.5, -0.5]] : [[0.34, 0.5, 0.44], [0.5, 0.5, 0.455], [0.5, 0.5, -0.5], [0.34, 0.5, -0.5]]);
  shell.push([[-0.5, 0.5, 0.455], [-0.2, 0.5, 0.496], [0.2, 0.5, 0.496], [0.5, 0.5, 0.455]], [[-0.5, 0.5, 0.455], [0.5, 0.5, 0.455], [0.34, 0.5, 0.42], [-0.34, 0.5, 0.42]]);
  const bound = facets([...shell, ...strip(-0.5, 0.5, 0)]), n = bound.attributes.normal!, p = bound.attributes.position!;
  for (let i = shell.length * 4; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i) * 1.7, 0, 1).normalize(); n.setXYZ(i, v.x, v.y, v.z); }       // round, not four flat strips
  return [bound, facets([[[-0.35, 0.475, 0.43], [0.35, 0.475, 0.43], [0.35, 0.475, -0.49], [-0.35, 0.475, -0.49]], [[-0.35, -0.475, -0.49], [0.35, -0.475, -0.49], [0.35, -0.475, 0.43], [-0.35, -0.475, 0.43]], ...strip(0.15, 0.31, 0.012, label), ...strip(-0.35, -0.315, 0.018, label)])];
}
const LEATHER = ['#7a3026', '#5b3024', '#86512f', '#345040', '#2d4763', '#4a3428', '#96633a', '#672733'], CLOTH = ['#9c4b2d', '#b2873e', '#66703f', '#2f5f62', '#4f2f40', '#5f7688', '#8d3f31', '#3a5674', '#a86f35'], PAPER = ['#cbbd96', '#a8a28c', '#bda070', '#d3c9a8'], DIM = ['#5b3024', '#2d4763', '#4a3428', '#4f2f40', '#3a5674', '#2f5f62'];

export function buildBookshop(works: Work[]): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b1420');
  const kit = makeKit(scene, 11), d = dressing(kit), { paint } = d;
  const { mat, stuff, add, box, cyl, ball, rod, hotspot, texture, sideLamp, pendant, under, inside } = kit;

  const navy = paint('painted', '#28507a', { foot: 0.25, worn: 0.3, under: '#7a5a42' }), sky = paint('painted', '#304c70', { foot: 0.35, worn: 0.15, under: '#5a4a3c' }), oak = paint('wood', '#6b4a34', { worn: 0.4 });
  const walnut = paint('wood', '#5a3b29', { foot: 0.2, worn: 0.5 }), deep = paint('wood', '#3b271c', { foot: 0.2 }), pale = paint('wood', '#8a5f3e', { worn: 0.8, under: '#c49a68' }), bare = paint('wood', '#a87a4e', { worn: 0.9, under: '#cfa872' }), dark = paint('plain', '#241f20');
  const brass = paint('brass', '#b58a45'), dull = paint('brass', '#8f7440', { worn: 0.15 }), bright = paint('brass', '#cfa455', { worn: 0.95, roughness: 0.3 }), lead = paint('iron', '#2f353a', { worn: 0.2 }), leaf = paint('plain', '#d9cda6');
  const X = 3.6, Z = 3.4, H = 3.1;
  /** Parts of one thing that is clicked as a whole: built apart, then put in as a handful of pieces. */
  const put = (into: THREE.Object3D, build: (g: THREE.Group) => void) => { const g = new THREE.Group(); build(g); mergeInto(into, g); };

  // Three windows, tall and narrow, side by side
  const PANES = [-0.78, 0, 0.78], PW = 0.24, LOW = 0.95, HIGH = 2.5;
  const floor = stuff('boards', '#54402f', { under: '#90694a', worn: 0.4, relief: 0.6, scale: 1.25 });
  buildShell(kit, { x: X, z: Z, h: H, wall: stuff('plaster', '#3b5f86', { under: '#64809c', worn: 0.35 }), floor, ceiling: '#263443', trim: walnut, eastHoles: PANES.map((c) => opening(c - PW, LOW, c + PW, HIGH)), hatch: HATCH });
  /** Where the paint has gone there is an older blue under it, not bare wood. */
  const aged = (o: THREE.Object3D, kind = 'painted') => o.traverse((m) => { if (m instanceof THREE.Mesh && !Array.isArray(m.material) && m.material.userData.kind === kind) m.material.userData.uniforms.uUnder.value.set(0.07, 0.11, 0.13, 1); }); aged(scene);

  // Books by the hundred, no two quite the same height
  const [bound, pages] = volume(), books = new THREE.InstancedMesh(grained(bound, 'y'), mat('#ffffff'), MOST), insides = new THREE.InstancedMesh(grained(pages, 'y'), mat('#ffffff', { roughness: 0.7 }), MOST);
  const dice = own(83), one = <T,>(a: readonly T[]) => a[Math.floor(dice() * a.length)]!, tint = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at = new THREE.Vector3(), size = new THREE.Vector3(), gold = new THREE.Color('#c9a765'), OVER = new THREE.Quaternion(0, 0, 1, 0); let n = 0;
  /** One book in `g`, its middle at x, y, z. `gilt`: how far its label and bands stand out from the rest of it, below nought if the label is low down; `faded`: how long it has stood in the sun. */
  const book = (g: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, deepness: number, turn: P3, color: string, gilt: number, faded = 0) => {
    if (n >= MOST) return; g.updateWorldMatrix(true, false); m4.compose(at.set(x, y, z), q.setFromEuler(e.set(...turn)), size.set(w, h, deepness)).premultiply(g.matrixWorld);
    books.setMatrixAt(n, m4); books.setColorAt(n, tint.set(color).lerp(new THREE.Color('#b9ae94'), faded).multiplyScalar(0.8 + dice() * 0.35));
    if (gilt < 0) q.multiply(OVER); m4.compose(at, q, size.set(w, h, deepness * (gilt ? 1 : 0.93))).premultiply(g.matrixWorld); insides.setMatrixAt(n, m4); insides.setColorAt(n++, gilt ? tint.set(color).lerp(gold, Math.abs(gilt)) : tint.set('#c4b58c'));
  };
  let high = false; const some = (a: readonly string[]) => one(high ? a.filter((c) => !DIM.includes(c)) : a);      // in the dark under a cornice only the lighter ones can be told apart
  const binding = (): [string, number] => { const k = dice(); return k < 0.5 ? [some(LEATHER), (0.25 + dice() * 0.45) * (dice() < 0.4 ? -1 : 1)] : k < 0.88 ? [some(CLOTH), dice() < 0.3 ? 0.5 : 0] : [one(PAPER), 0]; };
  /** Fills a shelf of `g` from x0 to x1: works in several volumes, odd ones between them, a few lying down and a gap here and there. `y` is how high the board is at x. */
  const shelve = (g: THREE.Object3D, x0: number, x1: number, y: (x: number) => number, fade: (x: number) => number = () => 0, whole = true) => {
    for (let x = x0; x < x1 - 0.03;) {
      const k = dice();
      if (whole && k < 0.05) { x += 0.05 + dice() * 0.07; continue; }
      if (k < 0.1 && x + 0.3 < x1) { let up = y(x + 0.14); for (let i = 0; i < 3; i++) { const w = 0.03 + dice() * 0.03, h = 0.25 + dice() * 0.03; book(g, x + 0.145, up + w / 2, 0.03 + dice() * 0.02, w, h, 0.19, [0, 0, Math.PI / 2], ...binding(), fade(x)); up += w; } x += 0.3; continue; }
      const many = k < 0.27 ? 3 + Math.floor(dice() * 4) : 1, [color, gilt] = many > 1 ? [some(dice() < 0.6 ? LEATHER : CLOTH), dice() < 0.5 ? 0.5 : -0.35] : binding(), w = many > 1 ? 0.034 + dice() * 0.018 : 0.024 + dice() ** 1.6 * 0.052, h = many > 1 ? 0.27 + dice() * 0.06 : 0.2 + dice() * 0.135, back = 0.17 + dice() * 0.07, front = 0.085 + dice() * 0.05, lean = many === 1 && dice() < 0.1 ? 0.15 : 0;
      for (let i = 0; i < many && x + w < x1; i++) { book(g, x + w / 2 + lean * h / 2, y(x) + h / 2, front - back / 2 + (dice() < 0.08 ? 0.03 : 0), w, h, back, [0, 0, -lean], color, gilt, fade(x)); x += w + 0.002; }
      x += lean ? lean * h + 0.004 : 0; if (x + w >= x1) x += w;
    }
  };
  /** A board that has carried books for years: a finger's breadth lower in the middle. */
  const dip = (x: number, w: number) => 0.011 * (1 - (2 * x / w) ** 2), board = (g: THREE.Object3D, w: number, deepness: number, m: THREE.Material, x: number, y: number, z: number) => {
    const b = grained(new THREE.BoxGeometry(w, 0.034, deepness, 8, 1, 1), 'x'), p = b.attributes.position!; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - dip(p.getX(i), w)); add(g, b, m, x, y - 0.017, z);
  };
  /** A case of shelves against a wall, `yaw` facing into the room: a plinth or drawers below, stiles between the bays, a cornice in three steps. */
  const bookcase = ({ x: cx, z: cz, yaw, w: width, bays, levels, top, wood, back, fade }: { x: number; z: number; yaw: number; w: number; bays: number; levels: number[]; top: number; wood: THREE.Material; back: THREE.Material; fade?: (x: number) => number }) => {
    const g = d.spot(cx, 0, cz, yaw), low = levels[0]!, step = width / bays, clear = step - 0.05, post = (i: number) => -width / 2 + i * step;
    box(g, width, top, 0.02, back, 0, top / 2, -0.17); box(g, width, low - 0.04, 0.33, wood, 0, (low - 0.04) / 2, 0); box(g, width + 0.09, 0.09, 0.41, wood, 0, 0.045, 0.005); box(g, width + 0.05, 0.025, 0.385, wood, 0, 0.102, 0.004);
    for (let i = 0; i <= bays; i++) {
      const x = post(i); box(g, 0.05, top - low, 0.34, wood, x, (top + low) / 2, 0); box(g, 0.07, top - 0.14, 0.03, wood, x, top / 2 + 0.04, 0.178);
      box(g, 0.092, 0.05, 0.042, wood, x, top - 0.055, 0.182); box(g, 0.092, 0.11, 0.042, wood, x, 0.17, 0.182); box(g, 0.022, top - low - 0.16, 0.012, back, x, (top + low) / 2 - 0.02, 0.19);
    }
    for (const [out, y, tall] of [[0.05, 0.0, 0.05], [0.11, 0.043, 0.04], [0.19, 0.085, 0.05]] as const) box(g, width + out * 1.1, tall, 0.35 + out * 0.6, wood, 0, top + y, out * 0.28);
    levels.forEach((y, l) => {
      const next = levels[l + 1] ?? top, tall = next - y - 0.035;
      for (let b = 0; b < bays; b++) {
        const mid = post(b) + step / 2; board(g, clear, 0.33, wood, mid, y, 0); rod(g, [mid - clear / 2, y + 0.085, 0.172], [mid + clear / 2, y + 0.085, 0.172], 0.0095, brass);
        high = l > levels.length - 3; shelve(g, mid - clear / 2 + 0.005, mid + clear / 2 - 0.004, (x) => y - dip(x - mid, clear), fade); const bay = new THREE.Group(); bay.position.set(mid, y + tall / 2, 0); g.add(bay); inside(bay, clear, tall, 0.33, l === levels.length - 1 ? 0.82 : 0.76); g.remove(bay);
      }
    }); high = false;
    return g;
  };

  // NORTH: a wall of books, the long desk, the register, the keeper
  for (const s of [-1, 1]) {
    const g = bookcase({ x: s * 1.6, z: -Z + 0.22, yaw: 0, w: 3.1, bays: 2, levels: [1.2, 1.62, 2.04, 2.46], top: 2.86, wood: navy, back: oak });
    for (let i = 0; i < 8; i++) { const x = -1.34 + i * 0.383; box(g, 0.34, 0.14, 0.03, sky, x, 1.075, 0.172); box(g, 0.1, 0.045, 0.012, brass, x, 1.082, 0.192); box(g, 0.076, 0.026, 0.014, leaf, x, 1.082, 0.194); }
  }
  {   // the desk: panels in a frame, a top whose paint has gone along the front, where people lean
    const g = d.spot(0, 0, -2.1), front = new THREE.Group(); box(g, 4.56, 0.9, 0.58, navy, 0, 0.45, 0); front.position.set(0, 0.09, 0.29); g.add(front); panelled(kit, front, { w: 4.56, h: 0.8, n: 6, frame: navy, field: sky, bar: 0.095 });
    for (const s of [-1, 1]) { const end = new THREE.Group(); end.position.set(s * 2.28, 0.09, 0); end.rotation.y = s * Math.PI / 2; g.add(end); panelled(kit, end, { w: 0.56, h: 0.8, n: 1, frame: navy, field: sky, bar: 0.08 }); d.lathe(g, [[0, 0], [0.062, 0], [0.062, 0.1], [0.045, 0.12], [0.052, 0.2], [0.043, 0.34], [0.05, 0.62], [0.042, 0.72], [0.06, 0.76], [0.06, 0.86], [0, 0.86]], navy, s * 2.3, 0.03, 0.32, 18); }
    box(g, 4.66, 0.09, 0.66, deep, 0, 0.045, 0.01); box(g, 4.7, 0.035, 0.72, navy, 0, 0.895, 0.02); box(g, 4.8, 0.06, 0.82, navy, 0, 0.94, 0.02);
    const reach = (x: number) => Math.max(0, 0.19 * Math.exp(-(((x - 0.95) / 0.66) ** 4)) + 0.13 * Math.exp(-(((x + 1.62) / 0.42) ** 4)) + 0.018 * Math.sin(x * 9.1) + 0.022 * Math.sin(x * 23 + 1) + 0.012 * Math.sin(x * 47) - 0.02), gone: P3[][] = [];
    for (let i = 0; i < 160; i++) { const a = -2.38 + i * 0.02975, b = a + 0.02975, [p, q] = [reach(a), reach(b)]; if (p + q) gone.push([[a, 0.9712, 0.422], [b, 0.9712, 0.422], [b, 0.9712, 0.422 - q], [a, 0.9712, 0.422 - p]], [[a, 0.962, 0.4315], [b, 0.962, 0.4315], [b, 0.9712, 0.422], [a, 0.9712, 0.422]], [[a, 0.962 - Math.min(0.05, p * 0.6), 0.4315], [b, 0.962 - Math.min(0.05, q * 0.6), 0.4315], [b, 0.962, 0.4315], [a, 0.962, 0.4315]]); }
    add(g, facets(gone), bare, 0, 0, 0).castShadow = false;
    for (const [a, b] of [[-2.32, 0.28], [1.64, 2.32]] as const) { const m = Math.round((b - a) / 0.42); rod(g, [a, 1.008, 0.4], [b, 1.008, 0.4], 0.0085, bright); for (let i = 0; i <= m; i++) { const x = a + (b - a) * i / m; cyl(g, 0.008, 0.013, 0.036, brass, x, 0.988, 0.4, 8); ball(g, 0.0135, bright, x, 1.01, 0.4); } }
    under(0, -2.06, 4.66, 0.72, 0.8);
    box(g, 1.24, 0.008, 0.6, paint('leather', '#5b2a26', { worn: 0.5 }), 0.95, 0.974, 0.06); for (const s of [-1, 1]) box(g, 1.2, 0.002, 0.008, dull, 0.95, 0.979, 0.06 + s * 0.27);
    for (let i = 0; i < 4; i++) book(g, -1.75 + i * 0.012, 0.985 + i * 0.041, -0.06, 0.04, 0.27, 0.19, [0, (i * 7 % 5 - 2) * 0.13, Math.PI / 2], [LEATHER[4]!, PAPER[0]!, CLOTH[0]!, LEATHER[2]!][i]!, i === 1 ? 0 : 0.6);
    // Ink in a glass that will not tip over, and a quill
    const ink = paint('plain', '#17324f', { roughness: 0.2 }); d.lathe(g, [[0, 0], [0.105, 0], [0.11, 0.008], [0.1, 0.016], [0, 0.012]], brass, 0.04, 0.971, 0.1, 24); add(g, new THREE.CylinderGeometry(0.042, 0.066, 0.075, 8), ink, 0.04, 1.02, 0.1); cyl(g, 0.028, 0.03, 0.022, bright, 0.04, 1.068, 0.1, 16);
    const stem = bent([[0.045, 1.07, 0.1], [0.075, 1.2, 0.07], [0.135, 1.36, 0.02]], 0.0045, 10), feather = new THREE.Shape(); feather.moveTo(0, 0); feather.quadraticCurveTo(0.045, 0.09, 0.03, 0.2); feather.quadraticCurveTo(0.02, 0.25, 0, 0.27); feather.quadraticCurveTo(-0.03, 0.18, -0.022, 0.1); feather.quadraticCurveTo(-0.015, 0.04, 0, 0); add(g, stem, leaf, 0, 0, 0); const vane = add(g, new THREE.ExtrudeGeometry(feather, { depth: 0.003, bevelEnabled: false, curveSegments: 6 }), leaf, 0.062, 1.13, 0.085); vane.rotation.set(-0.3, 0, -0.33);
    // The reading lamp, its shade turned down over the register
    const [lx, lz] = [1.7, -0.14]; d.lathe(g, [[0, 0], [0.1, 0], [0.104, 0.012], [0.09, 0.024], [0.03, 0.04], [0.016, 0.07], [0, 0.07]], brass, lx, 0.971, lz, 24); add(g, bent([[lx, 1.02, lz], [lx, 1.34, lz], [lx - 0.03, 1.53, lz], [lx - 0.13, 1.62, lz + 0.02], [lx - 0.25, 1.59, lz + 0.05]], 0.011, 26), bright, 0, 0, 0); ball(g, 0.022, brass, lx, 1.06, lz);
    const hood = new THREE.Group(); hood.position.set(lx - 0.25, 1.59, lz + 0.05); hood.rotation.set(-0.5, 0, -0.3); hood.scale.setScalar(1.15); g.add(hood); const line = (all: [number, number][]) => new THREE.LatheGeometry(all.map(([a, b]) => new THREE.Vector2(a, b)), 28);
    add(hood, line([[0.142, -0.13], [0.147, -0.122], [0.138, -0.112], [0.115, -0.06], [0.07, -0.012], [0.03, 0.01], [0.022, 0.035], [0, 0.04]]), paint('brass', '#a97f3f', { worn: 0.7 }), 0, 0, 0); add(hood, line([[0.02, 0], [0.066, -0.018], [0.11, -0.063], [0.136, -0.118], [0.142, -0.13]]), kit.glint({ color: '#e8bc74' }), 0, 0, 0); ball(hood, 0.034, kit.glow({ color: '#ffe0a8', emissive: '#ffd38c', emissiveIntensity: 1.6 }), 0, -0.07, 0).castShadow = false;
    const lamp = new THREE.SpotLight('#ffcf8c', 4.5, 3.2, 0.95, 0.75, 1.5); lamp.position.set(lx - 0.28, 1.5, -2.1 + lz + 0.1); lamp.target.position.set(0.98, 1.05, -1.98); scene.add(lamp, lamp.target);
  }

  const ledger = hotspot('bookshop:ledger', 0, [0.95, 0.97, -1.98], -0.12);
  const slope = new THREE.Group(); slope.rotation.x = 0.6; slope.position.y = 0.2; ledger.add(slope);
  put(ledger, (g) => { add(g, cut([[-0.25, 0.01], [0.24, 0.01], [0.24, 0.025], [-0.25, 0.34]], 0.94), pale, 0, 0, 0); });
  put(slope, (g) => {
    box(g, 1.02, 0.03, 0.64, pale, 0, -0.022, 0); box(g, 1.02, 0.03, 0.022, walnut, 0, 0.004, 0.315); box(g, 0.94, 0.018, 0.58, paint('leather', '#5f2a2b', { worn: 0.6 }), 0, 0.002, -0.01); cyl(g, 0.012, 0.012, 0.56, paint('leather', '#5f2a2b', { worn: 0.6 }), 0, 0.012, -0.01, 8).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(g, 0.434 - i * 0.008, 0.012, 0.545 - i * 0.006, paint('plain', ['#c9b98f', '#e0d5b2', '#d2c49c'][i]!), s * (0.222 + i * 0.001), 0.018 + i * 0.012, -0.01);
    box(g, 0.02, 0.003, 0.62, paint('cloth', '#8c3a2c'), 0.03, 0.052, 0.03, 0.03);
  });
  const hand = own(29), ruled = (written: boolean): Draw => (g, w, h) => {
    g.fillStyle = '#ece2c4'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = '#9fb2b4'; g.lineWidth = 4;
    for (let y = 80; y < h; y += 60) { g.beginPath(); g.moveTo(28, y); g.lineTo(w - 28, y); g.stroke(); }
    g.strokeStyle = '#b5594a'; for (const x of [192, 352]) { g.beginPath(); g.moveTo(x, 28); g.lineTo(x, h - 28); g.stroke(); }
    if (!written) return;
    g.strokeStyle = '#1a2030';
    for (let i = 0; i < 9; i++) for (const [x, len] of [[36, 138], [206, 128], [366, 118]] as const) {
      if (i === 5 && x > 200) continue;                            // one line is only a title
      const y = 134 + i * 60, end = x + len * (0.62 + hand() * 0.38); let px = x;
      while (px < end) {                                           // a word at a time, sloping forwards, with a tall letter here and there
        const letters = 3 + Math.floor(hand() * 4); g.lineWidth = 7; g.beginPath(); g.moveTo(px, y - 6);
        for (let k = 0; k < letters && px < end + 6; k++) { const tall = !k || hand() < 0.2 ? 36 : 17 + hand() * 5, wide = 11 + hand() * 5; g.quadraticCurveTo(px + wide * 0.55, y - 4, px + wide * 0.8 + 3, y - tall); g.quadraticCurveTo(px + wide * 0.35, y - tall * 0.4, px + wide, y - 5); px += wide; }
        g.stroke(); px += 13;
      }
    }
  };
  for (const s of [-1, 1]) {                                       // the leaves rise out of the fold and lie down towards the edge
    const sheet = new THREE.PlaneGeometry(0.426, 0.53, 10, 1), p = sheet.attributes.position!; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) * s + 0.213) / 0.426; p.setZ(i, 0.021 * Math.sin(Math.PI * Math.min(1, u * 1.25 + 0.02)) * (1 - u * 0.4)); } sheet.computeVertexNormals();
    const page = add(slope, sheet, kit.print({ map: texture(512, 640, ruled(s > 0)), transparent: true, opacity: 0.5, blending: THREE.NoBlending }), s * 0.215, 0.051, -0.01); page.rotation.x = -Math.PI / 2;
  }

  const spot = hotspot('bookshop:keeper', 0, [-0.64, 0, -1.13], 0.16);
  spot.scale.setScalar(0.92);
  const index = buildCatalogue(kit, spot); under(-0.64, -1.13, 0.7, 0.5, 0.45);

  buildHatch(kit, hotspot('bookshop:hatch', 0, [HATCH[0], 0, HATCH[1]]), { x: X, z: Z, floor }, '#8fd0a8');

  // EAST: the windows, deep in the wall, a seat below them, the ladder on its hooks
  const sea = kit.sea(26, 13, [X + 6, 1.6, 0], -Math.PI / 2);
  const panes = hotspot('bookshop:window', 1, [X - 0.03, 0, 0], -Math.PI / 2), IN = 0.2, OUT = -0.2, WIDE = 0.285, SILL = 0.83, HEAD = 2.58;
  put(panes, (g) => {
    for (const c of PANES) {
      for (const s of [-1, 1]) { box(g, 0.03, HIGH - LOW, 0.045, walnut, c + s * (PW - 0.014), (HIGH + LOW) / 2, -0.09); box(g, 0.042, HEAD - SILL + 0.08, 0.034, walnut, c + s * (WIDE + 0.021), (HEAD + SILL) / 2, IN + 0.012); }
      for (const y of [LOW + 0.014, HIGH - 0.014]) box(g, PW * 2, 0.03, 0.045, walnut, c, y, -0.09); box(g, WIDE * 2 + 0.13, 0.05, 0.05, walnut, c, HEAD + 0.024, IN + 0.018); box(g, WIDE * 2 + 0.12, 0.034, 0.075, pale, c, SILL - 0.012, IN + 0.022);
      box(g, 0.013, HIGH - LOW, 0.013, lead, c, (HIGH + LOW) / 2, -0.09); for (const y of [1.34, 1.725, 2.11]) box(g, PW * 2, 0.016, 0.014, lead, c, y, -0.09);
      box(g, 0.016, 0.09, 0.022, bright, c + PW - 0.016, 1.62, -0.06); rod(g, [c + PW - 0.016, 1.6, -0.05], [c + PW - 0.05, 1.56, -0.045], 0.007, bright);
    }
  });
  for (const c of PANES) { const hit = new THREE.Mesh(new THREE.PlaneGeometry(PW * 2, HIGH - LOW), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(c, (HIGH + LOW) / 2, 0); panes.add(hit); }
  {   // the wall is as thick as a book is wide, and opens out towards the room
    const g = d.spot(X - 0.03, 0, 0, -Math.PI / 2), lime = paint('plaster', '#8b8670', { under: '#a39a80', worn: 0.4 }), face = new THREE.Shape([[-1.15, 0.77], [1.15, 0.77], [1.15, 2.72], [-1.15, 2.72]].map(([a, b]) => new THREE.Vector2(a, b))), sides: P3[][] = [], sills: P3[][] = [];
    for (const c of PANES) {
      face.holes.push(opening(c - WIDE, SILL, c + WIDE, HEAD)); const near = [OUT, -0.02] as const;
      for (const [z0, z1, w0, w1, l0, l1, h0, h1] of [[...near, PW, PW, LOW, LOW, HIGH, HIGH], [-0.02, IN, PW, WIDE, LOW, SILL, HIGH, HEAD]] as const) {
        sides.push([[c - w0, h0, z0], [c - w1, h1, z1], [c - w1, l1, z1], [c - w0, l0, z0]], [[c + w1, h1, z1], [c + w0, h0, z0], [c + w0, l0, z0], [c + w1, l1, z1]], [[c + w0, h0, z0], [c + w1, h1, z1], [c - w1, h1, z1], [c - w0, h0, z0]]); sills.push([[c + w1, l1, z1], [c + w0, l0, z0], [c - w0, l0, z0], [c - w1, l1, z1]]);
      }
    }
    const skin = new THREE.Shape([[-3.5, -0.3], [3.5, -0.3], [3.5, 4.6], [-3.5, 4.6]].map(([a, b]) => new THREE.Vector2(a, b))); skin.holes.push(...PANES.map((c) => opening(c - PW, LOW, c + PW, HIGH))); add(g, new THREE.ShapeGeometry(skin), navy, 0, 0, OUT);      // its far side, higher than the room, or the sun would look in over the top
    add(g, facets(sides), lime, 0, 0, 0); add(g, facets(sills), pale, 0, 0, 0); add(g, new THREE.ShapeGeometry(face), navy, 0, 0, IN);
    for (const s of [-1, 1]) { box(g, 0.03, 1.97, IN + 0.03, navy, s * 1.135, 1.75, IN / 2 - 0.02); cyl(g, 0.036, 0.036, 1.62, sky, s * 0.39, 1.72, IN + 0.012, 14); for (const y of [0.9, 1.2, 2.24, 2.54]) cyl(g, 0.045, 0.045, 0.022, brass, s * 0.39, y, IN + 0.012, 14); }
    for (const [w, y, out, m] of [[2.34, 2.72, 0.03, navy], [2.42, 2.76, 0.06, walnut], [2.5, 2.805, 0.1, walnut]] as const) box(g, w, 0.048, IN + out + 0.03, m, 0, y, (IN + out) / 2 - 0.015);
  }
  {   // the seat: four doors, a top with a lip, and a squab somebody has sat flat
    const g = d.spot(X - 0.25, 0, 0, -Math.PI / 2), front = new THREE.Group(); box(g, 2.42, 0.68, 0.42, walnut, 0, 0.36, -0.03); front.position.set(0, 0.07, 0.18); g.add(front); panelled(kit, front, { w: 2.42, h: 0.64, n: 4, frame: walnut, field: paint('wood', '#6f4a31', { worn: 0.7, foot: 0.3 }), bar: 0.075 });
    box(g, 2.46, 0.07, 0.46, deep, 0, 0.035, -0.02); box(g, 2.5, 0.028, 0.48, deep, 0, 0.715, -0.005); box(g, 2.56, 0.045, 0.52, pale, 0, 0.7475, 0.01); under(X - 0.27, 0, 0.44, 2.46, 0.8);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.586 + (i % 2 ? -0.19 : 0.19); ball(g, 0.014, bright, x, 0.44, 0.222); add(g, new THREE.TorusGeometry(0.03, 0.0065, 6, 16), bright, x, 0.41, 0.226); }
    add(g, cushion(0.74, 0.075, 0.27, { puff: 0.018, sag: 0.02 }), paint('cloth', '#7c3a2e', { worn: 0.6 }), -0.42, 0.806, 0.12); rod(g, [-0.77, 0.806, 0.252], [-0.07, 0.806, 0.252], 0.007, paint('cloth', '#b08a4c'));
    for (const [i, turn] of [0.1, 0.3, -0.12].entries()) book(g, -0.99, 0.793 + i * 0.044, 0.13, 0.042, 0.28 - i * 0.02, 0.2, [0, turn + Math.PI / 2, Math.PI / 2], [CLOTH[1]!, LEATHER[0]!, PAPER[3]!][i]!, i < 2 ? 0.6 : 0);
    d.lathe(g, [[0, 0], [0.034, 0], [0.044, 0.02], [0.047, 0.09], [0.042, 0.09], [0.038, 0.02], [0, 0.016]], leaf, 0.84, 0.77, 0.13, 22); add(g, new THREE.TorusGeometry(0.026, 0.0065, 6, 14), leaf, 0.893, 0.818, 0.13); cyl(g, 0.041, 0.041, 0.003, dark, 0.84, 0.845, 0.13, 18);
    // A globe in a brass half-ring, under a varnish that has gone yellow
    const LAND: [number, number][][] = [[[52, 60], [96, 42], [150, 40], [168, 62], [140, 92], [122, 118], [100, 112], [72, 84]], [[128, 134], [160, 140], [176, 162], [158, 206], [142, 226], [132, 180]], [[236, 98], [282, 92], [312, 120], [300, 158], [284, 194], [266, 184], [254, 140], [232, 124]], [[238, 78], [262, 46], [330, 36], [420, 40], [456, 62], [428, 92], [398, 126], [366, 118], [340, 130], [312, 104], [280, 84]], [[404, 166], [440, 158], [456, 184], [430, 202], [402, 192]]];
    const map = texture(512, 256, (c, w, h) => { c.fillStyle = '#4e8390'; c.fillRect(0, 0, w, h); c.lineJoin = 'round'; for (const land of LAND) { c.beginPath(); land.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.strokeStyle = '#2f5963'; c.lineWidth = 14; c.stroke(); c.fillStyle = '#cba968'; c.fill(); c.strokeStyle = '#a5793f'; c.lineWidth = 5; c.stroke(); } c.globalAlpha = 0.35; c.strokeStyle = '#2b3b38'; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i <= 12; i++) { c.moveTo(i * w / 12, 0); c.lineTo(i * w / 12, h); } for (let i = 1; i < 6; i++) { c.moveTo(0, i * h / 6); c.lineTo(w, i * h / 6); } c.stroke(); c.globalAlpha = 0.16; c.fillStyle = '#c98a2c'; c.fillRect(0, 0, w, h); c.globalAlpha = 1; });
    d.lathe(g, [[0, 0], [0.095, 0], [0.1, 0.012], [0.07, 0.026], [0.024, 0.036], [0.034, 0.055], [0.016, 0.075], [0, 0.075]], walnut, 0.2, 0.77, 0.12, 24); const world = new THREE.Group(); world.position.set(0.2, 0.985, 0.12); world.rotation.z = 0.4; g.add(world); add(world, new THREE.SphereGeometry(0.125, 28, 20), mat('#ffffff', { map, roughness: 0.4 }), 0, 0, 0, 2.6); add(world, new THREE.TorusGeometry(0.14, 0.008, 8, 40, Math.PI * 1.15), brass, 0, 0, 0).rotation.z = Math.PI * 0.92; for (const s of [-1, 1]) ball(world, 0.014, bright, 0, s * 0.137, 0);
  }
  const near = (from: number, way: number) => (x: number) => 0.42 * Math.exp(-Math.max(0, (x - from) * way) / 0.35);              // the end by the windows has had the sun on it
  bookcase({ x: X - 0.2, z: -2.45, yaw: -Math.PI / 2, w: 1.5, bays: 1, levels: [0.2, 0.62, 1.04, 1.46, 1.88], top: 2.3, wood: walnut, back: deep, fade: near(0.75, -1) }); under(X - 0.2, -2.45, 0.36, 1.5, 0.8);
  bookcase({ x: X - 0.2, z: 2.35, yaw: -Math.PI / 2, w: 1.7, bays: 1, levels: [0.2, 0.62, 1.04, 1.46, 1.88, 2.3], top: 2.72, wood: walnut, back: deep, fade: near(-0.85, 1) }); under(X - 0.2, 2.35, 0.36, 1.7, 0.8);

  const ladder = hotspot('bookshop:ladder', 1, [X - 0.52, 0, 2.0], -Math.PI / 2), strap = paint('leather', '#4d3122', { worn: 0.7 });
  put(ladder, (g) => {
    const lift = new THREE.Group(); lift.rotation.x = -0.1; g.add(lift);
    for (const s of [-1, 1]) { const rail = box(lift, 0.032, 2.66, 0.075, pale, s * 0.222, 1.35, 0.12); rail.rotation.z = s * 0.015; ball(lift, 0.024, bright, s * 0.203, 2.68, 0.12); box(lift, 0.045, 0.05, 0.09, dark, s * 0.24, 0.045, 0.12); }
    for (let i = 0; i < 8; i++) { const y = 0.3 + i * 0.31, w = 0.232 - i * 0.004, hollow = i > 1 && i < 5 ? 0.0135 : 0.018, m = i < 6 ? bare : pale; for (const s of [-1, 1]) rod(lift, [s * w, y, 0.12], [0, y - (0.02 - hollow), 0.12], 0.021, m, hollow); }          // the middle rungs are the ones that get stood on
    for (const y of [0.42, 2.16]) for (const s of [-1, 1]) {
      const z = 0.12 - y * 0.1; box(g, 0.012, 0.055, 0.26, strap, s * 0.25, y, z - 0.1); box(g, 0.012, 0.055, 0.12, strap, s * 0.195, y, z - 0.02); box(g, 0.075, 0.055, 0.012, strap, s * 0.222, y, z + 0.046);
      for (const t of [-1, 1]) { box(g, 0.075, 0.011, 0.014, bright, s * 0.222, y + t * 0.034, z + 0.056); box(g, 0.011, 0.079, 0.014, bright, s * 0.222 + t * 0.032, y, z + 0.056); } rod(g, [s * 0.222 - 0.02, y, z + 0.064], [s * 0.222 + 0.03, y, z + 0.064], 0.005, bright); box(g, 0.05, 0.08, 0.03, brass, s * 0.25, y, z - 0.225);
    }
  }); under(X - 0.42, 2.0, 0.12, 0.5, 0.5);

  // SOUTH: the door, and somebody's oilskin
  const door = hotspot('bookshop:door', 2, [0.5, 0, Z - 0.06], Math.PI); buildDoor(kit, door, '#1f4a55', walnut);
  aged(door);
  bookcase({ x: 2.35, z: Z - 0.2, yaw: Math.PI, w: 1.7, bays: 1, levels: [0.2, 0.62, 1.04, 1.46, 1.88], top: 2.3, wood: walnut, back: deep }); under(2.35, Z - 0.2, 1.7, 0.36, 0.8);
  const hook = hotspot('bookshop:coat', 2, [-1.15, 2.05, Z - 0.1], Math.PI);
  put(hook, (g) => { box(g, 0.56, 0.12, 0.04, walnut, 0, 0.03, -0.01); box(g, 0.6, 0.02, 0.06, walnut, 0, 0.1, 0); for (const x of [-0.2, 0, 0.2]) { cyl(g, 0.026, 0.026, 0.012, dull, x, 0.03, 0.014, 14).rotation.x = Math.PI / 2; add(g, bent([[x, 0.03, 0.01], [x, 0.0, 0.07], [x, 0.0, 0.12], [x, 0.045, 0.145]], 0.011, 14), brass, 0, 0, 0); ball(g, 0.02, bright, x, 0.055, 0.147); } });
  const coat = new THREE.Group(); coat.position.set(0, -0.02, 0.13); hook.add(coat);
  put(coat, (g) => {
    const oilskin = paint('leather', '#cfa437', { roughness: 0.45, worn: 0.4, under: '#e2c578', stain: '#5d4416', relief: 0.3, scale: 3.2 }), seam = paint('leather', '#87621f', { roughness: 0.5, worn: 0.3 }), lining = paint('cloth', '#2b2a30');
    const shape = [[0, 0.075, 0.05], [0.03, 0.15, 0.066], [0.075, 0.225, 0.085], [0.14, 0.25, 0.098], [0.4, 0.222, 0.1], [0.7, 0.265, 0.108], [1, 0.33, 0.115]] as const, across = (v: number, k: 1 | 2) => { const i = Math.max(1, shape.findIndex(([a]) => a >= v)), [a, b] = [shape[i - 1]!, shape[i]!], t = (v - a[0]) / (b[0] - a[0]); return a[k] + (b[k] - a[k]) * t * t * (3 - 2 * t); };
    /** Folds that begin under the arms and are deepest at the hem. */
    const skin = (a: number, v: number): P3 => { const fold = 0.036 * Math.max(0, v - 0.16) ** 0.8 * (Math.cos(a * 7 + 0.6 * Math.sin(v * 5)) + 0.5 * Math.cos(a * 11 + 2)); return [Math.sin(a) * (across(v, 1) + fold), -v * 1.15 + (v > 0.99 ? 0.012 * Math.cos(a * 7) : 0), Math.cos(a) * (across(v, 2) + fold)]; };
    add(g, draped(56, 18, skin), oilskin, 0, 0, 0); add(g, draped(56, 1, (a, v) => { const [x, y, z] = skin(a, 0.965 + v * 0.035); return [x * 1.014, y, z * 1.03]; }), seam, 0, 0, 0);
    /** A piece of cloth sewn on: `where` gives the way round and down for each point of it, `s` the side it is on. */
    const patch = (s: number, where: (u: number, w: number) => [number, number], out: number, m: THREE.Material) => {
      const geo = new THREE.PlaneGeometry(1, 1, 10, 5), p = geo.attributes.position!; for (let i = 0; i < p.count; i++) { const [a, v] = where(s * p.getX(i) + 0.5, 0.5 - p.getY(i)), [x, y, z] = skin(s * a, v); p.setXYZ(i, x + s * Math.sin(a) * out, y, z + Math.cos(a) * out); } geo.computeVertexNormals(); add(g, geo, m, 0, 0, 0);
    };
    for (const s of [-1, 1]) {
      const line = new THREE.CatmullRomCurve3([[0.17, -0.07, 0], [0.265, -0.2, 0.005], [0.315, -0.45, 0.03], [0.335, -0.74, 0.075]].map(([x, y, z]) => new THREE.Vector3(x! * s, y, z)));
      add(g, draped(18, 14, (a, v) => { const p = line.getPoint(v), r = 0.082 - v * 0.018 + 0.005 * Math.cos(a * 3 + v * 17) + 0.004 * Math.sin(v * 26); return [p.x + Math.sin(a) * r, p.y, p.z + Math.cos(a) * r]; }), oilskin, 0, 0, 0);
      cyl(g, 0.07, 0.071, 0.045, seam, s * 0.335, -0.735, 0.074, 18); cyl(g, 0.056, 0.056, 0.006, lining, s * 0.335, -0.759, 0.074, 14); 
      for (const [m, out, more] of [[seam, 0.012, 1], [oilskin, 0.02, 0]] as const) {      // each piece has a darker one under it, a little bigger: its edge and its shadow
        patch(s, (u, w) => [0.3 + 0.6 * u + (u - 0.5) * 0.08 * more, 0.565 + 0.07 * w + 0.022 * more * w], out, m); patch(s, (u, w) => [0.04 + 1.5 * u + w * (0.34 - 0.62 * u + 0.05 * more * (0.5 - u)), 0.028 + w * ((0.125 + 0.022 * more) * (1 - u) + (0.045 + 0.014 * more) * u)], out, m);
      }
    }
    const down = (x: number) => [0.09, 0.2, 0.36, 0.52, 0.68, 0.84, 0.985].map((v): P3 => { const p = skin(x / 0.25, v); return [p[0], p[1], p[2] + 0.004]; }); add(g, bent(down(0.012), 0.0075, 40), seam, 0, 0, 0);
    for (let i = 0; i < 5; i++) { const [x, y, z] = skin(0.2, 0.17 + i * 0.155); cyl(g, 0.02, 0.02, 0.012, dark, x, y, z + 0.008, 14).rotation.x = Math.PI / 2; }
    add(g, draped(28, 2, (a, v) => { const r = 0.082 + v * 0.026 + 0.01 * Math.cos(a); return [Math.sin(a) * r * 1.12, 0.045 - v * 0.085 + 0.016 * Math.cos(a + Math.PI), Math.cos(a) * r * 0.86]; }), oilskin, 0, 0, 0); cyl(g, 0.082, 0.07, 0.012, lining, 0, 0.018, 0, 20); add(g, new THREE.TorusGeometry(0.018, 0.004, 5, 12), dark, 0, 0.045, -0.04);
  });

  // WEST: the four, face out on a railed ledge, and a case for the rest
  works.filter((w) => w.featured).slice(0, SHELVES).forEach((w, i) => {
    const g = hotspot(`work:${w.id}`, 3, [-X + 0.13, 1.72, GAP * (1.5 - i)], Math.PI / 2);
    cover(kit, g, w, { w: 0.56, h: 0.84 }, papers[i]!, leaf).rotation.x = -0.07;
    put(g, (p) => { box(p, 0.7, 0.036, 0.18, walnut, 0, -0.448, 0.03); box(p, 0.64, 0.03, 0.13, deep, 0, -0.478, 0.0); for (const s of [-1, 1]) { rod(p, [s * 0.32, -0.43, 0.108], [s * 0.32, -0.396, 0.108], 0.0085, brass); ball(p, 0.0145, bright, s * 0.32, -0.392, 0.108); add(p, cut([[-0.1, 0], [0.03, 0], [0.02, -0.025], [-0.05, -0.05], [-0.075, -0.1], [-0.1, -0.1]], 0.04), walnut, s * 0.24, -0.492, 0); } rod(p, [-0.32, -0.4, 0.108], [0.32, -0.4, 0.108], 0.008, brass); });
  });
  const shelf = hotspot('bookshop:shelf', 3, [-X + 0.24, 0, 0], Math.PI / 2), BAY = 0.975;
  put(shelf, (g) => {
    box(g, 4.06, 0.05, 0.48, pale, 0, 1.0, 0.01); box(g, 3.98, 0.03, 0.45, deep, 0, 0.963, 0.005); box(g, 3.9, 0.94, 0.02, deep, 0, 0.5, -0.2); box(g, 4.0, 0.085, 0.45, walnut, 0, 0.0425, 0.005); box(g, 3.96, 0.022, 0.436, walnut, 0, 0.095, 0.004);
    for (let i = 0; i <= 4; i++) { const x = (i - 2) * BAY; box(g, 0.05, 0.9, 0.4, walnut, x, 0.5, 0); box(g, 0.085, 0.86, 0.03, walnut, x, 0.52, 0.206); box(g, 0.105, 0.06, 0.042, walnut, x, 0.915, 0.212); box(g, 0.105, 0.09, 0.042, walnut, x, 0.145, 0.212); box(g, 0.03, 0.62, 0.012, deep, x, 0.53, 0.219); }
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * BAY, half = BAY / 2 - 0.04, arch = new THREE.Shape(); arch.moveTo(-half, 0); arch.lineTo(half, 0); arch.lineTo(half, -0.085); arch.quadraticCurveTo(half * 0.8, -0.03, 0, -0.026); arch.quadraticCurveTo(-half * 0.8, -0.03, -half, -0.085); arch.closePath();
      add(g, new THREE.ExtrudeGeometry(arch, { depth: 0.018, bevelEnabled: false, curveSegments: 10 }), walnut, x, 0.95, 0.186);
      for (const y of [0.14, 0.57]) { board(g, BAY - 0.05, 0.4, walnut, x, y, 0); rod(g, [x - half, y + 0.085, 0.198], [x + half, y + 0.085, 0.198], 0.0095, brass); }
      box(g, 0.15, 0.056, 0.012, brass, x, 0.534, 0.205); box(g, 0.118, 0.032, 0.014, leaf, x, 0.534, 0.207);
    }
    for (const [x, y, r] of [[-1.62, 0.146, 0.3], [0.32, 0.57, -0.35], [1.42, 0.146, 0.15]] as const) { box(g, 0.2, 0.006, 0.14, leaf, x, y, 0.06, r); box(g, 0.2, 0.006, 0.14, paint('plain', '#c7b27e'), x + 0.05, y + 0.007, 0.03, r + 0.5); }
  });
  for (let i = 0; i < 4; i++) for (const [y, high] of [[0.14, 0.38], [0.57, 0.36]] as const) { const bay = new THREE.Group(); bay.position.set((i - 1.5) * BAY, y + high / 2, 0); shelf.add(bay); inside(bay, BAY - 0.05, high, 0.38, 0.8); shelf.remove(bay); }
  under(-X + 0.24, 0, 0.44, 3.95, 0.8);
  for (const [bay, y, from, to] of [[0, 0.57, 0, 0.6], [1, 0.57, 0, 0.42], [2, 0.57, 0.5, 0.92], [3, 0.57, 0, 0.92], [0, 0.14, 0.5, 0.92], [1, 0.14, 0, 0.92], [2, 0.14, 0, 0.55], [3, 0.14, 0, 0.36]] as const) {      // some of it is taken; there is plenty of later left
    const left = (bay - 2) * BAY + 0.028, mid = (bay - 1.5) * BAY, top = (x: number) => y - dip(x - mid, BAY - 0.05); shelve(shelf, left + from, left + to, top, undefined, false); if (to < 0.9) book(shelf, left + to + 0.05, top(left + to) + 0.137, 0.02, 0.036, 0.27, 0.2, [0, 0, 0.24], ...binding());
  }

  // The rest of the room
  d.wainscot(X, Z, 0.92, '#1f3a57', '#4e3527', 1.2); aged(d.root, 'boards'); d.doormat(0.5, Z - 0.5);
  {   // a rug in bands, trodden thin from the door to the desk, one corner of it always turned up
    const g = d.spot(0.2, 0.007, 1.2, -0.05), [W, D] = [2.3, 1.5], thread = own(41), geo = new THREE.PlaneGeometry(W, D, 24, 16), p = geo.attributes.position!; for (let i = 0; i < p.count; i++) { const k = Math.max(0, (p.getX(i) / W + p.getY(i) / -D) - 0.72); p.setZ(i, k * k * 1.6 + 0.003); } geo.computeVertexNormals();
    const weave: Draw = (c, w, h) => {
      const frame = (k: number, wide: number, color: string) => { c.fillStyle = color; c.fillRect(k, k, w - k * 2, wide); c.fillRect(k, h - k - wide, w - k * 2, wide); c.fillRect(k, k, wide, h - k * 2); c.fillRect(w - k - wide, k, wide, h - k * 2); }, gem = (x: number, y: number, a: number, b: number, color: string) => { c.fillStyle = color; c.beginPath(); c.moveTo(x, y - b); c.lineTo(x + a, y); c.lineTo(x, y + b); c.lineTo(x - a, y); c.fill(); };
      c.fillStyle = '#254a60'; c.fillRect(0, 0, w, h); frame(0, 22, '#6d2f26'); frame(22, 8, '#c39c5a'); frame(38, 46, '#7f3428'); frame(92, 8, '#c39c5a'); frame(108, 6, '#16293c');
      for (let i = 0; i < 17; i++) for (const y of [61, h - 61]) gem(61 + i * (w - 122) / 16, y, 17, 14, i % 2 ? '#c39c5a' : '#254a60'); for (let i = 1; i < 10; i++) for (const x of [61, w - 61]) gem(x, 61 + i * (h - 122) / 10, 14, 17, i % 2 ? '#254a60' : '#c39c5a');
      for (let i = 0; i < 3; i++) { const x = w * (0.27 + i * 0.23); gem(x, h / 2, 100, 150, '#7f3428'); gem(x, h / 2, 82, 126, '#c39c5a'); gem(x, h / 2, 72, 112, '#1b3447'); gem(x, h / 2, 40, 62, '#a4502f'); gem(x, h / 2, 16, 26, '#d8c08a'); } for (const y of [0.24, 0.76]) for (let i = 0; i < 4; i++) gem(w * (0.155 + i * 0.23), h * y, 26, 36, i % 2 ? '#a4502f' : '#c39c5a');
      for (let y = 0; y < h; y += 4) { c.globalAlpha = 0.05 + thread() * 0.13; c.fillStyle = thread() < 0.5 ? '#0f1a22' : '#c9b48a'; c.fillRect(0, y, w, 3); } for (let i = 0; i < 260; i++) { const y = thread() * h, x = w * 0.62 + (thread() + thread() - 1) * 150; c.globalAlpha = 0.16; c.fillStyle = '#a08c6a'; c.fillRect(x - 34, y, 68, 5); } c.globalAlpha = 1;
    };
    const cloth = add(g, geo, mat('#ffffff', { roughness: 1, map: texture(768, 512, weave) }), 0, 0, 0); cloth.rotation.x = -Math.PI / 2; cloth.castShadow = false; for (const s of [-1, 1]) for (let i = 0; i < 26; i++) box(g, 0.07, 0.004, 0.014, paint('cloth', '#c39c5a'), s * (W / 2 + 0.028), 0.003, (i / 25 - 0.5) * (D - 0.06), (thread() - 0.5) * 0.5).castShadow = false; under(0.2, 1.2, 2.3, 1.5, 0.3);
  }
  d.umbrellas(-0.42, Z - 0.26, ['#8c3a2c', '#5f6d45']); under(-0.42, Z - 0.26, 0.3, 0.3); d.stool(-2.0, Z - 0.42, '#a8764c', 0.46); paint('wood', '#5a3b29').color.set('#8a5f3e');      // (its legs, or they are lost against the boards)
  under(-2.0, Z - 0.42, 0.34, 0.34); d.plant(-3.1, 0, Z - 0.5, 1.2, '#30506a'); under(-3.1, Z - 0.5, 0.4, 0.4);
  for (const [x, y, many, turn] of [[-2.0, 0.485, 5, 0.2], [-2.56, 0.012, 7, -0.25]] as const) for (let i = 0, up: number = y; i < many; i++) { const w = 0.03 + dice() * 0.028; book(scene, x + (dice() - 0.5) * 0.04, up + w / 2, Z - 0.4 + (dice() - 0.5) * 0.03, w, 0.25 + dice() * 0.05, 0.18 + dice() * 0.03, [0, Math.PI + turn + (dice() - 0.5) * 0.7, Math.PI / 2], ...binding()); up += w; } under(-2.56, Z - 0.4, 0.3, 0.22);
  d.picture(-2.3, 1.72, Z - 0.03, Math.PI, 0.74, 0.52, seascape(kit, '#7d8fa8', '#22405a', '#eecf94'));
  {   // a chair turned away from the seat, as if somebody had just got up
    const g = d.spot(2.42, 0, 0.42, -0.5), m = paint('wood', '#94643f', { worn: 0.75, under: '#c49a68' }); under(2.42, 0.42, 0.42, 0.42, 0.6);
    const seat = new THREE.Shape(); seat.moveTo(-0.2, -0.2); seat.lineTo(0.2, -0.2); seat.quadraticCurveTo(0.25, 0.05, 0.225, 0.2); seat.quadraticCurveTo(0, 0.26, -0.225, 0.2); seat.quadraticCurveTo(-0.25, 0.05, -0.2, -0.2); const slab = new THREE.ExtrudeGeometry(seat, { depth: 0.03, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 8 }); slab.rotateX(Math.PI / 2); add(g, slab, m, 0, 0.462, 0);
    add(g, cushion(0.4, 0.06, 0.38, { puff: 0.02, sag: 0.022 }), paint('cloth', '#8c3527', { worn: 0.6, under: '#a4503a' }), 0, 0.5, 0.02);
    const leg: [number, number][] = [[0, 0], [0.013, 0], [0.016, 0.05], [0.022, 0.13], [0.014, 0.15], [0.02, 0.165], [0.024, 0.3], [0.017, 0.4], [0.017, 0.44], [0, 0.44]]; for (const x of [-1, 1]) for (const z of [-1, 1]) { const l = d.lathe(g, leg, m, x * 0.215, 0, z * 0.2, 12); l.rotation.set(z * -0.12, 0, x * 0.12); } for (const s of [-1, 1]) rod(g, [s * 0.195, 0.17, -0.18], [s * 0.195, 0.17, 0.18], 0.012, m); rod(g, [-0.195, 0.175, 0], [0.195, 0.175, 0], 0.012, m);
    const bow = (r: number, thick: number, high: number, a: number) => { const s = new THREE.Shape(); s.absarc(0, 0, r, -Math.PI / 2 - a, -Math.PI / 2 + a, false); s.absarc(0, 0, r - thick, -Math.PI / 2 + a, -Math.PI / 2 - a, true); const o = new THREE.ExtrudeGeometry(s, { depth: high, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 1, curveSegments: 12 }); o.rotateX(Math.PI / 2); return o; };
    add(g, bow(0.42, 0.022, 0.1, 0.56), m, 0, 0.99, 0.15); add(g, bow(0.4, 0.018, 0.035, 0.52), m, 0, 0.7, 0.165); for (const s of [-1, 1]) rod(g, [s * 0.185, 0.45, -0.17], [s * 0.212, 0.94, -0.2], 0.017, m, 0.014); for (const x of [-0.11, -0.037, 0.037, 0.11]) rod(g, [x, 0.46, -0.19], [x * 1.1, 0.9, -0.255 + Math.abs(x) * 0.2], 0.0105, m);
  }
  d.done();

  // light: evening through three slits, a lamp over the desk, and not much else
  scene.add(new THREE.HemisphereLight('#7fa0cc', '#2c2628', 1.0));
  const swing = pendant([0, H, -1.1], '#2b4a69', 6);
  scene.traverse((o) => { if (o instanceof THREE.Mesh && o.geometry instanceof THREE.LatheGeometry && o.material.userData.kind === 'iron') o.rotation.y = Math.PI; });      // the join in its paint goes to the wall
  sideLamp('west', hotspot('bookshop:redlamp', 3, [-X + 0.05, 2.55, 0], Math.PI / 2), 3.4);
  const green = hotspot('bookshop:greenlamp', 1, [X - 0.05, 2.6, -1.4], -Math.PI / 2); sideLamp('east', green, 2.8);
  add(green, new THREE.BoxGeometry(0.33, 0.25, 0.014), paint('iron', '#3a3f40'), 0, -0.235, -0.032);
  const slip = new THREE.PlaneGeometry(0.33, 0.19, 8, 5); { const p = slip.attributes.position!; for (let i = 0; i < p.count; i++) p.setZ(i, 0.45 * Math.max(0, p.getX(i) - p.getY(i) - 0.16) ** 1.3); slip.computeVertexNormals(); }      // stuck on by hand, and one corner has come away
  const label = add(green, slip, kit.print({ map: texture(384, 221, (g, w, h) => { g.fillStyle = '#f1e6c6'; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#120e0b'; g.lineWidth = 3; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 88px serif'; for (const [text, y] of [['DO NOT', 0.29], ['PUT OUT', 0.73]] as const) { g.fillText(text, w / 2, h * y); g.strokeText(text, w / 2, h * y); } }), transparent: true, opacity: 0.5, blending: THREE.NoBlending }), 0, -0.25, -0.022); label.rotation.z = -0.035; label.userData.part = 'label'; label.castShadow = false;
  kit.daylight({ window: new THREE.Vector3(X, 1.72, 0), toward: new THREE.Vector3(X - 2.15, 0, -0.6), color: '#ff7a2e', power: 225, width: 3.2 });
  const wash = new THREE.SpotLight('#ffe2b8', 8, 6.5, 0.85, 0.8, 1.2);   // picture light on the four
  wash.position.set(-0.6, 2.9, 0); wash.target.position.set(-X, 1.45, 0); scene.add(wash, wash.target);
  for (const [color, power, x, y, z] of [['#8f9cc8', 1.6, X - 0.75, 2.1, 0], ['#e6b98c', 8, 0, 2.35, 0], ['#ffb878', 7.5, 1.05, 2.05, 1.75]] as const) { const l = new THREE.PointLight(color, power, 6, 1.5); l.position.set(x, y, z); scene.add(l); }

  books.count = insides.count = n; books.castShadow = books.receiveShadow = insides.receiveShadow = true; scene.add(books, insides);

  scene.traverse((o) => { if (o instanceof THREE.Mesh && [brass, dull, bright, leaf].includes(o.material)) o.castShadow = false; });      // rails, knobs and cards: many together, but each too small to matter
  kit.dropSmallShadows(); kit.fill('indoors');
  return {
    scene, views, hotspots: kit.hotspots,
    update(t, mood) {
      const k = mood.calm ? 0 : 1;
      sea.update(t * k, mood.spare);
      swing(t, mood.calm);
      coat.rotation.z = Math.sin(t * 0.9 + 0.3) * 0.075 * k + 0.03;
      index.update(t, mood);
    },
    where: 'indoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
