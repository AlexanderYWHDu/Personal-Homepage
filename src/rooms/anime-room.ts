// The anime room: orange and low, under the screening room. A sofa, a television with nothing on, and somebody who isn't sitting straight.
import * as THREE from 'three';
import type { Work } from '../content/types.ts';
import { buildCase } from './cases.ts';
import { buildCel } from './cel.ts';
import { cover, type Paper } from './covers.ts';
import { dressing } from './dressing.ts';
import { makeKit, type Draw } from './kit.ts';
import { buildKotori } from './kotori.ts';
import { buildDoor, buildLadder, buildShell } from './shell.ts';
import { UNTOUCHED, type Outside, type Room, type View } from './types.ts';

const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 2] },
  { name: 'east', yaw: -Math.PI / 2, eye: [-0.5, 1.6, 0] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.15] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [-0.2, 1.6, 0] },
];
const FRAMES = 3, GAP = 1.05, LEAN = 0.17;
const papers: Paper[] = [{ paper: '#a56e1f', tint: '#83481f', ink: '#fbf0d2' }, { paper: '#4c6470', tint: '#33454f', ink: '#ece6d2' }, { paper: '#3c706c', tint: '#56805f', ink: '#f2f1da' }];

export function buildAnimeRoom(works: Work[], now = UNTOUCHED): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1d120d');
  const kit = makeKit(scene, 57);
  const { rnd, pick, mat, add, box, cyl, ball, rod, hotspot, texture, strokes, planks, sideLamp, pendant } = kit;
  const X = 3.6, Z = 3.4, H = 2.7;

  const pine = mat('#c79a63', { roughness: 0.65 }), oak = mat('#8c5c38', { roughness: 0.65 }), dark = mat('#2b211d', { roughness: 0.6 }), cream = mat('#eadfc4', { roughness: 0.7 }), brass = mat('#b58a45', { roughness: 0.4, metalness: 0.5 });
  const rust = mat('#b5512c', { roughness: 0.85 }), moss = mat('#6f7f4a', { roughness: 0.9 }), blue = mat('#3f6f93', { roughness: 0.6 }), steel = mat('#8f9a9d', { roughness: 0.35, metalness: 0.4 });
  const wall = mat('#ffffff', { map: texture(1024, 512, strokes('#d08a4a', ['#c27738', '#dd9d5c', '#b96c36', '#e2ab6d', '#c98446'], 900, 190)) });
  const light: Draw = (g, w, h) => { planks(g, w, h); g.globalAlpha = 0.6; g.fillStyle = '#c9a06a'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; };
  buildShell(kit, { x: X, z: Z, h: H, wall, floor: mat('#ffffff', { map: texture(1024, 1024, light, [1.4, 1.4]) }), ceiling: '#7a5238', trim: oak });
  const rug = add(scene, new THREE.CircleGeometry(1.55, 56), mat('#ffffff', { roughness: 1, map: texture(512, 512, (g, w) => { strokes('#a8553a', ['#b96545', '#944630'], 200, 90)(g, w, w); g.lineWidth = 16; for (const [r, c] of [[235, '#e7cf9b'], [190, '#5f7a6e'], [150, '#e7cf9b']] as const) { g.strokeStyle = c; g.beginPath(); g.arc(w / 2, w / 2, r, 0, 6.3); g.stroke(); } }) }), -0.35, 0.008, -1.5); rug.rotation.x = -Math.PI / 2; rug.castShadow = false;

  // NORTH: the television on a long low stand, storyboards over it
  const tv = hotspot('anime-room:tv', 0, [0.1, 0, -2.98]);
  box(tv, 2.3, 0.06, 0.5, oak, 0, 0.4, 0); box(tv, 2.3, 0.05, 0.5, oak, 0, 0.07, 0); for (const x of [-1.12, -0.38, 0.38, 1.12]) box(tv, 0.05, 0.34, 0.48, oak, x, 0.23, 0);
  for (const [x, w, h, m] of [[-0.75, 0.56, 0.12, dark], [0, 0.5, 0.2, cream], [0.72, 0.5, 0.15, blue]] as const) box(tv, w, h, 0.36, m, x, 0.1 + h / 2, 0.02);
  box(tv, 1.06, 0.8, 0.44, rust, 0, 0.85, -0.02); box(tv, 1.1, 0.84, 0.05, dark, 0, 0.85, 0.2); box(tv, 0.2, 0.74, 0.02, cream, 0.42, 0.85, 0.232); for (const y of [1.08, 0.94]) cyl(tv, 0.045, 0.045, 0.04, brass, 0.42, y, 0.25, 20).rotation.x = Math.PI / 2; for (let i = 0; i < 5; i++) box(tv, 0.13, 0.012, 0.01, dark, 0.42, 0.62 + i * 0.035, 0.245);
  const noise = texture(192, 160, (g, w, h) => { g.fillStyle = '#8c989c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = pick(['#e9efee', '#39454b', '#aab6ba', '#5a686f']); g.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 6, 2.5); } });
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  add(tv, new THREE.PlaneGeometry(0.78, 0.64), new THREE.MeshBasicMaterial({ map: noise, color: '#cfe0e4' }), -0.1, 0.85, 0.235).castShadow = false;
  ball(tv, 0.045, dark, 0, 1.28, 0); rod(tv, [0, 1.28, 0], [-0.32, 1.66, 0], 0.008, steel); rod(tv, [0, 1.28, 0], [0.2, 1.74, -0.02], 0.008, steel); rod(tv, [0.2, 1.74, -0.02], [0.34, 1.7, 0.02], 0.007, steel);   // one of them bent
  const board: Draw = (g, w, h) => {
    g.fillStyle = '#efe7d2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4c4038'; g.lineWidth = 3;
    for (let i = 0; i < 4; i++) { const y = 10 + i * 60; g.strokeRect(12, y, 88, 50); g.beginPath(); g.moveTo(12, y + 34); g.lineTo(100, y + 26 + i * 5); g.moveTo(30 + i * 12, y + 34); g.lineTo(38 + i * 12, y + 12); g.lineTo(48 + i * 12, y + 34); g.stroke(); for (let k = 0; k < 3; k++) { g.globalAlpha = 0.5; g.fillStyle = '#4c4038'; g.fillRect(110, y + 8 + k * 14, 40 - k * 9, 4); g.globalAlpha = 1; } }
  };
  const boards = mat('#ffffff', { map: texture(168, 256, board) });
  for (let i = 0; i < 7; i++) { if (i === 3) continue; const p = add(scene, new THREE.PlaneGeometry(0.36, 0.55), boards, 0.1 + (i - 3) * 0.5, 1.92, -Z + 0.06); p.rotation.z = (i % 3 - 1) * 0.03; p.castShadow = false; ball(scene, 0.016, rust, 0.1 + (i - 3) * 0.5, 2.17, -Z + 0.07); }

  const sofa = hotspot('anime-room:sofa', 0, [-1.95, 0, -1.9], 0.62);
  box(sofa, 1.6, 0.14, 0.76, oak, 0, 0.13, 0); for (const x of [-0.72, 0.72]) for (const z of [-0.3, 0.3]) cyl(sofa, 0.03, 0.022, 0.08, dark, x, 0.04, z, 10);
  const plump = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const c = add(sofa, new THREE.CapsuleGeometry(0.5, 0.4, 8, 24), m, x, y, z); c.rotation.z = Math.PI / 2; c.scale.set(h, w / 1.4, d); return c; };
  plump(0.8, 0.2, 0.74, moss, -0.39, 0.27, 0.02); const sunk = plump(0.8, 0.13, 0.74, moss, 0.39, 0.235, 0.02); sunk.rotation.x = 0.03; for (const x of [-0.39, 0.39]) plump(0.8, 0.5, 0.24, moss, x, 0.5, -0.31).rotation.x = -0.12; for (const s of [-1, 1]) box(sofa, 0.12, 0.34, 0.74, oak, s * 0.82, 0.32, 0);
  const pillow = box(sofa, 0.34, 0.3, 0.12, rust, -0.55, 0.52, -0.1, 0.3); pillow.rotation.x = -0.3;

  // She sits on a cushion of her own. Something under one side of it keeps her from sitting straight.
  const seat = cyl(scene, 0.4, 0.42, 0.11, blue, -0.62, 0.056, -1.3, 40); seat.rotation.y = 0.2; add(scene, new THREE.TorusGeometry(0.405, 0.022, 8, 44), cream, -0.62, 0.09, -1.3).rotation.x = Math.PI / 2;
  const doll = hotspot('anime-room:kotori', 0, [-0.62, 0.11, -1.3], 0.16); doll.scale.setScalar(0.84);
  const kotori = buildKotori(kit, doll), sync = (o: Outside) => { doll.rotation.z = o.lit.includes('anime-room') ? 0 : -LEAN; }; sync(now);

  const spot = hotspot('anime-room:keeper', 0, [1.42, 0, -1.4], -0.3); spot.scale.setScalar(0.94);
  const cel = buildCel(kit, spot);
  for (let i = 0; i < 9; i++) box(scene, 0.42 - (i % 3) * 0.05, 0.06, 0.3, pick([cream, rust, blue, moss]), 2.75 + (i % 2) * 0.03, 0.03 + i * 0.06, -2.75, (rnd() - 0.5) * 0.3);   // a stack of magazines
  const lampStand = new THREE.Group(); lampStand.position.set(-3.05, 0, -2.85); scene.add(lampStand); cyl(lampStand, 0.16, 0.18, 0.03, dark, 0, 0.015, 0); rod(lampStand, [0, 0, 0], [0, 1.35, 0], 0.014, brass); add(lampStand, new THREE.CylinderGeometry(0.15, 0.24, 0.3, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#f2d9a4', emissive: '#ffc873', emissiveIntensity: 0.7, side: THREE.DoubleSide }), 0, 1.45, 0).castShadow = false;

  // EAST: the light table, with paints on a shelf above it
  const table = hotspot('anime-room:lightbox', 1, [X - 0.62, 0, 0], -Math.PI / 2);
  box(table, 2.1, 0.06, 0.86, pine, 0, 0.74, 0); for (const x of [-0.95, 0.95]) for (const z of [-0.34, 0.34]) box(table, 0.07, 0.72, 0.07, oak, x, 0.36, z); box(table, 1.9, 0.1, 0.04, oak, 0, 0.62, 0.36); box(table, 2.1, 0.03, 0.03, oak, 0, 0.785, 0.42);
  const slope = new THREE.Group(); slope.position.set(-0.18, 0.92, 0.02); slope.rotation.x = 0.36; table.add(slope); box(slope, 1.16, 0.12, 0.72, cream, 0, -0.04, 0);
  box(slope, 1.02, 0.02, 0.6, new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#fff0c4', emissiveIntensity: 1.1 }), 0, 0.03, 0).castShadow = false;
  const hand: Draw = (g, w, h) => {
    g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
    for (let i = 0; i < 5; i++) { g.globalAlpha = 0.16 + i * 0.2; g.strokeStyle = i === 4 ? '#243a66' : '#7d95bd'; g.lineWidth = i === 4 ? 7 : 5; g.save(); g.translate(150, 230); g.rotate(-0.95 + i * 0.24); g.beginPath(); g.moveTo(-16, 0); g.lineTo(-14, -90); g.lineTo(-30, -128); g.moveTo(16, 0); g.lineTo(14, -90); g.lineTo(34, -112); for (const [x, y] of [[-16, -152], [0, -160], [15, -152]] as const) { g.moveTo(x, -104); g.lineTo(x, y); } g.stroke(); g.restore(); }
    g.globalAlpha = 1; g.fillStyle = '#c4552f'; for (const x of [130, 160, 190]) g.fillRect(x - 6, 6, 12, 8);
  };
  // alpha .5 with NoBlending = "keep this sharp" for the paint filter
  const drawn = add(slope, new THREE.PlaneGeometry(0.66, 0.5), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, blending: THREE.NoBlending, map: texture(320, 242, hand) }), 0, 0.062, 0); drawn.rotation.x = -Math.PI / 2; drawn.castShadow = false;
  for (let i = 0; i < 4; i++) box(slope, 0.68, 0.004, 0.52, i % 2 ? cream : steel, (i - 1.5) * 0.012, 0.042 + i * 0.005, (i % 2) * 0.008, (i - 1.5) * 0.02); box(slope, 0.5, 0.018, 0.03, steel, 0, 0.066, -0.265);
  cyl(table, 0.055, 0.05, 0.13, blue, 0.72, 0.835, -0.15, 20); for (const [dx, m] of [[-0.02, rust], [0.012, pine], [0.03, dark]] as const) rod(table, [0.72 + dx, 0.8, -0.15], [0.72 + dx * 2.6, 1.06, -0.17], 0.009, m); cyl(table, 0.05, 0.045, 0.1, cream, 0.9, 0.82, 0.12, 20); add(table, new THREE.TorusGeometry(0.03, 0.009, 8, 20), cream, 0.955, 0.82, 0.12);
  const shelf = new THREE.Group(); shelf.position.set(X - 0.16, 1.62, 0); shelf.rotation.y = -Math.PI / 2; scene.add(shelf); box(shelf, 2.3, 0.04, 0.26, oak, 0, 0, 0); box(shelf, 2.3, 0.025, 0.02, brass, 0, 0.06, 0.12);
  const paints = ['#c8432f', '#e08a34', '#edc64a', '#7ea24a', '#3f8c86', '#3c68a6', '#7a5298', '#d98aa0', '#efe7d2', '#4a3a32'].map((c) => mat(c, { roughness: 0.4 })); for (let i = 0; i < 17; i++) { const x = -1.05 + i * 0.13; cyl(shelf, 0.045, 0.045, 0.13, paints[i % 10]!, x, 0.09, 0, 18); cyl(shelf, 0.035, 0.035, 0.03, cream, x, 0.17, 0, 18); }

  // WEST: the three posters and the tapes
  works.filter((w) => w.featured).slice(0, FRAMES).forEach((w, i) => {
    const g = hotspot(`work:${w.id}`, 3, [-X + 0.1, 1.58, GAP * (1 - i)], Math.PI / 2); cover(kit, g, w, { w: 0.8, h: 1.185 }, papers[i]!, dark);
    for (const s of [-1, 1]) { box(g, 0.04, 1.26, 0.05, pine, s * 0.42, 0, 0); box(g, 0.88, 0.04, 0.05, pine, 0, s * 0.61, 0); }
  });
  buildCase(kit, hotspot('anime-room:tapes-chest', 3, [-X + 0.28, 0, 0], Math.PI / 2), { long: 3.3, tall: 0.72, rows: 2, thick: [0.05, 0.075], colors: ['#2c2a2c', '#3a3434', '#4d3a30', '#e2d6bb', '#2f3f4a', '#8d3f2c', '#cbb78e'], wood: pine, back: oak, lip: brass });

  // SOUTH: the door, the ladder, and boxes nobody has unpacked
  buildDoor(kit, hotspot('anime-room:door', 2, [0.55, 0, Z - 0.06], Math.PI), '#c26a34', oak); buildLadder(kit, hotspot('anime-room:ladder', 2, [-1.2, 0, Z - 0.02], Math.PI), H);
  const card = mat('#b58a58', { roughness: 0.95 }), tape = mat('#d9c08c', { roughness: 0.5 }); for (const [x, y, z, w, h, a] of [[2.3, 0, 2.95, 0.7, 0.5, 0.06], [2.38, 0.5, 2.98, 0.56, 0.42, -0.12], [2.95, 0, 2.75, 0.46, 0.4, 0.2]] as const) { box(scene, w, h, 0.5, card, x, y + h / 2, z, a); box(scene, 0.07, h + 0.004, 0.506, tape, x, y + h / 2, z, a); }

  const d = dressing(kit);
  d.wainscot(X, Z, 0.7, '#a5673a', '#7a4c2e'); d.doormat(0.55, Z - 0.5, '#8a5a34'); d.fan(-2.5, Z - 0.55, Math.PI + 0.35, '#8fb8b0'); d.rolls(-1.85, Z - 0.34, '#3f6f93', ['#efe7d2', '#c8432f', '#edc64a', '#7ea24a', '#efe7d2']); d.plant(3.1, 0, -1.75, 1.1, '#3f6f93'); d.stool(2.35, -1.05, '#c8432f', 0.46); d.stool(2.3, 1.15, '#3f8c86', 0.46);
  for (const s of [-1, 1]) {   // two boards with colour sketches pinned to them, one on each side of the light table
    const g = d.spot(X - 0.03, 1.5, s * 1.95, -Math.PI / 2); box(g, 0.98, 0.72, 0.03, d.paint('#c9a06a'), 0, 0, 0.015); for (const y of [-1, 1]) box(g, 1.04, 0.04, 0.05, oak, 0, y * 0.37, 0.02); for (const x of [-1, 1]) box(g, 0.04, 0.76, 0.05, oak, x * 0.5, 0, 0.02);
    const tones = ['#7fb0c9', '#e6a15a', '#d98aa0', '#7ea24a', '#edc64a', '#5a6f9a']; for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * 0.31, y = i < 3 ? 0.17 : -0.17, p = box(g, 0.25, 0.2 + (i % 2) * 0.05, 0.004, cream, x, y, 0.034); p.rotation.z = (i * s % 3) * 0.05; const c = box(g, 0.2, 0.1, 0.004, d.paint(tones[(i + (s > 0 ? 2 : 0)) % 6]!), x, y + 0.02, 0.038); c.rotation.z = p.rotation.z; ball(g, 0.012, rust, x, y + 0.1, 0.045); }
  }
  {   // paper lanterns on a string over the way out
    const tones = ['#f2c069', '#ea8a5a', '#f0dfae', '#e7a0a0', '#b9cf9a']; let from: [number, number, number] = [3.3, 2.5, Z - 0.3]; for (let i = 1; i <= 12; i++) { const k = i / 12, to: [number, number, number] = [3.3 - k * 3.5, 2.5 - Math.sin(k * Math.PI) * 0.2, Z - 0.3]; rod(d.root, from, to, 0.005, dark); from = to; if (i % 2 && i < 12) { const y = to[1] - 0.14, m = new THREE.MeshStandardMaterial({ color: tones[(i - 1) / 2 % 5]!, emissive: tones[(i - 1) / 2 % 5]!, emissiveIntensity: 0.4 }); ball(d.root, 0.1, m, to[0], y, to[2]).castShadow = false; for (const s of [-1, 1]) cyl(d.root, 0.04, 0.04, 0.02, dark, to[0], y + s * 0.095, to[2], 14); } }
  }
  d.done();

  // Light
  scene.add(new THREE.HemisphereLight('#ffe2bd', '#6a4632', 1.25));
  const swing = pendant([0.1, H, -0.6], '#e9d2a2', 8, 0.12);
  sideLamp('west', hotspot('anime-room:redlamp', 3, [-X + 0.05, 2.42, 0], Math.PI / 2), 1.2); sideLamp('east', hotspot('anime-room:greenlamp', 1, [X - 0.05, 2.35, 0], -Math.PI / 2), 1.6);
  const wash = new THREE.SpotLight('#fff0d2', 11, 6, 0.85, 0.8, 1.2); wash.position.set(-0.7, 2.6, 0); wash.target.position.set(-X, 1.4, 0); scene.add(wash, wash.target);
  for (const [color, power, x, y, z] of [['#ffc068', 3.5, -2.9, 1.5, -2.5], ['#bcd8e4', 2.6, 0.05, 0.95, -2.3], ['#fff0cc', 2.6, 2.7, 1.35, 0], ['#ffd2a0', 3.5, -0.3, 1.9, 2.3]] as const) { const l = new THREE.PointLight(color, power, 5, 1.5); l.position.set(x, y, z); scene.add(l); }
  kit.dropSmallShadows();

  return {
    scene, views, hotspots: kit.hotspots, sync,
    update(t, mood) {
      const s = mood.calm ? 0 : t;
      noise.offset.set(-(s * 0.35) % 1, (Math.floor(s * 12) * 0.37) % 0.06);                       // it only ever drifts one way
      swing(t, mood.calm); cel.update(t, mood); kotori.update(t, mood.calm);
    },
    dispose: kit.dispose,
  };
}
