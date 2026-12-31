// The composition room: grey going violet, under the workshop. Everything's still plugged in or nearly, and there's dust on all of it.
import * as THREE from 'three';
import type { Work } from '../content/types.ts';
import { buildComputer } from './computer.ts';
import { buildHeadphones } from './headphones.ts';
import { abstract, dressing } from './dressing.ts';
import { makeKit, type Draw } from './kit.ts';
import { buildMidi } from './midi.ts';
import { buildRest } from './rest.ts';
import { buildDoor, buildLadder, buildShell } from './shell.ts';
import { restSign } from './sign.ts';
import { UNTOUCHED, type Outside, type Room, type View } from './types.ts';

const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 1.65] },
  { name: 'east', yaw: -Math.PI / 2, eye: [0, 1.6, 0.1] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.15] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [-0.2, 1.6, 0] },
];

export function buildCompositionRoom(_: Work[], now: Outside = UNTOUCHED): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#15121b');
  const kit = makeKit(scene, 67);
  const { rnd, pick, mat, add, box, cyl, ball, rod, hotspot, texture, strokes, planks, sideLamp, pendant } = kit;
  const X = 3.6, Z = 3.4, H = 2.7;

  const wood = mat('#6b5348', { roughness: 0.6 }), dark = mat('#332b38', { roughness: 0.6 }), black = mat('#1f1c24', { roughness: 0.5 }), steel = mat('#8d889a', { roughness: 0.35, metalness: 0.4 }), brass = mat('#b8904a', { roughness: 0.35, metalness: 0.5 }), card = mat('#a68a6a', { roughness: 0.95 }), paper = mat('#e9e2d2', { roughness: 0.9 });
  const cloth = mat('#ffffff', { roughness: 1, side: THREE.DoubleSide, map: texture(512, 512, strokes('#b9b0c2', ['#a79db3', '#cbc3d1', '#9c92aa', '#c2bacb'], 320, 140)) });
  const wall = mat('#ffffff', { map: texture(1024, 512, strokes('#7f7891', ['#716a84', '#8e879e', '#69627b', '#9a93a9', '#776f8a'], 900, 190)) });
  const boards: Draw = (g, w, h) => { planks(g, w, h); g.globalAlpha = 0.42; g.fillStyle = '#7d7882'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; };
  buildShell(kit, { x: X, z: Z, h: H, wall, floor: mat('#ffffff', { map: texture(1024, 1024, boards, [1.4, 1.4]) }), ceiling: '#4b4850', trim: dark });
  const rug = add(scene, new THREE.CircleGeometry(1.35, 56), mat('#ffffff', { roughness: 1, map: texture(512, 512, (g, w) => { strokes('#5b5468', ['#676075', '#504a5c'], 220, 90)(g, w, w); g.lineWidth = 9; g.strokeStyle = '#a497b8'; for (const r of [228, 206]) { g.beginPath(); g.arc(w / 2, w / 2, r, 0, 6.3); g.stroke(); } }) }), -0.3, 0.008, -0.75); rug.rotation.x = -Math.PI / 2; rug.castShadow = false;

  /** A sheet thrown over a box: flat on top, then straight down in folds to a hem that isn't level. */
  const drape = (p: THREE.Object3D, w: number, d: number, h: number, hem: number, x: number, y: number, z: number, ry = 0) => {
    const N = 56, geo = new THREE.PlaneGeometry(1, 1, N, N), at = geo.attributes.position!, fall = h - hem, turn = rnd() * 6;
    for (let i = 0; i < at.count; i++) {
      const s = at.getX(i) * (w + fall * 2), t = at.getY(i) * (d + fall * 2), ds = Math.max(0, Math.abs(s) - w / 2), dt = Math.max(0, Math.abs(t) - d / 2), down = Math.min(fall, Math.hypot(ds, dt)), a = Math.atan2(t / d, s / w);
      const out = down / fall * (0.022 + 0.05 * (0.5 + 0.5 * Math.sin(a * 13 + turn))), long = 1 + 0.12 * Math.sin(a * 3 + turn) * (down / fall);
      at.setXYZ(i, Math.sign(s) * Math.min(Math.abs(s), w / 2) + Math.cos(a) * out, Math.max(0.012, h - down * long + Math.sin(s * 9 + turn) * Math.cos(t * 7) * 0.006), Math.sign(t) * Math.min(Math.abs(t), d / 2) + Math.sin(a) * out);
    }
    geo.computeVertexNormals(); return add(p, geo, cloth, x, y, z, ry);
  };

  // NORTH: one long table with everything on it
  const DESK = 0.76, CX = -0.55;
  const dusty: Draw = (g, w, h) => {
    strokes('#775d50', ['#6a5146', '#846a5b', '#5e473d'], 200, 170)(g, w, h);
    for (let i = 0; i < 900; i++) { g.globalAlpha = 0.05 + rnd() * 0.12; g.fillStyle = pick(['#d9d0dc', '#c4bacb', '#efe8ee']); g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 30, 3 + rnd() * 9, rnd() * 3, 0, 6.3); g.fill(); } g.globalAlpha = 1;
  };
  const board = box(scene, 3.3, 0.06, 0.98, mat('#ffffff', { roughness: 0.8, map: texture(1024, 320, dusty) }), CX, DESK - 0.03, -2.84);
  board.receiveShadow = true; box(scene, 3.2, 0.1, 0.04, wood, CX, DESK - 0.11, -2.42);
  for (const s of [-1, 1]) for (const z of [-3.24, -2.44]) rod(scene, [CX + s * 1.55, DESK - 0.06, z], [CX + s * 1.55, 0, z], 0.035, dark, 0.026); rod(scene, [CX - 1.55, 0.2, -3.24], [CX + 1.55, 0.2, -3.24], 0.02, dark);
  const pc = hotspot('composition-room:computer', 0, [-0.55, DESK, -2.93]), computer = buildComputer(kit, pc); pc.scale.setScalar(1.12);
  const midi = hotspot('composition-room:midi', 0, [-0.5, DESK, -2.53], 0.03); midi.scale.setScalar(1.22); const keys = buildMidi(kit, midi);
  const phones = hotspot('composition-room:headphones', 0, [-1.66, 0.24, -2.27], 0.2); phones.scale.setScalar(0.5); buildHeadphones(kit, phones); box(scene, 0.05, 0.03, 0.14, steel, -1.66, 0.7, -2.31); box(scene, 0.05, 0.05, 0.02, steel, -1.66, 0.725, -2.24);
  const speaker = (x: number, ry: number) => { const g = new THREE.Group(); g.position.set(x, DESK, -2.98); g.rotation.y = ry; scene.add(g); box(g, 0.32, 0.54, 0.28, black, 0, 0.27, 0); return g; };
  const bare = speaker(-1.63, 0.2); for (const [y, r] of [[0.19, 0.115], [0.41, 0.055]] as const) { const ring = add(bare, new THREE.TorusGeometry(r, 0.014, 10, 36), steel, 0, y, 0.142); ring.castShadow = false; const cone = add(bare, new THREE.ConeGeometry(r, 0.06, 32, 1, true), mat('#5a5266', { side: THREE.DoubleSide }), 0, y, 0.13); cone.rotation.x = -Math.PI / 2; ball(bare, r * 0.34, dark, 0, y, 0.125); } box(bare, 0.31, 0.006, 0.27, paper, 0, 0.543, 0);
  const over = speaker(0.84, -0.2); drape(over, 0.35, 0.31, 0.56, 0.08, 0, 0, 0);
  // Under the table, and in front of it, a bench pushed in
  const bench = new THREE.Group(); bench.position.set(-0.42, 0, -1.98); bench.rotation.y = 0.08; scene.add(bench); box(bench, 0.86, 0.09, 0.34, mat('#4d4066', { roughness: 0.95 }), 0, 0.46, 0); box(bench, 0.8, 0.05, 0.3, wood, 0, 0.39, 0); for (const s of [-1, 1]) for (const z of [-0.12, 0.12]) rod(bench, [s * 0.36, 0.38, z], [s * 0.38, 0, z * 1.15], 0.022, dark);
  for (const [x, w, h] of [[-1.5, 0.5, 0.34], [0.55, 0.56, 0.4]] as const) { box(scene, w, h, 0.42, card, x, h / 2, -2.95, 0.1); box(scene, w + 0.02, 0.012, 0.07, paper, x, h + 0.004, -2.95, 0.1); }
  // Over the table: cables on their hooks, a shelf of boxes that nobody has labelled
  box(scene, 1.5, 0.045, 0.26, wood, -0.55, 2.03, -Z + 0.15); for (const x of [-1.15, 0.05]) box(scene, 0.04, 0.16, 0.2, dark, x, 1.94, -Z + 0.12);
  ['#5c4e78', '#8a7f98', '#74584c', '#5c4e78', '#a08f73', '#8a7f98'].forEach((c, i) => box(scene, 0.19, 0.2 + (i % 3) * 0.03, 0.2, mat(c, { roughness: 0.85 }), -1.14 + i * 0.235, 2.053 + (0.2 + (i % 3) * 0.03) / 2, -Z + 0.15, (rnd() - 0.5) * 0.12));
  for (const [x, r, c] of [[-2.35, 0.2, '#2a2631'], [-2.75, 0.16, '#7a3a48'], [0.62, 0.17, '#3d5a5c']] as const) { rod(scene, [x, 1.75, -Z + 0.02], [x, 1.78, -Z + 0.14], 0.013, brass); const m = mat(c, { roughness: 0.6 }); for (let k = 0; k < 4; k++) { const loop = add(scene, new THREE.TorusGeometry(r - k * 0.012, 0.011, 7, 44), m, x + (k - 1.5) * 0.008, 1.765 - r * 1.18, -Z + 0.07 + k * 0.016); loop.scale.y = 1.2; loop.rotation.z = k * 0.4; loop.castShadow = false; } }
  const spot = hotspot('composition-room:keeper', 0, [1.42, 0, -1.8], -0.24); spot.scale.setScalar(0.98);
  const rest = buildRest(kit, spot);

  // EAST: a calendar that stopped, and what's been put away for good under a sheet
  const calendar = hotspot('composition-room:calendar', 1, [X - 0.07, 1.6, -0.62], -Math.PI / 2);
  const page: Draw = (g, w, h) => {
    strokes('#eae3d4', ['#e0d7c6', '#f3eee2'], 60, 160)(g, w, h); g.fillStyle = '#a7808a'; g.fillRect(0, 0, w, 92); g.fillStyle = '#c0b4b8'; g.globalAlpha = 0.6; g.fillRect(150, 34, 212, 24);
    for (let r = 0; r < 5; r++) for (let d = 0; d < 7; d++) { if (r === 0 && d < 2) continue; g.globalAlpha = 0.18 + rnd() * 0.16; g.fillStyle = d > 4 ? '#a7606a' : '#6a6270'; g.beginPath(); g.ellipse(58 + d * 66, 160 + r * 92, 15, 19, 0, 0, 6.3); g.fill(); }
    const sun = g.createRadialGradient?.(300, 380, 40, 300, 380, 330); if (sun) { sun.addColorStop(0, '#fffaf0'); sun.addColorStop(1, '#fffaf000'); g.globalAlpha = 0.85; g.fillStyle = sun; g.fillRect(0, 92, w, h - 92); } g.globalAlpha = 1;   // bleached worst in the middle
  };
  box(calendar, 0.72, 0.9, 0.012, card, 0, 0, 0); for (let i = 0; i < 4; i++) box(calendar, 0.68, 0.84, 0.004, paper, i * 0.003, -0.012 - i * 0.004, 0.01 + i * 0.004); add(calendar, new THREE.PlaneGeometry(0.67, 0.83), mat('#ffffff', { map: texture(512, 640, page), transparent: true, opacity: 0.5, blending: THREE.NoBlending }), 0.004, -0.012, 0.028).castShadow = false;
  box(calendar, 0.7, 0.05, 0.05, dark, 0, 0.42, 0.02); rod(calendar, [-0.2, 0.44, 0.01], [0, 0.6, 0], 0.005, steel); rod(calendar, [0.2, 0.44, 0.01], [0, 0.6, 0], 0.005, steel); ball(calendar, 0.018, brass, 0, 0.6, 0);
  const curl = add(calendar, new THREE.CylinderGeometry(0.05, 0.05, 0.3, 20, 1, true, 0, 2.2), mat('#e9e2d2', { side: THREE.DoubleSide }), 0.21, -0.42, 0.05); curl.rotation.set(0, 0, Math.PI / 2 - 0.5); curl.castShadow = false;
  box(scene, 0.62, 0.62, 1.5, dark, 3.2, 0.31, 0.72); drape(scene, 0.66, 1.56, 0.66, 0.1, 3.2, 0, 0.72); box(scene, 0.4, 0.2, 0.5, card, 3.22, 0.77, 0.95, 0.25); box(scene, 0.02, 0.006, 0.52, paper, 3.22, 0.873, 0.95, 0.25);
  box(scene, 0.5, 0.42, 0.62, card, 3.22, 0.21, -1.25, 0.12); box(scene, 0.42, 0.3, 0.5, mat('#8f7660', { roughness: 0.95 }), 3.24, 0.57, -1.22, -0.16); for (const [y, z, r] of [[0.424, -1.25, 0.12], [0.724, -1.22, -0.16]] as const) box(scene, 0.44, 0.008, 0.07, paper, 3.22, y, z, r);
  // A microphone stand folded up, with nothing on the end of it
  cyl(scene, 0.17, 0.19, 0.03, black, 2.85, 0.015, 1.9, 32); rod(scene, [2.85, 0.03, 1.9], [2.85, 1.5, 1.9], 0.014, steel); rod(scene, [2.78, 1.18, 1.85], [3.05, 1.82, 2.05], 0.011, steel); ball(scene, 0.034, black, 2.85, 1.38, 1.9); ball(scene, 0.022, black, 3.05, 1.82, 2.05);

  // WEST: foam from end to end, and a stand with one sheet of paper on it
  const foam = hotspot('composition-room:foam', 3, [-X + 0.055, 1.24, 0], Math.PI / 2), SIDE = 0.56, TIPS = 5;
  const tones = ['#5d566f', '#4c465d', '#6d667f', '#554e67'].map((c) => mat(c, { roughness: 1, flatShading: true }));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) {
    if (r === 2 && c > 7) continue;                                // they ran out, or somebody stopped
    const geo = new THREE.PlaneGeometry(SIDE, SIDE, TIPS * 2, TIPS * 2), at = geo.attributes.position!;
    for (let i = 0; i < at.count; i++) if ((i % (TIPS * 2 + 1)) % 2 && Math.floor(i / (TIPS * 2 + 1)) % 2) at.setZ(i, 0.075);
    const tile = add(foam, geo, tones[(r * 3 + c * 5 + Math.floor(c / 3)) % 4]!, (c - 4.5) * (SIDE + 0.006), (r - 1) * (SIDE + 0.006), 0); tile.castShadow = false;
  }
  const stand = hotspot('composition-room:score', 3, [-2.3, 0, -0.42], Math.PI / 2 - 0.16);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; rod(stand, [0, 0.3, 0], [Math.sin(a) * 0.34, 0.012, Math.cos(a) * 0.34], 0.013, black); } rod(stand, [0, 0.12, 0], [0, 1.12, 0], 0.016, black); ball(stand, 0.03, steel, 0, 0.72, 0);
  const desk = new THREE.Group(); desk.position.set(0, 1.3, 0.02); desk.rotation.x = -0.3; stand.add(desk); box(desk, 0.86, 0.6, 0.02, black, 0, 0, 0); box(desk, 0.86, 0.03, 0.09, black, 0, -0.3, 0.045); for (const s of [-1, 1]) box(desk, 0.03, 0.12, 0.03, steel, s * 0.3, -0.24, 0.045);
  const lines: Draw = (g, w, h) => { strokes('#efe8d8', ['#e6dcc8', '#f6f1e6'], 50, 200)(g, w, h); g.fillStyle = '#4a4252'; for (let s = 0; s < 4; s++) for (let i = 0; i < 5; i++) g.fillRect(40, 62 + s * 128 + i * 16, w - 80, 2.5); for (let s = 0; s < 4; s++) { g.fillRect(40, 62 + s * 128, 3, 66); g.fillRect(w - 43, 62 + s * 128, 3, 66); } };
  add(desk, new THREE.PlaneGeometry(0.76, 0.56), mat('#ffffff', { map: texture(768, 566, lines), transparent: true, opacity: 0.5, blending: THREE.NoBlending }), 0, 0.005, 0.016).castShadow = false;
  const sign = add(desk, new THREE.ShapeGeometry(restSign(), 12), mat('#1d1822', { transparent: true, opacity: 0.5, blending: THREE.NoBlending }), -0.27, 0.19, 0.019); sign.scale.setScalar(0.075); sign.castShadow = false;
  const crate = new THREE.Group(); crate.position.set(-3.12, 0, 1.75); scene.add(crate); box(crate, 0.62, 0.36, 0.8, wood, 0, 0.18, 0); for (let i = 0; i < 4; i++) box(crate, 0.46 - i * 0.02, 0.05, 0.34, paper, 0, 0.385 + i * 0.045, -0.1 + rnd() * 0.05, (rnd() - 0.5) * 0.5);

  // SOUTH: the door, the ladder, and more that has been covered up
  buildDoor(kit, hotspot('composition-room:door', 2, [0.55, 0, Z - 0.06], Math.PI), '#6a5f80', wood); buildLadder(kit, hotspot('composition-room:ladder', 2, [-1.2, 0, Z - 0.02], Math.PI), H);
  box(scene, 1.1, 1.0, 0.5, dark, 2.45, 0.5, Z - 0.34); drape(scene, 1.14, 0.54, 1.06, 0.14, 2.45, 0, Z - 0.36); box(scene, 0.9, 0.62, 0.42, card, -2.6, 0.31, Z - 0.32, 0.06); box(scene, 0.6, 0.4, 0.38, mat('#8f7660', { roughness: 0.95 }), -2.68, 0.82, Z - 0.32, -0.12); for (const [y, x, w] of [[0.624, -2.6, 0.92], [1.024, -2.68, 0.62]] as const) box(scene, w, 0.008, 0.07, paper, x, y, Z - 0.32);
  for (let k = 0; k < 4; k++) { const loop = add(scene, new THREE.TorusGeometry(0.19 - k * 0.012, 0.012, 7, 44), black, -2.3 + k * 0.008, 1.62, Z - 0.07 - k * 0.016); loop.scale.y = 1.2; loop.castShadow = false; }

  // Dust in the air, never quite settling
  const SPECKS = 46, dust = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0062, 5, 4), kit.glint({ color: '#e8dcc8', transparent: true, opacity: 0.55 }), SPECKS), put = new THREE.Matrix4(), specks = Array.from({ length: SPECKS }, () => { const a = rnd() * 6.28, r = 1.7 + rnd() * 1.2; return [Math.cos(a) * r, rnd() * 2.3, Math.min(1, Math.sin(a) * r), rnd() * 6.28] as const; });   // not right in front of anyone’s eye
  dust.castShadow = dust.receiveShadow = false; dust.frustumCulled = false; dust.raycast = () => {}; scene.add(dust);
  const settle = (t: number) => { specks.forEach(([x, y, z, a], i) => dust.setMatrixAt(i, put.makeTranslation(x + Math.sin(t * 0.21 + a) * 0.12, 0.1 + (((y - t * 0.022) % 2.3) + 2.3) % 2.3, z + Math.cos(t * 0.17 + a) * 0.1))); dust.instanceMatrix.needsUpdate = true; };

  const swing = pendant([-0.1, H, 0.35], '#5a4d78', 12, 0.12);
  scene.add(new THREE.HemisphereLight('#cfcad8', '#4a4144', 1.3));
  const d = dressing(kit), woods = ['#8a6f5c', '#6b5348', '#a68a6a', '#5b5468', '#9a8472'];
  d.wainscot(X, Z, 0.7, '#6d6580', '#463c50'); d.doormat(0.55, Z - 0.5, '#5b5468'); d.blocks(X - 0.03, 1.62, 1.3, -Math.PI / 2, 9, 7, woods); d.plant(3.1, 0, -2.7, 1.1, '#5b5468', '#6f7a58');
  d.picture(2.3, 1.72, Z - 0.03, Math.PI, 0.5, 0.66, abstract('#cbbfd0', ['#5b5468', '#a497b8', '#b8904a', '#332b38']), '#463c50'); d.stool(1.55, Z - 0.42, '#7a6a92', 0.6);
  d.done();
  sideLamp('west', hotspot('composition-room:redlamp', 3, [-X + 0.05, 2.42, 0], Math.PI / 2), 1.5); sideLamp('east', hotspot('composition-room:greenlamp', 1, [X - 0.05, 2.38, 0], -Math.PI / 2), 1.8);
  const glow = new THREE.PointLight('#b9a2ff', 1.6, 2.6, 1.6); glow.position.set(-0.55, DESK + 0.55, -2.35); scene.add(glow);     // the screen, which nobody ever switched off
  for (const [color, power, x, y, z] of [['#ffdcb0', 3.2, -2.0, 1.8, -0.2], ['#e6d6ff', 2.6, 1.3, 1.7, -0.5]] as const) { const l = new THREE.PointLight(color, power, 5, 1.5); l.position.set(x, y, z); scene.add(l); }
  kit.dropSmallShadows();

  let playing = false;
  const sync = (o: Outside) => { playing = o.playing; keys.jam(!o.lit.includes('composition-room')); };
  sync(now);
  kit.fill('indoors');
  return {
    scene, views, hotspots: kit.hotspots, sync,
    update(t, mood) {
      swing(t, mood.calm); settle(mood.calm ? 0 : t);
      computer.update(t, playing, mood.calm); rest.update(t, mood, playing);
      glow.intensity = playing && !mood.calm ? 1.9 + Math.sin(t * 6.2) * 0.3 : 1.6;
    },
    where: 'indoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
