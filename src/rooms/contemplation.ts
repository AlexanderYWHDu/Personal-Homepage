// The contemplation room: green going on black, under the bookshop. A single chair and lamp, and three drawers.
import * as THREE from 'three';
import type { Work } from '../content/types.ts';
import { buildCase } from './cases.ts';
import { cover, type Paper } from './covers.ts';
import { abstract, dressing } from './dressing.ts';
import { makeKit, type Draw } from './kit.ts';
import { buildDoor, buildLadder, buildShell } from './shell.ts';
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

export function buildContemplation(works: Work[]): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a120e');
  const kit = makeKit(scene, 83);
  const { rnd, pick, mat, add, box, cyl, ball, rod, hotspot, texture, strokes, planks, sideLamp, throwing } = kit;
  const X = 3.6, Z = 3.4, H = 2.7;

  const wood = mat('#5b3a26', { roughness: 0.55 }), dark = mat('#33231a', { roughness: 0.6 }), black = mat('#1d1b19', { roughness: 0.5 }), brass = mat('#b8904a', { roughness: 0.35, metalness: 0.5 }), worn = mat('#e6c987', { roughness: 0.2, metalness: 0.45 });
  const felt = mat('#2f6149', { roughness: 0.95 }), cream = mat('#e8dfc6', { roughness: 0.8 }), leather = mat('#7a3326', { roughness: 0.5 });
  const wall = mat('#ffffff', { map: texture(1024, 512, strokes('#2b4a3b', ['#223d31', '#355a48', '#1f362c', '#3f6650', '#2a463c'], 900, 190)) });
  const boards: Draw = (g, w, h) => { planks(g, w, h); g.globalAlpha = 0.35; g.fillStyle = '#26201a'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; };
  buildShell(kit, { x: X, z: Z, h: H, wall, floor: mat('#ffffff', { map: texture(1024, 1024, boards, [1.4, 1.4]) }), ceiling: '#1c2b24', trim: dark });
  const rug = add(scene, new THREE.CircleGeometry(1.5, 56), mat('#ffffff', { roughness: 1, map: texture(512, 512, (g, w) => { strokes('#1f4a3a', ['#28594a', '#193c30'], 200, 90)(g, w, w); g.lineCap = 'round'; g.lineWidth = 12; g.strokeStyle = '#a98f56'; g.beginPath(); g.arc(w / 2, w / 2, 226, 0.4, 5.9); g.stroke(); }) }), 0.5, 0.008, -0.55); rug.rotation.x = -Math.PI / 2; rug.castShadow = false;

  // NORTH: three drawers side by side in one chest, and a circle somebody nearly finished
  const chest = new THREE.Group(); chest.position.set(-1.0, 0, -2.98); scene.add(chest);
  box(chest, 2.86, 0.07, 0.72, wood, 0, 1.05, 0); box(chest, 2.8, 0.66, 0.62, dark, 0, 0.69, -0.03); box(chest, 2.86, 0.06, 0.7, wood, 0, 0.35, 0); for (const x of [-1.34, 1.34]) for (const z of [-0.28, 0.28]) rod(chest, [x, 0.34, z], [x * 1.02, 0, z], 0.04, wood, 0.028);
  /** A card in a brass holder; `ink` presses harder. */
  const label = (text: string, paper: string, ink: number) => mat('#ffffff', { transparent: true, opacity: 0.5, blending: THREE.NoBlending, map: texture(384, 192, (g, w, h) => {
    strokes(paper, [paper, '#cdbb8c'], 14, 90)(g, w, h); g.fillStyle = g.strokeStyle = '#241c16'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = ink;
    g.font = '700 54px "Noto Serif SC Variable", Georgia, serif';
    const lines = text.split('\n'); lines.forEach((line, i) => { const y = h / 2 + (i - (lines.length - 1) / 2) * 62; g.fillText(line, w / 2, y); if (ink) g.strokeText(line, w / 2, y); });
  }) });
  const drawer = (talk: string, x: number, out: number, card: THREE.Material, pull: THREE.Material) => {
    const g = hotspot(talk, 0, [-1.0 + x, 0.69, -2.66 + out]);
    box(g, 0.86, 0.56, 0.04, wood, 0, 0, 0.02); box(g, 0.76, 0.46, 0.012, dark, 0, 0, 0.042); box(g, 0.74, 0.44, 0.014, wood, 0, 0, 0.046); if (out) { box(g, 0.8, 0.48, out + 0.2, dark, 0, -0.02, -(out + 0.2) / 2); }
    box(g, 0.42, 0.22, 0.012, brass, 0, 0.08, 0.056); add(g, new THREE.PlaneGeometry(0.37, 0.185), card, 0, 0.08, 0.064).castShadow = false;
    for (const s of [-1, 1]) ball(g, 0.024, brass, s * 0.11, -0.12, 0.066); const ring = add(g, new THREE.TorusGeometry(0.11, 0.015, 10, 28, Math.PI), pull, 0, -0.12, 0.078); ring.rotation.set(0.25, 0, Math.PI);
    return g;
  };
  drawer('contemplation:answered', -0.92, 0, label('ANSWERED', '#d8c593', 0), worn);
  const full = drawer('contemplation:unanswered', 0, 0.12, label('NOT YET\nANSWERED', '#d8c593', 0), brass);
  for (let i = 0; i < 16; i++) { const slip = box(full, 0.1 + rnd() * 0.12, 0.004, 0.14, i % 3 ? cream : mat('#d6c391'), -0.32 + i * 0.043, 0.27 + rnd() * 0.05, -0.05 + rnd() * 0.05, (rnd() - 0.5) * 0.8); slip.rotation.x = (rnd() - 0.5) * 1.3; slip.rotation.z = (rnd() - 0.5) * 0.9; }
  drawer('contemplation:unasked', 0.92, 0, label('BETTER\nNOT ASKED', '#f4eedb', 5), mat('#8d7444', { roughness: 0.75, metalness: 0.2 }));
  const circle = add(scene, new THREE.PlaneGeometry(1.0, 0.86), mat('#ffffff', { map: texture(512, 440, (g, w, h) => {
    strokes('#e5dcc2', ['#d8cda9', '#eee6cf'], 60, 160)(g, w, h); g.lineCap = 'round'; g.strokeStyle = '#1c1a18';
    for (let k = 0; k < 26; k++) { g.globalAlpha = 0.3 + rnd() * 0.5; g.lineWidth = 2 + rnd() * 5; g.beginPath(); g.arc(w / 2 + (rnd() - 0.5) * 5, h / 2 + (rnd() - 0.5) * 5, 126 + k * 1.35, -0.55 + rnd() * 0.16, 4.95 - rnd() * 0.55 + k * 0.012); g.stroke(); } g.globalAlpha = 1;
  }) }), -1.0, 1.69, -Z + 0.075); circle.castShadow = false; for (const s of [-1, 1]) { box(scene, 0.05, 0.96, 0.05, dark, -1.0 + s * 0.52, 1.69, -Z + 0.07); box(scene, 1.09, 0.05, 0.05, dark, -1.0, 1.69 + s * 0.455, -Z + 0.07); }
  ['#7a3326', '#2f6149', '#b8904a'].forEach((c, i) => box(scene, 0.3 - i * 0.03, 0.05, 0.21, mat(c, { roughness: 0.6 }), -2.2, 1.11 + i * 0.053, -3.0, (rnd() - 0.5) * 0.5));

  const spot = hotspot('contemplation:keeper', 0, [1.3, 0, -1.72], -0.2); spot.scale.setScalar(0.96);
  const whether = buildWhether(kit, spot);
  /** What stands against a wall, where its shadow wouldn't be seen: it costs too much to draw six times over. */
  const flat: THREE.Object3D[] = [];
  const SPINES = ['#4a2a20', '#2f4a3c', '#6b5a35', '#22302a', '#7d4a34', '#b7a271', '#33313a'], tomes = (x: number, z: number, yaw: number, long: number, tall: number, rows: number) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g); buildCase(kit, g, { long, tall, rows, thick: [0.03, 0.07], colors: SPINES, wood: dark, back: black, lip: brass }); flat.push(g); };
  tomes(2.62, -Z + 0.27, 0, 1.5, 2.1, 5);

  // EAST: the chair, the table and the only lamp; behind them a board that has been wiped
  const table = new THREE.Vector3(2.72, 0, -0.62);
  cyl(scene, 0.36, 0.36, 0.045, wood, table.x, 0.7, table.z, 40); cyl(scene, 0.035, 0.05, 0.66, dark, table.x, 0.35, table.z, 20); cyl(scene, 0.22, 0.25, 0.035, dark, table.x, 0.018, table.z, 32); for (let i = 0; i < 4; i++) cyl(scene, 0.018, 0.018, 0.02, brass, table.x + Math.cos(i * 1.57 + 0.8) * 0.19, 0.04, table.z + Math.sin(i * 1.57 + 0.8) * 0.19, 10);
  const candle = hotspot('contemplation:candle', 1, [table.x + 0.02, 0.7225, table.z - 0.04]);
  cyl(candle, 0.12, 0.13, 0.02, brass, 0, 0.01, 0, 36); for (let i = 0; i < 4; i++) cyl(candle, 0.014, 0.014, 0.012, black, Math.cos(i * 1.57 + 0.5) * 0.095, 0.025, Math.sin(i * 1.57 + 0.5) * 0.095, 8);
  rod(candle, [0, 0.02, 0], [0, 0.2, 0], 0.02, brass, 0.014); ball(candle, 0.032, brass, 0, 0.11, 0); cyl(candle, 0.09, 0.05, 0.03, brass, 0, 0.21, 0, 30); cyl(candle, 0.032, 0.034, 0.16, cream, 0, 0.3, 0, 20).castShadow = false;
  const flame = add(candle, new THREE.SphereGeometry(0.034, 16, 14), new THREE.MeshStandardMaterial({ color: '#fff0c0', emissive: '#ffcf7a', emissiveIntensity: 3.2 }), 0, 0.435, 0); flame.scale.set(0.75, 1.75, 0.75); flame.castShadow = false;
  const chimney = add(candle, new THREE.CylinderGeometry(0.066, 0.082, 0.36, 28, 1, true), mat('#ffe9bd', { transparent: true, opacity: 0.2, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide }), 0, 0.4, 0); chimney.castShadow = false; chimney.renderOrder = 2;
  const open = new THREE.Group(); open.position.set(table.x - 0.15, 0.725, table.z + 0.17); open.rotation.y = -Math.PI / 2 + 0.5; scene.add(open); for (const s of [-1, 1]) box(open, 0.14, 0.02, 0.2, cream, s * 0.072, 0.014, 0).rotation.z = s * 0.09; box(open, 0.3, 0.008, 0.215, leather, 0, 0.003, 0);

  const chair = hotspot('contemplation:chair', 1, [2.62, 0, 0.62], -Math.PI / 2 - 0.22);
  box(chair, 0.66, 0.11, 0.6, felt, 0, 0.47, 0.02); box(chair, 0.72, 0.07, 0.66, wood, 0, 0.39, 0.02); box(chair, 0.66, 1.2, 0.09, felt, 0, 1.08, -0.29).rotation.x = -0.07; for (const s of [-1, 1]) { const post = rod(chair, [s * 0.35, 0.36, -0.28], [s * 0.35, 1.8, -0.38], 0.03, wood); post.castShadow = true; ball(chair, 0.045, brass, s * 0.35, 1.84, -0.385); rod(chair, [s * 0.32, 0.4, 0.3], [s * 0.32, 0, 0.33], 0.032, wood, 0.024); rod(chair, [s * 0.32, 0.4, -0.27], [s * 0.33, 0, -0.33], 0.032, wood, 0.024); box(chair, 0.07, 0.05, 0.56, wood, s * 0.36, 0.72, -0.02); rod(chair, [s * 0.36, 0.42, 0.22], [s * 0.36, 0.7, 0.22], 0.02, wood); }
  box(chair, 0.72, 0.09, 0.08, wood, 0, 1.74, -0.375).rotation.x = -0.07; for (let i = 0; i < 9; i++) ball(chair, 0.012, brass, (i - 4) * 0.075, 1.66, -0.31); for (const x of [-0.15, 0.15]) for (const y of [0.85, 1.15, 1.45]) ball(chair, 0.016, wood, x, y, -0.232 - (y - 0.85) * 0.07);
  const wiped: Draw = (g, w, h) => {
    strokes('#22332c', ['#2b3f36', '#1b2923', '#3a5147'], 90, 210)(g, w, h); g.strokeStyle = g.fillStyle = '#dfe6d8'; g.lineCap = 'round'; g.lineWidth = 4;
    g.globalAlpha = 0.24; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(40, 60 + i * 34); g.lineTo(120 + rnd() * 90, 58 + i * 34); g.stroke(); }
    g.globalAlpha = 0.5; g.beginPath(); g.arc(322, 138, 74, 0.5, 5.8); g.stroke(); g.beginPath(); g.moveTo(410, 150); g.lineTo(470, 150); g.stroke(); g.globalAlpha = 0.9; g.font = '700 92px Georgia, serif'; g.fillText('?', 300, 170); g.globalAlpha = 1;
  };
  const board = add(scene, new THREE.PlaneGeometry(2.2, 0.8), mat('#ffffff', { map: texture(704, 256, wiped) }), X - 0.06, 1.7, 0); board.rotation.y = -Math.PI / 2; board.castShadow = false; for (const s of [-1, 1]) { box(scene, 0.05, 0.05, 2.3, wood, X - 0.05, 1.7 + s * 0.42, 0); box(scene, 0.05, 0.88, 0.05, wood, X - 0.05, 1.7, s * 1.125); } box(scene, 0.1, 0.03, 2.1, wood, X - 0.09, 1.25, 0); for (const z of [-0.4, -0.28, 0.5]) box(scene, 0.02, 0.02, 0.08, cream, X - 0.09, 1.275, z);
  for (const [x, z, n] of [[2.95, -1.95, 9], [3.05, 1.85, 6]] as const) for (let i = 0; i < n; i++) box(scene, 0.34 - rnd() * 0.06, 0.055, 0.25, mat(pick(SPINES), { roughness: 0.6 }), x + (rnd() - 0.5) * 0.05, 0.03 + i * 0.057, z, (rnd() - 0.5) * 0.7);

  // WEST: the papers, frames for the ones that aren't written yet, and a case of folders
  const at = (i: number) => GAP * ((FRAMES - 1) / 2 - i), sheets: Paper = { paper: '#ece4cc', tint: '#ddd2b2', ink: '#1f2a24' }, shown = works.filter((w) => w.featured).slice(0, FRAMES);
  const frame = (g: THREE.Object3D, x: number) => { for (const s of [-1, 1]) { box(g, 0.05, SHEET.h + 0.1, 0.05, wood, x + s * (SHEET.w / 2 + 0.02), 0, 0); box(g, SHEET.w + 0.09, 0.05, 0.05, wood, x, s * (SHEET.h / 2 + 0.02), 0); } };
  shown.forEach((w, i) => {
    const g = hotspot(`work:${w.id}`, 3, [-X + 0.1, 1.61, at(i)], Math.PI / 2); cover(kit, g, short(w), SHEET, { ...sheets, sketch: page(w.year) }, dark); frame(g, 0);
  });
  if (shown.length < FRAMES) {
    const g = hotspot('contemplation:frames', 3, [-X + 0.1, 1.61, 0], Math.PI / 2), glass = mat('#ffffff', { roughness: 0.25, map: texture(256, 344, (c, w, h) => { strokes('#1d3329', ['#24402f', '#182b23'], 40, 120)(c, w, h); c.strokeStyle = '#b9d8c6'; c.lineCap = 'round'; for (const [x, a, n] of [[70, 0.3, 14], [104, 0.18, 6]] as const) { c.globalAlpha = a; c.lineWidth = n; c.beginPath(); c.moveTo(x + 84, 40); c.lineTo(x - 40, 250); c.stroke(); } c.globalAlpha = 1; }) });
    for (let i = shown.length; i < FRAMES; i++) { frame(g, -at(i)); add(g, new THREE.PlaneGeometry(SHEET.w, SHEET.h), glass, -at(i), 0, 0.005).castShadow = false; }
  }
  buildCase(kit, hotspot('contemplation:folders', 3, [-X + 0.28, 0, 0], Math.PI / 2), { long: 3.5, tall: 0.78, rows: 2, thick: [0.045, 0.08], colors: ['#d9cba0', '#c9b987', '#e6dcbd', '#a98f56', '#8b9c80', '#5b7566'], wood, back: dark, lip: brass });

  // SOUTH: the door, the ladder, and more books than shelves
  buildDoor(kit, hotspot('contemplation:door', 2, [0.55, 0, Z - 0.06], Math.PI), '#234038', wood); buildLadder(kit, hotspot('contemplation:ladder', 2, [-1.2, 0, Z - 0.02], Math.PI), H);
  tomes(2.5, Z - 0.27, Math.PI, 1.6, 1.3, 3); for (let i = 0; i < 5; i++) box(scene, 0.32 - i * 0.02, 0.05, 0.23, mat(pick(SPINES), { roughness: 0.6 }), 2.1, 1.35 + i * 0.052, Z - 0.28, (rnd() - 0.5) * 0.5); tomes(-2.65, Z - 0.27, Math.PI, 1.3, 1.7, 4);

  // Light: what the candle doesn't reach is dark, but never so dark that you can't tell what it is
  scene.add(new THREE.HemisphereLight('#a9cdb8', '#3a2f25', 1.15));
  const lamp = new THREE.PointLight('#ffbe6e', 15, 10, 1.55); lamp.position.set(table.x - 0.12, 1.34, table.z); scene.add(lamp); const tick = throwing(lamp);
  const d = dressing(kit);
  d.wainscot(X, Z, 0.92, '#2c4a3a', '#4e3526'); d.doormat(0.55, Z - 0.5); d.rug(-0.2, 1.7, 2.2, 1.5, ['#2f4f3f', '#c9a35e', '#6b3527'], 0.03); d.plant(3.1, 0, -1.6, 1.15, '#6b4630', '#4f7a4c'); d.plant(-3.1, 0, -2.85, 1.0, '#8a6a30', '#48704a'); d.stool(-0.42, Z - 0.36, '#6b4630', 0.44); d.pile(-0.42, 0.465, Z - 0.36, 4, ['#8c3a2c', '#c9a35e', '#37585c']);
  d.picture(1.62, 1.86, Z - 0.03, Math.PI, 0.5, 0.5, abstract('#d6caa6', ['#2a3a32', '#8c3a2c', '#c79a4e', '#37585c']));
  {   // a tall clock with no hands
    const g = d.spot(X - 0.03, 0, 2.0, -Math.PI / 2), m = d.paint('#5a3a28'), t = d.paint('#7a5236'), b = d.paint('#b58a45'); box(g, 0.46, 0.4, 0.28, m, 0, 0.2, 0.14); box(g, 0.34, 1.0, 0.22, m, 0, 0.88, 0.11); box(g, 0.46, 0.5, 0.28, m, 0, 1.6, 0.14); box(g, 0.54, 0.06, 0.32, t, 0, 1.87, 0.15); box(g, 0.5, 0.05, 0.31, t, 0, 0.41, 0.14); box(g, 0.5, 0.04, 0.31, t, 0, 1.36, 0.14);
    cyl(g, 0.175, 0.175, 0.02, d.paint('#e0d6b8'), 0, 1.61, 0.285, 40).rotation.x = Math.PI / 2; add(g, new THREE.TorusGeometry(0.18, 0.016, 8, 40), b, 0, 1.61, 0.295); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; box(g, 0.012, 0.035, 0.008, d.paint('#2a2628'), Math.sin(a) * 0.14, 1.61 + Math.cos(a) * 0.14, 0.297).rotation.z = -a; }
    box(g, 0.2, 0.76, 0.012, d.paint('#1a1f1c'), 0, 0.88, 0.222); rod(g, [0, 1.24, 0.235], [0, 0.72, 0.235], 0.007, b); cyl(g, 0.062, 0.062, 0.014, b, 0, 0.68, 0.237, 28).rotation.x = Math.PI / 2;
  }
  { const l = new THREE.PointLight('#ffce8a', 3, 4.5, 1.5); l.position.set(0.3, 2.2, 1.6); scene.add(l); }
  d.done();
  sideLamp('west', hotspot('contemplation:redlamp', 3, [-X + 0.05, 2.42, 0], Math.PI / 2), 1.3); sideLamp('east', hotspot('contemplation:greenlamp', 1, [X - 0.05, 2.38, 0], -Math.PI / 2), 1.8);
  const wash = new THREE.SpotLight('#ffe6b4', 12, 6, 0.9, 0.85, 1.2); wash.position.set(-0.6, 2.6, 0); wash.target.position.set(-X, 1.45, 0); scene.add(wash, wash.target);
  for (const [color, power, x, y, z] of [['#ffd9a0', 4, -1.0, 1.9, -1.9], ['#bfe0cc', 2.6, 0.9, 1.7, -0.3], ['#ffcf96', 3.6, -0.4, 1.9, 2.2]] as const) { const l = new THREE.PointLight(color, power, 5, 1.5); l.position.set(x, y, z); scene.add(l); }
  kit.dropSmallShadows(); flat.push(...kit.hotspots.filter((h) => h.userData.view === 3)); for (const g of flat) g.traverse((o) => { o.castShadow = false; });

  return {
    scene, views, hotspots: kit.hotspots,
    update(t, mood) {
      const s = mood.calm ? 0 : t;
      tick(); flame.scale.y = 1.75 + Math.sin(s * 7.3) * 0.08 + Math.sin(s * 3.1) * 0.07; lamp.intensity = 15 + Math.sin(s * 5.1) * 0.25;
      flame.rotation.z = Math.sin(s * 0.9) * 0.3; flame.position.x = -Math.sin(s * 0.9) * 0.012;      // there's no wind in here: it leans the way the floor does
      whether.update(t, mood);
    },
    dispose: kit.dispose,
  };
}
