// The anime room: orange and low, under the screening room. A sofa, a television with nothing on, and somebody who isn't sitting straight.
import * as THREE from 'three';
import type { Work } from '../content/types.ts';
import { buildCase } from './cases.ts';
import { buildCel } from './cel.ts';
import { cover } from './covers.ts';
import { PAPERS } from './papers.ts';
import { dressing, mergeInto } from './dressing.ts';
import { makeKit, type Draw } from './kit.ts';
import { buildKotori } from './kotori.ts';
import { bent, cushion, own } from './shapes.ts';
import { buildDoor, buildLadder, buildShell } from './shell.ts';
import { grained } from './surface.ts';
import { UNTOUCHED, type Outside, type Room, type View } from './types.ts';

const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 2] },
  { name: 'east', yaw: -Math.PI / 2, eye: [-0.5, 1.6, 0] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.15] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [-0.2, 1.6, 0] },
];
const FRAMES = 3, GAP = 1.05, LEAN = 0.17, TV = 17;
const papers = PAPERS['anime-room:west']!;

/** A skin over rounded outlines, from the front one to the back one: how far forward it is, how wide, how high, and how round its corners are. */
function moulded(rings: readonly (readonly [number, number, number, number])[], fine = 5): THREE.BufferGeometry {
  const at: number[] = [], faces: number[] = [], n = 4 * (fine + 1);
  for (const [z, w, h, r] of rings) for (let c = 0; c < 4; c++) for (let i = 0; i <= fine; i++) { const a = (c + i / fine) * Math.PI / 2, sx = c === 0 || c === 3 ? 1 : -1, sy = c < 2 ? 1 : -1; at.push(sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r, z); }
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; faces.push(a, a + n, b, b, a + n, b + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(faces); g.computeVertexNormals(); return grained(g);
}
/** Folded like a paper fan, all the way round. */
function pleated(line: readonly (readonly [number, number])[], folds: number, deep: number): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(line.map(([a, b]) => new THREE.Vector2(a, b)), folds * 2), at = g.attributes.position!;
  for (let i = 0; i < at.count; i++) { const k = 1 + (Math.floor(i / line.length) % 2 ? deep : -deep); at.setX(i, at.getX(i) * k); at.setZ(i, at.getZ(i) * k); } g.computeVertexNormals(); return g;
}

export function buildAnimeRoom(works: Work[], now = UNTOUCHED): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1d120d');
  const kit = makeKit(scene, 1238117142), d = dressing(kit), { paint } = d, dice = own(83);                // the kit's dice stand where they did when her hair and the covers were drawn: anything new rolls its own
  const { rnd, pick, mat, add, box, cyl, ball, rod, hotspot, texture, sideLamp, pendant, under, inside } = kit;
  const X = 3.6, Z = 3.4, H = 2.7, room = [X, Z, H] as const;

  const pine = paint('wood', '#a87a4a', { worn: 0.6, under: '#cba26e' }), oak = paint('wood', '#6b4229', { foot: 0.2, worn: 0.5 }), deep = paint('wood', '#432a1d', { foot: 0.15 }), dark = paint('plain', '#241c1a'), cream = paint('plain', '#dccdaa');
  const brass = paint('brass', '#b58a45'), bright = paint('brass', '#cfa455', { worn: 0.95, roughness: 0.3 }), steel = paint('iron', '#a3a7a4', { metalness: 0.45, roughness: 0.4, worn: 0.2, under: '#6b655c' });
  const rust = paint('cloth', '#a8492c', { worn: 0.5 }), tape = paint('plain', '#d2b878', { roughness: 0.5 });
  /** Parts of one thing that is clicked as a whole: built apart, then put in as a handful of pieces. */
  const put = (into: THREE.Object3D, build: (g: THREE.Group) => void) => { const g = new THREE.Group(); build(g); mergeInto(into, g); };

  const plaster = paint('plaster', '#b87c48', { under: '#cfa878', worn: 0.4, relief: 0.5 });
  buildShell(kit, { x: X, z: Z, h: H, wall: plaster, floor: paint('boards', '#684a2c', { under: '#876440', worn: 0.5, relief: 0.6 }), ceiling: '#4a3526', trim: oak });
  const shift = [[0, 0], [2.6, 7.3], [5.9, 3.1], [9.4, 5.2]] as const;          // north, south, west, east: no two walls have cracked alike
  {   // boards overhead too. Paint gone in patches, on something this dark, would look like a map
    const flat = scene.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh), over = flat.find((o) => o.position.y === H)!; over.material = paint('boards', '#54402f', { under: '#5f4934', worn: 0.3, relief: 0.6, room });
    flat.filter((o) => o.material === plaster).forEach((o, i) => { const g = o.geometry.attributes.grain!; for (let k = 0; k < g.count; k++) g.setXY(k, g.getX(k) + shift[i]![0], g.getY(k) + shift[i]![1]); });
  }
  {   // the walls are papered, in stripes as wide as a hand, and the paper has been up a long time
    const stripe = paint('plaster', '#935e3b', { under: '#c08a58', worn: 0.45, relief: 0.4, room }), run = (long: number, x: number, z: number, yaw: number, [u, v]: readonly [number, number]) => { const g = d.spot(x, 0, z, yaw), n = Math.round(long / 0.36); for (let i = 0; i < n; i++) {
      const x0 = (i + 0.5 - n / 2) * long / n, strip = grained(new THREE.PlaneGeometry(0.17, H - 0.72)), at = strip.attributes.position!, grain = strip.attributes.grain!; for (let k = 0; k < at.count; k++) grain.setXYZW(k, u - at.getY(k) - 0.36, v + x0 + at.getX(k), 0, 0);      // a crack goes from one stripe into the next
      add(g, strip, stripe, x0, (H + 0.72) / 2, 0.004).castShadow = false;
    } };
    run(X * 2, 0, -Z, 0, shift[0]); run(X * 2, 0, Z, Math.PI, shift[1]); run(Z * 2, -X, 0, Math.PI / 2, shift[2]); run(Z * 2, X, 0, -Math.PI / 2, shift[3]);
  }
  {   // a rag rug: old clothes plaited, and the plait sewn round and round. The last of it only goes part of the way round
    const rows = ['#cdb684', '#99522f', '#80452b', '#b98350', '#80452b', '#5d3825', '#d3bd8c', '#99522f', '#4d6b67', '#80452b', '#d3bd8c', '#733c26'], at: number[] = [], uv: number[] = [], faces: number[] = [];
    /** One turn of the plait: two strands that meet in the middle, dark where it goes under the next. `on` says where a place along and across it is. */
    const turn = (on: (along: number, across: number) => [number, number], row: number) => {
      const shade = 0.62 + dice() * 0.38, tone = ((dice() < 0.09 ? 3 : row) + 0.5) / rows.length, n = at.length / 3;
      for (const [e, up, lit] of [[0, 0.1, 0.12], [0.24, 1, 1], [0.72, 0.9, 0.86], [1, 0.1, 0.12]] as const) for (const [w, high] of [[-1, 0.1], [-0.52, 1], [0, 0.7], [0.52, 1], [1, 0.1]] as const) { const [x, z] = on(e - Math.abs(w) * 0.75, w * 0.067); at.push(x, 0.004 + 0.02 * up * high, z); uv.push(tone, shade * lit * (0.3 + 0.7 * high)); }
      for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const c = n + i * 5 + k; faces.push(c, c + 5, c + 1, c + 1, c + 5, c + 6); }
    };
    rows.forEach((_, i) => { const r = 0.07 + i * 0.132, many = Math.max(6, Math.round(r * 6.283 / 0.09)); for (let k = 0; k < many; k++) turn((e, w) => { const a = (k + e) / many * 6.283 + i; return [-0.35 + Math.cos(a) * (r + w), -1.5 + Math.sin(a) * (r + w)]; }, i); });
    for (let k = 0; k < 12; k++) turn((e, w) => { const back = 12 - k - e, a = 1.05 - back * 0.052, full = Math.min(1, Math.max(0, Math.min(k + e, back) / 6)) ** 0.8, r = 1.585 + full * 0.065 + w * (0.08 + full * 0.92); return [-0.35 + Math.cos(a) * r, -1.5 + Math.sin(a) * r]; }, 11);          // both its ends drawn out thin along the turn before
    const dye = texture(rows.length * 8, 64, (g, _, h) => rows.forEach((c, i) => { const f = g.createLinearGradient(0, h, 0, 0), t = new THREE.Color(c); for (const [k, m] of [[0, 0.16], [0.6, 0.8], [1, 1.25]] as const) f.addColorStop(k, `#${t.clone().multiplyScalar(m).getHexString()}`); g.fillStyle = f; g.fillRect(i * 8, 0, 8, h); }));
    const rag = new THREE.BufferGeometry(); rag.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); rag.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rag.setIndex(faces); rag.computeVertexNormals(); add(scene, rag, mat('#ffffff', { map: dye, roughness: 1 }), 0, 0, 0).castShadow = false;
  }

  // NORTH: the television on a long low stand, storyboards over it
  const tv = hotspot('anime-room:tv', 0, [0.1, 0, -2.98]), black = paint('plain', '#171412', { roughness: 0.45 });
  put(tv, (g) => {
    box(g, 2.3, 0.05, 0.5, oak, 0, 0.405, 0); box(g, 2.3, 0.045, 0.5, oak, 0, 0.115, 0); box(g, 2.24, 0.27, 0.02, deep, 0, 0.26, -0.23); for (const x of [-1.127, -0.38, 0.38, 1.127]) box(g, 0.045, 0.27, 0.48, oak, x, 0.26, 0); box(g, 2.31, 0.012, 0.012, brass, 0, 0.405, 0.252);
    for (const x of [-1.0, 1.0]) for (const z of [-0.17, 0.17]) rod(g, [x, 0.1, z], [x * 1.05, 0, z * 1.15], 0.026, deep, 0.015);
    // What is under it: a recorder with its mouth shut, a box with two knobs, and something to play on
    box(g, 0.58, 0.125, 0.36, black, -0.753, 0.2, 0.02); box(g, 0.56, 0.03, 0.012, steel, -0.753, 0.155, 0.203); box(g, 0.24, 0.035, 0.012, dark, -0.84, 0.222, 0.203); box(g, 0.13, 0.03, 0.012, paint('plain', '#5a3a1e'), -0.57, 0.222, 0.203); for (let i = 0; i < 5; i++) box(g, 0.035, 0.014, 0.014, cream, -0.98 + i * 0.05, 0.156, 0.208);
    box(g, 0.5, 0.19, 0.34, paint('painted', '#cdbd98', { worn: 0.4 }), 0, 0.234, 0.02); box(g, 0.24, 0.13, 0.012, deep, -0.1, 0.234, 0.194); for (let i = 0; i < 4; i++) box(g, 0.22, 0.012, 0.014, cream, -0.1, 0.19 + i * 0.03, 0.2); for (const x of [0.09, 0.18]) cyl(g, 0.032, 0.036, 0.03, black, x, 0.235, 0.202, 16).rotation.x = Math.PI / 2;
    const play = paint('painted', '#3b6a8c', { worn: 0.5 }); box(g, 0.48, 0.1, 0.34, play, 0.73, 0.19, 0.02); box(g, 0.3, 0.05, 0.2, play, 0.73, 0.262, 0.0); box(g, 0.2, 0.012, 0.1, dark, 0.73, 0.289, 0.0); for (const x of [0.58, 0.64]) box(g, 0.04, 0.03, 0.014, rust, x, 0.19, 0.194);
    for (const [z, y] of [[-0.12, 0.62], [-0.16, 0.56]] as const) add(g, bent([[-0.96, 0.2, -0.18], [-1.17, 0.15, -0.05 + z * 0.4], [-1.24, 0.3, 0], [-1.16, 0.44, z * 0.6], [-0.86, 0.45, z], [-0.55, 0.47, z], [-0.38, y, -0.2]], 0.0085, 40), black, 0, 0, 0);
    // The set itself: one moulded shell, deep behind, a dished face, a brushed strip with a dial on it and cloth over the loudspeaker
    const s = new THREE.Group(); s.position.set(0, 0.875, 0); g.add(s);
    add(s, moulded([[0.2, 0.98, 0.69, 0.07], [0.238, 1.0, 0.71, 0.08], [0.25, 1.04, 0.75, 0.1], [0.236, 1.08, 0.79, 0.12], [0.2, 1.1, 0.81, 0.13], [-0.03, 1.1, 0.81, 0.13], [-0.045, 1.06, 0.77, 0.12], [-0.15, 0.96, 0.68, 0.12], [-0.29, 0.66, 0.5, 0.1], [-0.33, 0.6, 0.44, 0.08], [-0.335, 0.02, 0.02, 0.005]]), paint('painted', '#a63d20', { worn: 0.55, under: '#d9a679', roughness: 0.42, relief: 0.3 }), 0, 0, 0);
    box(s, 0.99, 0.7, 0.02, black, 0, 0, 0.2); add(s, moulded([[0.206, 0.79, 0.65, 0.12], [0.238, 0.77, 0.63, 0.12], [0.24, 0.74, 0.6, 0.11], [0.212, 0.72, 0.58, 0.1]]), paint('plain', '#cbb98f', { roughness: 0.4 }), -0.09, 0, 0);
    box(s, 0.17, 0.64, 0.014, paint('iron', '#b3aa94', { metalness: 0.5, roughness: 0.4, worn: 0.3 }), 0.4, 0, 0.214);
    cyl(s, 0.066, 0.07, 0.014, black, 0.4, 0.215, 0.224, 24).rotation.x = Math.PI / 2; cyl(s, 0.042, 0.05, 0.035, bright, 0.4, 0.215, 0.244, 14).rotation.x = Math.PI / 2; box(s, 0.014, 0.085, 0.02, black, 0.4, 0.215, 0.268).rotation.z = 0.7;
    cyl(s, 0.028, 0.034, 0.03, bright, 0.4, 0.085, 0.236, 14).rotation.x = Math.PI / 2; box(s, 0.14, 0.3, 0.008, paint('cloth', '#7a6242'), 0.4, -0.145, 0.222); for (let i = 0; i < 5; i++) box(s, 0.012, 0.3, 0.014, deep, 0.344 + i * 0.028, -0.145, 0.228);
    for (const x of [-0.36, 0.36]) for (const z of [-0.06, 0.14]) cyl(s, 0.03, 0.024, 0.04, black, x, -0.42, z, 12);
    d.lathe(s, [[0.075, 0], [0.07, 0.03], [0.03, 0.055], [0, 0.06]], black, 0, 0.4, 0, 18); rod(s, [0, 0.44, 0], [-0.33, 0.69, 0], 0.0115, steel); rod(s, [0, 0.44, 0], [0.13, 0.88, -0.02], 0.0115, steel); rod(s, [0.13, 0.88, -0.02], [0.25, 0.8, 0.02], 0.01, steel); for (const [x, y, z] of [[-0.33, 0.69, 0], [0.25, 0.8, 0.02]] as const) ball(s, 0.017, bright, x, y, z);   // one of them bent
  });
  for (const x of [-0.753, 0, 0.753]) { const bay = new THREE.Group(); bay.position.set(x, 0.26, 0); tv.add(bay); inside(bay, 0.7, 0.24, 0.47, 0.8); } under(0.1, -2.98, 2.2, 0.5, 0.8);
  const noise = texture(256, 160, (g, w, h) => { g.fillStyle = '#5d7fa8'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 5) for (let x = -dice() * 12; x < w;) { const long = 4 + dice() * 17; g.fillStyle = dice() < 0.38 ? '#dcebff' : dice() < 0.5 ? '#1d2f4c' : '#8db1dc'; g.fillRect(x, y, long, 4.4); x += long + dice() * 5; } });
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  {   // the glass stands out in the middle, and its corners are dim
    const glass = new THREE.PlaneGeometry(0.73, 0.59, 20, 16), at = glass.attributes.position!, tone: number[] = [];
    for (let i = 0; i < at.count; i++) { const a = at.getX(i) / 0.365, b = at.getY(i) / 0.295, k = 1 / (1 + 0.075 * a * a * b * b), v = 1 - 0.78 * Math.min(1, (a ** 4 + b ** 4) / 1.7) - 0.14 * (a * a + b * b); at.setXYZ(i, at.getX(i) * k, at.getY(i) * k, 0.034 * (1 - a * a) * (1 - b * b)); tone.push(v, v, v, 1); }
    glass.computeVertexNormals(); glass.setAttribute('color', new THREE.Float32BufferAttribute(tone, 4)); add(tv, glass, kit.glint({ map: noise, color: '#a9ccff', vertexColors: true, transparent: true, side: THREE.DoubleSide }), -0.09, 0.875, 0.214).castShadow = false;
  }
  const board: Draw = (g, w, h) => {
    g.fillStyle = '#efe7d2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4c4038'; g.lineWidth = 3;
    for (let i = 0; i < 4; i++) { const y = 10 + i * 60; g.strokeRect(12, y, 88, 50); g.beginPath(); g.moveTo(12, y + 34); g.lineTo(100, y + 26 + i * 5); g.moveTo(30 + i * 12, y + 34); g.lineTo(38 + i * 12, y + 12); g.lineTo(48 + i * 12, y + 34); g.stroke(); for (let k = 0; k < 3; k++) { g.globalAlpha = 0.5; g.fillStyle = '#4c4038'; g.fillRect(110, y + 8 + k * 14, 40 - k * 9, 4); g.globalAlpha = 1; } }
  };
  put(scene, (all) => {   // drawn sheets, taped up by the corners; one has let go of its tape. Others have hung here before them
    const boards = mat('#ffffff', { map: texture(168, 256, board), transparent: true, opacity: 0.5, blending: THREE.NoBlending, roughness: 0.9 }), hole = paint('plain', '#3a1d10');
    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group(); g.position.set(0.1 + (i - 3) * 0.5, 1.92, -Z + 0.062); all.add(g);
      for (let k = 0; k < 7; k++) ball(g, 0.0085, hole, (dice() - 0.5) * 0.48, k % 2 ? 0.3 + dice() * 0.06 : -0.3 - dice() * 0.12, -0.05);
      const scrap = (x: number, y: number, z: number, long = 0.1) => { box(g, long, 0.034, 0.003, tape, x * 0.165, y * 0.258, z).rotation.z = -x * y * 0.75 + (dice() - 0.5) * 0.3; };
      if (i === 3) { for (const x of [-1, 1]) scrap(x, 1, -0.05, 0.05 + dice() * 0.04); continue; }
      const sheet = new THREE.PlaneGeometry(0.36, 0.55, 6, 9), at = sheet.attributes.position!, loose = i === 1 ? -1 : i === 5 ? 1 : 0; g.rotation.z = (i % 3 - 1) * 0.03;
      for (let k = 0; k < at.count; k++) { const u = Math.max(0, loose * at.getX(k) / 0.18 * 0.6 - at.getY(k) / 0.275 - 0.75); at.setZ(k, loose ? u * u * 0.13 : 0); } sheet.computeVertexNormals(); add(g, sheet, boards, 0, 0, 0).castShadow = false;
      for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) if (!(loose && x === loose && y < 0)) scrap(x, y, 0.004);
    }
  });

  const sofa = hotspot('anime-room:sofa', 0, [-1.95, 0, -1.9], 0.62);
  put(sofa, (g) => {
    const moss = paint('cloth', '#69783f', { worn: 0.7, under: '#a7a868' }), shade = paint('cloth', '#4a5630', { worn: 0.4 }), welt = paint('cloth', '#79834a', { worn: 0.6 });
    box(g, 1.6, 0.15, 0.74, shade, 0, 0.175, 0); rod(g, [-0.78, 0.26, 0.372], [0.78, 0.26, 0.372], 0.011, welt); box(g, 1.62, 0.46, 0.1, shade, 0, 0.44, -0.36).rotation.x = -0.1;
    for (const x of [-0.8, 0.8]) for (const z of [-0.3, 0.3]) d.lathe(g, [[0, 0], [0.018, 0], [0.02, 0.02], [0.036, 0.075], [0.028, 0.1], [0, 0.1]], deep, x, 0, z, 12);
    // Two seats, and one person has only ever sat on the right of them
    for (const s of [-1, 1]) { add(g, cushion(0.76, s < 0 ? 0.19 : 0.17, 0.7, { puff: s < 0 ? 0.06 : 0.01, sag: s < 0 ? 0 : 0.125 }), moss, s * 0.385, s < 0 ? 0.335 : 0.318, 0.035); rod(g, [s * 0.385 - 0.31, 0.325, 0.39], [s * 0.385 + 0.31, 0.325, 0.39], 0.012, welt); }
    for (let i = 0; i < 9; i++) { const tall = 0.27 - (i === 6 ? 0.03 : 0), roll = add(g, new THREE.CapsuleGeometry(0.108, tall - 0.03, 4, 12), moss, (i - 4) * 0.172, 0.55, -0.265); roll.rotation.x = -0.14; roll.scale.z = 0.8; }                              // a back of nine fat rolls
    for (const s of [-1, 1]) {
      box(g, 0.17, 0.3, 0.76, shade, s * 0.87, 0.25, 0.01); const roll = cyl(g, 0.115, 0.115, 0.79, moss, s * 0.885, 0.455, 0.015, 20); roll.rotation.x = Math.PI / 2;
      const face = cyl(g, 0.098, 0.105, 0.02, shade, s * 0.885, 0.455, 0.418, 20); face.rotation.x = Math.PI / 2; for (const r of [0.107, 0.055]) add(g, new THREE.TorusGeometry(r, 0.0085, 5, 22), welt, s * 0.885, 0.455, 0.424); ball(g, 0.018, bright, s * 0.885, 0.455, 0.432);
    }
    const pillow = cushion(0.38, 0.13, 0.36, { round: 0.05, puff: 0.05 }), at = pillow.attributes.position!; for (let i = 0; i < at.count; i++) { const a = at.getX(i) / 0.19, b = at.getZ(i) / 0.18, k = a * a * b * b; at.setXYZ(i, at.getX(i) * (0.9 + 0.17 * k), at.getY(i) * (1 - 0.6 * k), at.getZ(i) * (0.9 + 0.17 * k)); } pillow.computeVertexNormals(); pillow.rotateX(Math.PI / 2);
    const p = add(g, pillow, rust, -0.52, 0.575, -0.09, 0.3); p.rotation.x = -0.32; p.rotation.z = 0.12;
  });
  for (const s of [-0.6, -0.2, 0.2, 0.6]) under(-1.95 + s * Math.cos(0.62), -1.9 - s * Math.sin(0.62), 0.62, 0.72, 0.5);

  // She sits on a cushion of her own. Something under one side of it keeps her from sitting straight.
  const seat = d.spot(-0.62, 0, -1.3, 0.2), blue = paint('cloth', '#35607f', { worn: 0.35, under: '#5f8199' }); d.lathe(seat, [[0, 0.004], [0.36, 0.004], [0.41, 0.03], [0.425, 0.055], [0.41, 0.085], [0.36, 0.106], [0.25, 0.111], [0, 0.111]], blue, 0, 0, 0, 40); add(seat, new THREE.TorusGeometry(0.424, 0.014, 6, 44), cream, 0, 0.056, 0).rotation.x = Math.PI / 2;
  under(-0.62, -1.3, 0.84, 0.84, 0.75);
  const doll = hotspot('anime-room:kotori', 0, [-0.62, 0.11, -1.3], 0.16); doll.scale.setScalar(0.84); doll.userData.thing = true;
  const sewn = new THREE.Group(), kotori = buildKotori(kit, sewn), sync = (o: Outside) => { doll.rotation.z = o.lit.includes('anime-room') ? 0 : -LEAN; }; sync(now);
  {   // she is a hundred and fifty small pieces, and only the lock of hair on top ever moves
    // (the plaits and the petals are a few dots across from here: rounder than this nobody could tell)
    const bead = new THREE.SphereGeometry(1, 10, 7); for (const part of ['braid', 'flower']) sewn.traverse((o) => { if (o.userData.part === part) for (const b of o.children) if (b instanceof THREE.Mesh && b.geometry instanceof THREE.SphereGeometry) { b.geometry.dispose(); b.geometry = grained(bead.clone()); } });
    sewn.updateMatrixWorld(true); let crest!: THREE.Object3D, high = -1; const faces: THREE.Material[] = [];
    sewn.traverse((o) => { if (o instanceof THREE.Mesh) { if (!o.receiveShadow) faces.push(o.material as THREE.Material); } else if (o.children.length && o.matrixWorld.elements[13]! > high) { high = o.matrixWorld.elements[13]!; crest = o; } });
    const neck = new THREE.Group(); neck.applyMatrix4(crest.parent!.matrixWorld); neck.add(crest); mergeInto(doll, sewn); for (const o of doll.children) if (o instanceof THREE.Mesh && faces.includes(o.material as THREE.Material)) o.receiveShadow = false; doll.add(neck);
  }

  const spot = hotspot('anime-room:keeper', 0, [1.42, 0, -1.4], -0.3); spot.scale.setScalar(0.94);
  const cel = buildCel(kit, spot); under(1.42, -1.4, 0.7, 0.7, 0.45);
  {   // a stack of magazines, read, and put back anyhow
    const g = d.spot(2.78, 0, -2.78), tones = [cream, rust, blue, paint('cloth', '#69783f', { worn: 0.7, under: '#a7a868' })]; for (let i = 0; i < 9; i++) { const m = d.spot(0, 0, 0), back = pick(tones); g.add(m); m.position.set((dice() - 0.5) * 0.07, 0.027 + i * 0.05, (dice() - 0.5) * 0.06); m.rotation.y = (rnd() - 0.5) * 0.5; box(m, 0.4, 0.034, 0.29, cream, 0.004, 0, -0.004); for (const s of [-1, 1]) box(m, 0.42, 0.007, 0.3, back, 0, s * 0.02, 0); } under(2.78, -2.78, 0.42, 0.32);
  }
  {   // the lamp behind the sofa: a paper mushroom on a stalk that somebody once leaned on
    const g = d.spot(-2.15, 0, -2.92), cap: [number, number][] = [[0.4, 0], [0.42, 0.035], [0.405, 0.1], [0.345, 0.19], [0.24, 0.27], [0.12, 0.318], [0.035, 0.33]];
    d.lathe(g, [[0, 0], [0.19, 0], [0.195, 0.02], [0.17, 0.045], [0.07, 0.07], [0.03, 0.11], [0.022, 0.16], [0, 0.16]], deep, 0, 0, 0, 28); add(g, bent([[0, 0.12, 0], [0.005, 0.6, 0], [-0.02, 1.0, 0.01], [-0.05, 1.22, 0.02], [-0.03, 1.36, 0.01], [0, 1.46, 0], [0, 1.79, 0]], 0.0165, 30), bright, 0, 0, 0); d.lathe(g, [[0, 0], [0.03, 0], [0.034, 0.02], [0.02, 0.04], [0, 0.05]], brass, 0, 1.798, 0, 16);
    const fold = texture(512, 64, (c, w, h) => { const f = c.createLinearGradient(0, h, 0, 0); f.addColorStop(0, '#ffc67a'); f.addColorStop(0.3, '#f7a850'); f.addColorStop(0.7, '#c46a2a'); f.addColorStop(1, '#6d3414'); c.fillStyle = f; c.fillRect(0, 0, w, h); c.fillStyle = '#5a2a0c'; for (let i = 0; i < 36; i++) { c.globalAlpha = 0.5; c.fillRect(i / 36 * w, 0, 5, h); } c.globalAlpha = 1; });
    add(g, pleated(cap, 36, 0.016), kit.glow({ color: '#8a5a30', emissive: '#ffffff', emissiveMap: fold, emissiveIntensity: 0.76, roughness: 0.95 }), 0, 1.47, 0).castShadow = false; d.lathe(g, [[0.24, 0.16], [0.395, 0]], kit.glint({ color: '#e8a558' }), 0, 1.475, 0).castShadow = false;
    add(g, new THREE.TorusGeometry(0.41, 0.009, 5, 40), deep, 0, 1.475, 0).rotation.x = Math.PI / 2; rod(g, [0.14, 1.5, 0.2], [0.14, 1.27, 0.2], 0.005, brass); ball(g, 0.019, bright, 0.14, 1.26, 0.2); under(-2.15, -2.92, 0.36, 0.36);
  }

  // EAST: the light table, with paints on a shelf above it
  const table = hotspot('anime-room:lightbox', 1, [X - 0.62, 0, 0], -Math.PI / 2), TILT = 0.36;
  const blobs = ['#c8432f', '#e08a34', '#edc64a', '#7ea24a', '#3f8c86', '#3c68a6', '#7a5298', '#d98aa0', '#efe7d2', '#4a3a32'];
  put(table, (g) => {
    box(g, 2.1, 0.055, 0.86, pine, 0, 0.7425, 0); box(g, 2.12, 0.035, 0.035, pine, 0, 0.785, 0.42); for (const x of [-0.95, 0.95]) { for (const z of [-0.34, 0.34]) box(g, 0.075, 0.72, 0.075, oak, x, 0.36, z); box(g, 0.05, 0.06, 0.62, oak, x, 0.2, 0); } box(g, 1.86, 0.06, 0.045, oak, 0, 0.2, 0); for (const z of [-0.36, 0.36]) box(g, 1.86, 0.11, 0.03, oak, 0, 0.66, z);
    for (const x of [-0.46, 0.46]) { box(g, 0.8, 0.09, 0.02, pine, x, 0.66, 0.382); d.lathe(g, [[0, 0], [0.014, 0], [0.014, 0.015], [0.026, 0.026], [0.018, 0.038], [0, 0.04]], bright, x, 0.66, 0.39, 14).rotation.x = Math.PI / 2; } box(g, 0.82, 0.012, 0.012, dark, -0.46, 0.609, 0.382);
    // The box of light, on a ratchet; sheets wait beside it, no two of them straight
    const slope = new THREE.Group(); slope.position.set(-0.18, 0.92, 0.02); slope.rotation.x = TILT; g.add(slope); const rim = paint('painted', '#a5926a', { worn: 0.6, under: '#6b5a40' });
    for (const s of [-1, 1]) { box(slope, 1.18, 0.12, 0.065, rim, 0, -0.035, s * 0.333); box(slope, 0.075, 0.12, 0.61, rim, s * 0.553, -0.035, 0); box(slope, 0.022, 0.13, 0.76, steel, s * 0.602, -0.05, 0); rod(g, [s * 0.625 - 0.18, 0.78, -0.3], [s * 0.625 - 0.18, 1.0, -0.2], 0.013, steel); ball(g, 0.024, bright, s * 0.632 - 0.18, 0.99, -0.2); } box(slope, 1.12, 0.03, 0.62, dark, 0, -0.08, 0);
    for (let i = 0; i < 6; i++) box(slope, 0.68, 0.004, 0.52, i % 2 ? cream : steel, (i - 2.5) * 0.011, 0.024 + i * 0.005, (i % 2) * 0.012 + i * 0.003, (dice() - 0.5) * 0.07);
    box(slope, 0.56, 0.014, 0.045, steel, 0, 0.056, -0.272); for (const [x, w] of [[-0.2, 0.05], [0, 0.022], [0.2, 0.05]] as const) box(slope, w, 0.03, 0.014, black, x, 0.068, -0.272);
    for (let i = 0; i < 9; i++) box(g, 0.34, 0.006, 0.27, i % 3 ? cream : paint('plain', '#bfc9c4'), 0.79 + (dice() - 0.5) * 0.03, 0.774 + i * 0.0065, 0.18 + (dice() - 0.5) * 0.03, (dice() - 0.5) * 0.16);
    d.lathe(g, [[0, 0], [0.058, 0], [0.055, 0.05], [0.062, 0.12], [0.056, 0.12], [0.05, 0.02], [0, 0.02]], blue, 0.6, 0.77, -0.24, 20); for (const [dx, dz, m] of [[-0.03, 0.01, rust], [0.012, -0.02, pine], [0.035, 0.01, deep], [-0.005, 0.03, cream]] as const) { rod(g, [0.6 + dx * 0.7, 0.8, -0.24 + dz], [0.6 + dx * 2.4, 1.06 + dx, -0.26 + dz * 2], 0.009, m); ball(g, 0.017, m === pine ? blue : dark, 0.6 + dx * 2.4, 1.07 + dx, -0.26 + dz * 2).scale.y = 1.7; }
    cyl(g, 0.05, 0.043, 0.1, cream, 0.9, 0.82, -0.2, 20); cyl(g, 0.044, 0.044, 0.004, deep, 0.9, 0.868, -0.2, 20); add(g, new THREE.TorusGeometry(0.03, 0.009, 6, 18), cream, 0.955, 0.82, -0.2);
    for (let i = 0; i < 13; i++) { const c = paint('plain', blobs[Math.floor(dice() * 9)]!), r = 0.009 + dice() * 0.013; if (i % 2) cyl(g, r, r, 0.004, c, -0.95 + dice() * 1.9, 0.771, 0.3 + dice() * 0.08, 10); else box(g, r * 2.6, r * 1.2, 0.004, c, -0.95 + dice() * 1.9, 0.785, 0.439 + i * 0.0003); }
  });
  const slope = new THREE.Group(); slope.position.set(-0.18, 0.92, 0.02); slope.rotation.x = TILT; table.add(slope);
  const tubes = texture(64, 64, (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); for (const [k, c] of [[0, '#8f8c80'], [0.27, '#fffdf2'], [0.5, '#bcb9ab'], [0.73, '#fffdf2'], [1, '#8f8c80']] as const) f.addColorStop(k, c); g.fillStyle = f; g.fillRect(0, 0, w, h); });
  const pane = add(slope, new THREE.PlaneGeometry(1.04, 0.61), kit.glow({ color: '#2b2b28', emissive: '#fffaf0', emissiveMap: tubes, emissiveIntensity: 1.0 }), 0, 0.012, 0); pane.rotation.x = -Math.PI / 2; pane.castShadow = false;
  const hand: Draw = (g, w, h) => {
    g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
    for (let i = 0; i < 5; i++) { g.globalAlpha = 0.16 + i * 0.2; g.strokeStyle = i === 4 ? '#243a66' : '#7d95bd'; g.lineWidth = i === 4 ? 7 : 5; g.save(); g.translate(150, 230); g.rotate(-0.95 + i * 0.24); g.beginPath(); g.moveTo(-16, 0); g.lineTo(-14, -90); g.lineTo(-30, -128); g.moveTo(16, 0); g.lineTo(14, -90); g.lineTo(34, -112); for (const [x, y] of [[-16, -152], [0, -160], [15, -152]] as const) { g.moveTo(x, -104); g.lineTo(x, y); } g.stroke(); g.restore(); }
    g.globalAlpha = 1; g.fillStyle = '#c4552f'; for (const x of [130, 160, 190]) g.fillRect(x - 6, 6, 12, 8);
  };
  // alpha .5 with NoBlending = "keep this sharp" for the paint filter
  const drawn = add(slope, new THREE.PlaneGeometry(0.66, 0.5), kit.glint({ transparent: true, opacity: 0.5, blending: THREE.NoBlending, map: texture(320, 242, hand) }), 0, 0.062, 0); drawn.rotation.x = -Math.PI / 2; drawn.castShadow = false;
  under(X - 0.62, 0, 0.8, 2.0, 0.7);
  {   // paint in jars of every size, wiped off on the rim for years; two of them empty enough to lie down
    const g = d.spot(X - 0.16, 1.62, 0, -Math.PI / 2); box(g, 2.3, 0.04, 0.26, oak, 0, 0, 0); box(g, 2.3, 0.02, 0.018, brass, 0, 0.05, 0.121); for (const x of [-1.0, 0, 1.0]) { box(g, 0.035, 0.2, 0.03, oak, x, -0.12, -0.12); rod(g, [x, -0.2, -0.115], [x, -0.03, 0.09], 0.013, oak); } for (const x of [-1.14, 1.14]) rod(g, [x, 0.01, 0.121], [x, 0.06, 0.121], 0.008, brass);
    const glass = new THREE.LatheGeometry([[0, 0], [0.92, 0], [1, 0.06], [1, 0.74], [0.9, 0.86], [0.76, 0.92], [0.76, 1], [0, 1]].map(([a, b]) => new THREE.Vector2(a, b)), 10), plain = mat('#ffffff', { roughness: 0.35 }), jars = new THREE.InstancedMesh(grained(glass), plain, 20), lids = new THREE.InstancedMesh(grained(new THREE.CylinderGeometry(1, 1, 1, 8)), mat('#ffffff'), 60);
    jars.position.copy(g.position); lids.position.copy(g.position); jars.rotation.y = lids.rotation.y = g.rotation.y; scene.add(jars, lids); jars.castShadow = lids.castShadow = false; jars.receiveShadow = lids.receiveShadow = true;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at = new THREE.Vector3(), size = new THREE.Vector3(), tint = new THREE.Color(); let n = 0, k = 0;
    const lid = (x: number, y: number, z: number, r: number, h: number, c: string, dim = 1, roll = 0) => { lids.setMatrixAt(k, m4.compose(at.set(x, y, z), q.setFromEuler(e.set(0, 0, roll)), size.set(r, h, r))); lids.setColorAt(k++, tint.set(c).multiplyScalar(dim)); };
    for (let i = 0, x = -1.08; x < 1.0; i++) {
      const c = blobs[i * 7 % 10]!, r = 0.04 + dice() * 0.017, tall = 0.09 + dice() * 0.105, flat = i === 5 || i === 12, z = (dice() - 0.5) * 0.06; if (dice() < 0.25) x += 0.05;
      if (flat) { jars.setMatrixAt(n, m4.compose(at.set(x, 0.02 + r, z), q.setFromEuler(e.set(0, 0.25, -Math.PI / 2)), size.set(r, 0.13, r))); lid(x + 0.13, 0.02 + r, z - 0.033, r * 0.82, 0.026, '#cdbd98', 0.8, -Math.PI / 2); x += 0.21; }
      else { x += r; jars.setMatrixAt(n, m4.compose(at.set(x, 0.02, z), q.identity(), size.set(r, tall, r))); if (i % 6 === 3) for (const s of [-1, 1]) rod(g, [x + s * 0.01, 0.1, z], [x + s * 0.045, 0.02 + tall + 0.13, z - 0.02], 0.007, pine); else { lid(x, 0.026 + tall, z, r * 0.86, 0.026, '#cdbd98', 0.75 + dice() * 0.35); lid(x, 0.012 + tall, z, r * 0.89, 0.012, c, 0.9); } for (let s = 0; s < 2; s++) { const a = 0.9 + dice() * 1.4, long = tall * (0.3 + dice() * 0.45); lid(x + Math.cos(a) * r * 0.97, 0.02 + tall * 0.88 - long / 2, z + Math.sin(a) * r * 0.97, 0.0085, long, c, 0.95); } x += r + 0.012 + dice() * 0.03; }
      jars.setColorAt(n++, tint.set(c).multiplyScalar(0.66));
    }
    jars.count = n; lids.count = k;
  }
  for (const [x, z, r, i] of [[2.52, -0.3, 0.03, 0], [2.6, -0.22, 0.014, 0], [2.47, -0.2, 0.012, 0], [2.56, 0.24, 0.022, 5], [2.44, 0.31, 0.03, 5], [2.62, 0.4, 0.016, 2], [2.35, 0.2, 0.012, 5], [2.66, 0.02, 0.022, 3], [2.5, 0.62, 0.02, 1]] as const) { const g = d.spot(x, 0.002, z, i); cyl(g, r, r, 0.003, paint('plain', `#${new THREE.Color(blobs[i]!).multiplyScalar(0.3).getHexString()}`), 0, 0, 0, 12).scale.x = 1.4; }

  // WEST: the three posters and the tapes
  works.filter((w) => w.featured).slice(0, FRAMES).forEach((w, i) => {
    const g = hotspot(`work:${w.id}`, 3, [-X + 0.1, 1.58, GAP * (1 - i)], Math.PI / 2); cover(kit, g, w, { w: 0.8, h: 1.185 }, papers[i]!, dark);
    put(g, (f) => { for (const s of [-1, 1]) { box(f, 0.05, 1.27, 0.055, pine, s * 0.425, 0, 0); box(f, 0.8, 0.05, 0.055, pine, 0, s * 0.61, 0); box(f, 0.012, 1.19, 0.012, deep, s * 0.396, 0, 0.018); box(f, 0.79, 0.012, 0.012, deep, 0, s * 0.589, 0.018); for (const t of [-1, 1]) ball(f, 0.011, bright, s * 0.425, t * 0.61, 0.03); } });
  });
  const chest = hotspot('anime-room:tapes-chest', 3, [-X + 0.28, 0, 0], Math.PI / 2);
  put(chest, (g) => {
    const tapes = new THREE.Group(); buildCase(kit, tapes, { long: 3.3, tall: 0.72, rows: 2, thick: [0.05, 0.075], colors: ['#2c2a2c', '#3a3434', '#4d3a30', '#e2d6bb', '#2f3f4a', '#8d3f2c', '#cbb78e'], wood: pine, back: oak, lip: brass });
    const all = tapes.children.find((o): o is THREE.InstancedMesh => o instanceof THREE.InstancedMesh)!, label = new THREE.InstancedMesh(grained(new THREE.BoxGeometry(1, 1, 0.004)), mat('#ffffff'), all.count * 2), m4 = new THREE.Matrix4(), at = new THREE.Vector3(), q = new THREE.Quaternion(), size = new THREE.Vector3(), tint = new THREE.Color(); let n = 0;
    for (let i = 0; i < all.count; i++) {      // a paper strip on every spine with a number on it, and a gap where the seventh was
      all.getMatrixAt(i, m4); m4.decompose(at, q, size); if (i === 6) { all.setMatrixAt(i, m4.compose(at, q, size.setScalar(0))); continue; } if (dice() < 0.09) { at.z += 0.022; all.setMatrixAt(i, m4.compose(at, q, size)); }
      const w = size.x, h = size.y, z = at.z + 0.171, y = at.y; label.setMatrixAt(n, m4.compose(at.set(at.x, y + h * 0.06, z), q, size.set(w * 0.66, h * 0.6, 1))); label.setColorAt(n++, tint.set('#d8ccab').multiplyScalar(0.72 + dice() * 0.4));
      label.setMatrixAt(n, m4.compose(at.set(at.x, y + h * (0.12 + dice() * 0.1), z + 0.002), q, size.set(w * 0.3, h * 0.13, 1))); label.setColorAt(n++, tint.set(dice() < 0.2 ? '#8d2f20' : '#2a2422'));
    }
    label.count = n; label.castShadow = false; label.receiveShadow = true; chest.add(all, label); g.add(tapes); for (const y of [0.09, 0.4]) box(g, 3.28, 0.05, 0.014, pine, 0, y, 0.217); box(g, 3.34, 0.03, 0.5, pine, 0, 0.752, 0.005); box(g, 3.2, 0.05, 0.4, deep, 0, 0.02, 0);
  });
  for (let i = 0; i < 3; i++) for (const y of [0.235, 0.545]) { const bay = new THREE.Group(); bay.position.set((i - 1) * 1.09, y, 0.01); chest.add(bay); inside(bay, 1.04, 0.3, 0.42, 0.7); } under(-X + 0.28, 0, 0.44, 3.3, 0.75);

  // SOUTH: the door, the ladder, and boxes nobody has unpacked
  const door = hotspot('anime-room:door', 2, [0.55, 0, Z - 0.06], Math.PI), ladder = hotspot('anime-room:ladder', 2, [-1.2, 0, Z - 0.02], Math.PI); buildDoor(kit, door, '#c26a34', oak); door.traverse((o) => { o.castShadow = false; });      // flat to the wall: nobody sees what it throws
  put(ladder, (g) => { buildLadder(kit, g, H); ladder.userData.way = g.userData.way; });
  const card = paint('cloth', '#9c7446', { worn: 0.5, under: '#c49c68', foot: 0.12, relief: 0.4 }), edge = paint('plain', '#c9a874'), strip = paint('plain', '#ad8a55', { roughness: 0.5 });
  for (const [x, y, z, w, h, a, open] of [[2.3, 0, 2.95, 0.7, 0.5, 0.06, false], [2.38, 0.5, 2.98, 0.56, 0.4, -0.12, true], [2.98, 0, 2.72, 0.46, 0.4, 0.2, false]] as const) {
    const g = d.spot(x, y, z, a), D = 0.5; for (const s of [-1, 1]) { box(g, w, h, 0.012, card, 0, h / 2, s * (D / 2 - 0.006)); box(g, 0.012, h, D - 0.024, card, s * (w / 2 - 0.006), h / 2, 0); } box(g, w - 0.03, 0.012, D - 0.03, open ? dark : card, 0, open ? h * 0.6 : h - 0.02, 0);
    if (open) for (const [s, lean] of [[-1, 0.75], [1, 1.05]] as const) { const f = new THREE.Group(); f.position.set(0, h, s * D / 2); f.rotation.x = s * lean; g.add(f); box(f, w - 0.01, 0.23, 0.01, card, 0, 0.115, 0); box(f, w - 0.01, 0.008, 0.013, edge, 0, 0.23, 0); }
    else { for (const s of [-1, 1]) box(g, w - 0.004, 0.012, D / 2 - 0.006, card, 0, h + 0.003, s * (D / 4 + 0.001)); box(g, 0.075, 0.004, D + 0.01, strip, 0, h + 0.011, 0); box(g, 0.075, 0.16, 0.004, strip, 0, h - 0.07, -D / 2 - 0.003); box(g, 0.05, 0.004, 0.09, strip, w / 2 - 0.03, h + 0.011, -D / 2 + 0.05, 0.4); }
    if (!y) under(x, z, w, D, 0.65);
  }

  d.wainscot(X, Z, 0.7, '#5c3822', '#74492c'); d.doormat(0.55, Z - 0.5, '#8a5a34'); d.fan(-2.5, Z - 0.55, Math.PI + 0.35, '#7fa8a0'); d.rolls(-1.85, Z - 0.34, '#35607f', ['#d8ccab', '#b03f2c', '#d9b344', '#74934a', '#d8ccab']); d.plant(3.1, 0, -1.75, 1.1, '#35607f'); d.stool(2.35, -1.05, '#b03f2c', 0.46); d.stool(2.3, 1.15, '#3a7a74', 0.46);
  for (const [x, z, s] of [[3.1, -1.75, 0.38], [2.35, -1.05, 0.36], [2.3, 1.15, 0.36], [-1.85, Z - 0.34, 0.36], [-2.5, Z - 0.55, 0.36]] as const) under(x, z, s, s);
  for (const s of [-1, 1]) {   // two boards with colour sketches pinned to them, one on each side of the light table
    const g = d.spot(X - 0.03, 1.5, s * 1.95, -Math.PI / 2); box(g, 0.98, 0.72, 0.03, paint('cloth', '#a87f4c', { worn: 0.6 }), 0, 0, 0.015); for (const y of [-1, 1]) box(g, 1.05, 0.045, 0.05, oak, 0, y * 0.37, 0.02); for (const x of [-1, 1]) box(g, 0.045, 0.76, 0.05, oak, x * 0.5, 0, 0.02);
    const tones = ['#7fb0c9', '#e6a15a', '#d98aa0', '#7ea24a', '#edc64a', '#5a6f9a']; for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * 0.31, y = i < 3 ? 0.17 : -0.17, p = box(g, 0.25, 0.2 + (i % 2) * 0.05, 0.004, cream, x, y, 0.034); p.rotation.z = (i * s % 3) * 0.05; const c = box(g, 0.2, 0.1, 0.004, paint('plain', tones[(i + (s > 0 ? 2 : 0)) % 6]!), x, y + 0.02, 0.038); c.rotation.z = p.rotation.z; if (i % 2) ball(g, 0.012, bright, x, y + 0.1, 0.045); else box(g, 0.08, 0.03, 0.003, tape, x + 0.01, y + 0.105, 0.042).rotation.z = 0.12; }
  }
  {   // paper lanterns on a string over the way out
    const ribs = texture(16, 160, (c, w, h) => { const f = c.createLinearGradient(0, 0, 0, h); for (const [k, tone] of [[0, '#4a3a2e'], [0.45, '#ffffff'], [0.7, '#e8dccb'], [1, '#6a5442']] as const) f.addColorStop(k, tone); c.fillStyle = f; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2416'; c.globalAlpha = 0.62; for (let i = 1; i < 7; i++) c.fillRect(0, i / 7 * h - 3, w, 5); c.globalAlpha = 1; });
    const paper = new Array(5).fill(0).map((_, i) => { const c = ['#f2b35c', '#e0744a', '#eed39c', '#dd8d8d', '#a9c088'][i]!; return kit.glow({ color: `#${new THREE.Color(c).multiplyScalar(0.3).getHexString()}`, emissive: c, emissiveMap: ribs, emissiveIntensity: 0.8, roughness: 0.95 }); });
    const line: [number, number][] = [[0.045, -0.095]]; for (let i = 0; i < 7; i++) { const y = (i + 0.5) / 7 * 2 - 1; line.push([0.125 * Math.sqrt(1 - y * y * 0.86) + 0.006, y * 0.092], [0.125 * Math.sqrt(1 - Math.min(1, ((i + 1) / 7 * 2 - 1) ** 2) * 0.86), ((i + 1) / 7 * 2 - 1) * 0.092]); }
    let from: [number, number, number] = [3.4, 2.52, Z - 0.3]; for (const [x, wall] of [[3.4, X], [-0.3, 0]] as const) { const end: [number, number, number] = wall ? [wall - 0.09, 2.56, Z - 0.22] : [x - 0.05, 2.57, Z - 0.09]; rod(d.root, [x, 2.52, Z - 0.3], end, 0.006, dark); const peg = d.spot(wall || end[0], end[1], wall ? end[2] : Z, wall ? -Math.PI / 2 : Math.PI); cyl(peg, 0.045, 0.05, 0.02, deep, 0, 0, 0.01, 16).rotation.x = Math.PI / 2; rod(peg, [0, 0, 0.01], [0, 0.012, 0.11], 0.013, bright); ball(peg, 0.023, bright, 0, 0.014, 0.115); } for (let i = 1; i <= 12; i++) { const k = i / 12, to: [number, number, number] = [3.4 - k * 3.7, 2.52 - Math.sin(k * Math.PI) * 0.1, Z - 0.3]; rod(d.root, from, to, 0.006, dark); from = to; if (i % 2 && i < 12) { const y = to[1] - 0.135 - (i % 4 === 1 ? 0.02 : 0); d.lathe(d.root, line, paper[(i - 1) / 2 % 5]!, to[0], y, to[2], 18).castShadow = false; for (const s of [-1, 1]) cyl(d.root, 0.047, 0.047, 0.018, deep, to[0], y + s * 0.098, to[2], 14); rod(d.root, [to[0], y + 0.1, to[2]], to, 0.004, dark); } }
  }
  d.done();

  // Light: a tired orange evening from the lamp behind the sofa and the one overhead, and in it a blue one and a white one
  scene.add(new THREE.HemisphereLight('#dcb08c', '#7d6050', 0.7));
  const swing = pendant([0.1, H, -0.6], '#8a3f24', 8, 0.12);
  sideLamp('west', hotspot('anime-room:redlamp', 3, [-X + 0.05, 2.42, 0], Math.PI / 2), 1.6, { age: 0.6 }); sideLamp('east', hotspot('anime-room:greenlamp', 1, [X - 0.05, 2.35, 0], -Math.PI / 2), 1.8, { age: 0.4 });
  const low = new THREE.SpotLight('#ffb060', 38, 7, 1.12, 0.7, 1.3); low.position.set(-2.15, 1.42, -2.9); low.target.position.set(-0.9, 0, -1.5); scene.add(low, low.target); kit.still(low);
  const wash = new THREE.SpotLight('#ffdfb4', 11, 6, 0.85, 0.8, 1.2); wash.position.set(-0.7, 2.6, 0); wash.target.position.set(-X, 1.3, 0); scene.add(wash, wash.target);
  const point = (color: string, power: number, [x, y, z]: [number, number, number], far: number, part?: string) => { const l = new THREE.PointLight(color, power, far, 1.5); l.position.set(x, y, z); if (part) l.userData.part = part; scene.add(l); return l; };
  point('#ffb566', 2.2, [-2.15, 1.75, -2.75], 3); point('#f2f4ff', 4.4, [2.62, 1.14, 0.05], 3.8, 'lightbox'); point('#ffc484', 3.8, [1.1, 1.8, 2.25], 9);
  const blueLight = new THREE.SpotLight('#6ea6ff', TV, 4.5, 1.32, 1, 1.4); blueLight.userData.part = 'tv'; blueLight.position.set(0, 1.0, -2.55); blueLight.target.position.set(-0.25, 0, -1.6); scene.add(blueLight, blueLight.target);
  kit.dropSmallShadows();

  kit.fill('indoors');
  return {
    scene, views, hotspots: kit.hotspots, sync,
    update(t, mood) {
      const s = mood.calm ? 0 : t;
      noise.offset.set(-(s * 0.35) % 1, (Math.floor(s * 12) * 0.37) % 0.06);                       // it only ever drifts one way
      blueLight.intensity = TV * (1 + (Math.sin(s * 7.3) * 0.06 + Math.sin(s * 17.1) * 0.05));
      swing(t, mood.calm); cel.update(t, mood); kotori.update(t, mood.calm);
    },
    where: 'indoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
