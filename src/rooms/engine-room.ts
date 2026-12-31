// The engine room, right under the beach: rust, embers, four dials, and a wall of racks with nothing left in them.
import * as THREE from 'three';
import { dressing } from './dressing.ts';
import { buildBallast } from './ballast.ts';
import { makeKit, type Draw } from './kit.ts';
import { buildDoor, buildShell } from './shell.ts';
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

export function buildEngineRoom(now: Outside): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#160d0a');
  const kit = makeKit(scene, 101);
  const { rnd, mat, add, box, cyl, ball, rod, plane, hotspot, texture, strokes, sideLamp, pendant } = kit;

  const iron = mat('#5e4338', { roughness: 0.5, metalness: 0.35 }), dark = mat('#2a201d', { roughness: 0.7 }), black = mat('#120d0c', { roughness: 0.95 }), brass = mat('#c08c45', { roughness: 0.35, metalness: 0.5 }), lagging = mat('#c9bba4', { roughness: 0.95 });
  const wall = mat('#ffffff', { map: texture(1024, 512, (g, w, h) => {
    strokes('#7f5a47', ['#6d4a3b', '#94694f', '#5e453b', '#a5714e', '#77605a'], 900, 190)(g, w, h);
    g.globalAlpha = 0.5; g.fillStyle = '#4d2a1e'; for (let x = 0; x <= w; x += w / 6) g.fillRect(x - 2, 0, 4, h); for (let i = 0; i < 7; i++) for (let y = 14; y < h; y += 30) { g.beginPath(); g.arc(i * w / 6 + 12, y, 4, 0, 6.3); g.fill(); } g.globalAlpha = 1;
  }) });
  const plate: Draw = (g, w, h) => { strokes('#57433a', ['#4a3831', '#675046', '#3f302a'], 260, 130)(g, w, h); g.strokeStyle = '#8b6c56'; g.lineWidth = 7; g.lineCap = 'round'; g.globalAlpha = 0.45; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const a = (x + y) % 2 ? 0.8 : -0.8, cx = (x + 0.5) * w / 16, cy = (y + 0.5) * h / 16; g.beginPath(); g.moveTo(cx - Math.cos(a) * 11, cy - Math.sin(a) * 11); g.lineTo(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11); g.stroke(); } g.globalAlpha = 1; };
  buildShell(kit, { x: X, z: Z, h: H, wall, floor: mat('#ffffff', { map: texture(512, 512, plate, [2, 2]), roughness: 0.7 }), ceiling: '#3a2620', trim: iron });

  // Pipes: everything that ran along the corridor ends up here
  for (const [x, r, m] of [[-0.8, 0.09, lagging], [0.8, 0.1, lagging], [-0.55, 0.04, brass]] as const) { rod(scene, [x, H - 0.24, -Z], [x, H - 0.24, Z - 0.5], r, m); for (const z of [-1.7, -0.2, 1.3]) add(scene, new THREE.TorusGeometry(r + 0.01, 0.014, 6, 20), iron, x, H - 0.24, z); }

  // SOUTH: the furnace, whoever looks after it, and a shelf with one bottle on it
  const furnace = hotspot('aft:furnace', 2, [0, 0, Z - 0.42], Math.PI);
  box(furnace, 1.5, 0.16, 0.86, dark, 0, 0.08, 0); cyl(furnace, 0.72, 0.72, 0.8, iron, 0, 1.0, -0.02, 48).rotation.x = Math.PI / 2; box(furnace, 1.2, 0.7, 0.78, iron, 0, 0.45, -0.02);
  add(furnace, new THREE.TorusGeometry(0.72, 0.045, 12, 56), brass, 0, 1.0, 0.38); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ball(furnace, 0.024, brass, Math.cos(a) * 0.62, 1 + Math.sin(a) * 0.62, 0.385); }
  const mouth = cyl(furnace, 0.43, 0.43, 0.05, black, 0, 1.0, 0.375, 44); mouth.rotation.x = Math.PI / 2; add(furnace, new THREE.TorusGeometry(0.44, 0.05, 12, 48), dark, 0, 1.0, 0.41);
  const hot = kit.glow({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1.5, emissiveMap: texture(256, 256, (g, w) => {
    g.fillStyle = '#1a0805'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 260; i++) { const y = w * (0.56 + rnd() * 0.44), deep = (y / w - 0.56) / 0.44; g.globalAlpha = 0.35 + rnd() * 0.5; g.fillStyle = ['#ff6a1e', '#d93d12', '#ffae4a', '#7a1f0c'][Math.floor(rnd() * 4)]!; g.beginPath(); g.ellipse(rnd() * w, y, 7 + rnd() * 15, 5 + rnd() * 9, rnd() * 3, 0, 6.3); g.fill(); if (deep < 0.12) { g.globalAlpha = 0.16; g.beginPath(); g.ellipse(rnd() * w, y - 22, 12, 30, 0, 0, 6.3); g.fill(); } } g.globalAlpha = 1;
  }) }); hot.color.set('#1a0805');
  const embers = add(furnace, new THREE.CircleGeometry(0.42, 44), hot, 0, 1.0, 0.402); embers.castShadow = false;
  for (let i = -3; i <= 3; i++) { const h = Math.sqrt(0.43 ** 2 - (i * 0.115) ** 2); rod(furnace, [i * 0.115, 1 - h, 0.44], [i * 0.115, 1 + h, 0.44], 0.017, black); }
  const flap = new THREE.Group(); flap.position.set(-0.47, 1.0, 0.44); flap.rotation.y = 2.35; furnace.add(flap); cyl(flap, 0.43, 0.43, 0.05, iron, 0.45, 0, 0, 40).rotation.x = Math.PI / 2; add(flap, new THREE.TorusGeometry(0.43, 0.028, 10, 44), dark, 0.45, 0, 0);     // the door itself, swung right back
  rod(furnace, [0, 1.6, 0], [0, H, 0], 0.17, iron); add(furnace, new THREE.TorusGeometry(0.18, 0.025, 8, 28), brass, 0, 1.95, 0).rotation.x = Math.PI / 2;
  box(furnace, 0.9, 0.05, 0.3, dark, 0, 0.2, 0.5); for (let i = 0; i < 14; i++) box(furnace, 0.05 + rnd() * 0.05, 0.004, 0.05, i % 4 ? mat('#3a322f') : mat('#cbb48c'), (rnd() - 0.5) * 0.75, 0.23, 0.42 + rnd() * 0.18, rnd() * 3);        // ash, and a corner that didn't burn

  const spot = hotspot('aft:keeper', 2, [1.35, 0, 1.45], Math.PI - 0.3); spot.scale.setScalar(0.94);
  const ballast = buildBallast(kit, spot);

  const last = hotspot('aft:last', 2, [-1.42, 0, Z - 0.3], Math.PI);
  box(last, 0.66, 0.05, 0.36, dark, 0, 1.05, 0); box(last, 0.66, 0.05, 0.05, brass, 0, 1.13, 0.17); for (const s of [-1, 1]) { box(last, 0.05, 1.05, 0.05, iron, s * 0.29, 0.52, 0.12); rod(last, [s * 0.29, 0.6, 0.12], [s * 0.29, 1.02, -0.12], 0.018, iron); }
  const glass = mat('#7fae95', { roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.62 }), profile = [[0, 0], [0.085, 0], [0.095, 0.02], [0.095, 0.2], [0.075, 0.26], [0.034, 0.3], [0.032, 0.38], [0.042, 0.385], [0.042, 0.405], [0, 0.405]].map(([x, y]) => new THREE.Vector2(x, y));
  const bottle = add(last, new THREE.LatheGeometry(profile, 32), glass, 0, 1.08, 0.02); bottle.castShadow = false; cyl(last, 0.036, 0.036, 0.05, black, 0, 1.45, 0.02, 20).castShadow = false;
  add(last, new THREE.CylinderGeometry(0.0975, 0.0975, 0.13, 24, 1, true, -0.85, 1.7), kit.print({ side: THREE.DoubleSide, map: texture(256, 128, (g, w, h) => {
    strokes('#eadfc0', ['#dccfa9', '#f3ead2'], 14, 60)(g, w, h); g.fillStyle = '#2b1d16'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 700 40px "Noto Serif SC Variable", Georgia, serif'; g.fillText('burn this', w / 2, 40); g.fillText('one last', w / 2, 88);
  }) }), 0, 1.19, 0.02).castShadow = false;
  const cork = cyl(last, 0.03, 0.026, 0.06, mat('#b98d5a'), 0, 1.5, 0.02, 18), inside = new THREE.Group(); cork.userData.part = 'cork'; last.add(inside);
  add(inside, new THREE.TorusGeometry(0.028, 0.009, 8, 20), brass, 0.02, 1.125, 0.02).rotation.x = 0.5; rod(inside, [0.02, 1.1, 0.02], [-0.045, 1.095, 0.05], 0.007, brass);

  // EAST: four dials in a row on one long plate
  const gauges = hotspot('aft:gauges', 1, [X - 0.06, 1.55, 0], -Math.PI / 2);
  box(gauges, 3.5, 0.98, 0.05, dark, 0, 0, 0); for (const y of [-0.47, 0.47]) box(gauges, 3.5, 0.045, 0.08, iron, 0, y, 0.01);
  const needles = DIALS.map(({ en, at }, i) => {
    const g = new THREE.Group(); g.position.set((i - 1.5) * 0.85, 0.02, 0.04); gauges.add(g);
    cyl(g, 0.37, 0.37, 0.07, black, 0, 0, 0, 48).rotation.x = Math.PI / 2; add(g, new THREE.TorusGeometry(0.36, 0.035, 12, 52), brass, 0, 0, 0.045);
    add(g, new THREE.CircleGeometry(0.345, 48), kit.print({ map: texture(384, 384, (c, w) => {
      c.fillStyle = '#eadfc4'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); c.strokeStyle = c.fillStyle = '#2a201a'; c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let k = 0; k <= 20; k++) { const a = Math.PI * (0.8 + k / 20 * 1.4), long = k % 5 ? 12 : 24; c.lineWidth = k % 5 ? 4 : 8; c.beginPath(); c.moveTo(Math.cos(a) * 168, Math.sin(a) * 168); c.lineTo(Math.cos(a) * (168 - long), Math.sin(a) * (168 - long)); c.stroke(); }
      if (en === 'HEADING') { c.font = '700 40px Georgia, serif'; c.fillText('N', 0, -118); }
      if (en === 'MILES') { c.fillStyle = '#231a16'; c.fillRect(-72, 12, 144, 46); c.fillStyle = '#eadfc4'; c.font = '700 36px monospace'; c.fillText('0207', 0, 36); c.fillStyle = '#2a201a'; }
      c.font = '700 34px "Noto Serif SC Variable", Georgia, serif'; c.fillText(en, 0, 112);
    }), transparent: true, opacity: 0.6, blending: THREE.NoBlending }), 0, 0, 0.046).castShadow = false;
    const n = new THREE.Group(); n.position.z = 0.06; g.add(n); rod(n, [0, -0.07, 0], [0, 0.26, 0], 0.014, mat('#8e2a1c'), 0.005).castShadow = false; cyl(n, 0.036, 0.036, 0.03, brass, 0, 0, 0, 20).rotation.x = Math.PI / 2;
    return { n, rest: Math.PI * (0.7 - at * 1.4), shake: at };
  });
  for (let i = 0; i < 4; i++) rod(scene, [X - 0.12, 0, (i - 1.5) * 0.85], [X - 0.12, 1.1, (i - 1.5) * 0.85], 0.028, i % 2 ? brass : iron);
  box(scene, 0.5, 0.42, 0.5, mat('#6b4a34'), 2.2, 0.21, 1.9, 0.2); box(scene, 0.44, 0.03, 0.44, dark, 2.2, 0.435, 1.9, 0.2);

  // WEST: racks from wall to wall, black round every hole
  const racks = hotspot('aft:racks', 3, [-X + 0.16, 0.24, 0], Math.PI / 2), long = COLS * CELL, tall = ROWS * CELL, wood = mat('#6e4730', { roughness: 0.75 });
  add(racks, new THREE.PlaneGeometry(long, tall), kit.print({ roughness: 1, map: texture(COLS * 96, ROWS * 96, (g, w, h) => {
    strokes('#5a3a29', ['#4a2e21', '#6a4632'], 200, 120)(g, w, h);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const cx = (x + 0.5) * 96, cy = (y + 0.5) * 96, soot = g.createRadialGradient(cx, cy, 22, cx, cy, 46) as CanvasGradient | undefined; soot?.addColorStop(0, '#0b0706'); soot?.addColorStop(0.6, '#140c0acc'); soot?.addColorStop(1, '#140c0a00'); if (soot) g.fillStyle = soot; g.fillRect(cx - 48, cy - 48, 96, 96); }
  }) }), 0, tall / 2, 0.02).castShadow = false;
  for (let x = 0; x <= COLS; x++) box(racks, 0.03, tall, 0.24, wood, (x - COLS / 2) * CELL, tall / 2, 0.12); for (let y = 0; y <= ROWS; y++) box(racks, long + 0.03, 0.03, 0.24, wood, 0, y * CELL, 0.12);
  for (let y = 0; y < ROWS; y++) rod(racks, [-long / 2, y * CELL + 0.09, 0.25], [long / 2, y * CELL + 0.09, 0.25], 0.009, brass);

  // NORTH: the way out, and the sand that comes down from the beach
  buildDoor(kit, hotspot('aft:door', 0, [0, 0, -Z + 0.06]), '#6a4a3c', iron);
  const chute = hotspot('aft:chute', 0, [1.6, 0, -1.75]), sand = mat('#d9b77c', { roughness: 1 });
  box(chute, 0.66, 0.05, 0.66, black, 0, H - 0.03, 0); for (const s of [-1, 1]) { box(chute, 0.76, 0.09, 0.05, brass, 0, H - 0.05, s * 0.35); box(chute, 0.05, 0.09, 0.76, brass, s * 0.35, H - 0.05, 0); } for (let i = -2; i <= 2; i++) rod(chute, [i * 0.12, H - 0.07, -0.33], [i * 0.12, H - 0.07, 0.33], 0.012, iron);
  add(chute, new THREE.LatheGeometry([[0.44, 0], [0.3, 0.05], [0.17, 0.17], [0.07, 0.27], [0, 0.29]].map(([x, y]) => new THREE.Vector2(x, y)), 28), sand, 0, 0.004, -0.1);
  const fall = Array.from({ length: 16 }, (_, i) => { const g = ball(chute, 0.009, sand, (rnd() - 0.5) * 0.05, 0, (rnd() - 0.5) * 0.05); g.castShadow = false; g.userData.at = i / 16; return g; });
  for (let i = 0; i < 3; i++) box(scene, 0.03, 0.9 + i * 0.12, 0.03, wood, -1.7 - i * 0.13, 0.5 + i * 0.05, -2.45).rotation.z = 0.08 * (i - 1); box(scene, 0.3, 0.26, 0.03, iron, -1.72, 0.14, -2.4).rotation.x = -0.2;       // a shovel and two rakes

  const d = dressing(kit);
  d.valves(-1.12, -Z + 0.02, 0, H, '#8a5a3c', ['#b8392b', '#c9a345', '#3f6f7a']); d.extinguisher(0.86, -Z + 0.03, 0); d.lockers(1.68, -Z + 0.03, 0, 3, '#5c6f6a'); d.bucket(-0.75, -Z + 0.42, '#8a8f8c'); d.doormat(0, -Z + 0.5, '#3a322f');
  d.done();

  // Light: the embers do most of it
  scene.add(new THREE.HemisphereLight('#cdbfb4', '#3d2c26', 1.15));
  const swing = pendant([0, H, 0.1], '#5a3424', 9, 0.42);
  const fire = new THREE.PointLight('#ff8440', 6, 5, 1.6); fire.position.set(0, 0.95, Z - 1.25); scene.add(fire);
  for (const [color, power, x, y, z] of [['#ffd9b0', 4, 1.1, 1.9, -0.5], ['#ffd2a6', 4, -1.1, 1.8, -0.2]] as const) { const l = new THREE.PointLight(color, power, 5, 1.5); l.position.set(x, y, z); scene.add(l); }
  sideLamp('west', hotspot('aft:redlamp', 3, [-X + 0.05, 2.36, 0], Math.PI / 2), 1.2); sideLamp('east', hotspot('aft:greenlamp', 1, [X - 0.05, 2.36, 0], -Math.PI / 2), 1.2);
  kit.dropSmallShadows(); for (const g of [racks, gauges, furnace]) g.traverse((o) => { o.castShadow = false; });
  plane(1.7, 1.1, mat('#1c1310', { roughness: 1 }), [0, 0.006, Z - 1.0], -Math.PI / 2, 0);                                  // the floor in front of the fire is scorched

  const sync = (o: Outside) => { const full = !o.ready.includes('fore'); cork.visible = inside.visible = full; };      // the key to the other door was in it
  sync(now);
  kit.fill('indoors');
  return {
    scene, views, hotspots: kit.hotspots, sync,
    update(t, mood) {
      const s = mood.calm ? 0 : t; swing(t, mood.calm); ballast.update(t, mood);
      hot.emissiveIntensity = 1.5 + Math.sin(s * 0.8) * 0.35 + Math.sin(s * 4.7) * 0.08; fire.intensity = 6 + Math.sin(s * 0.8) * 1.6 + Math.sin(s * 4.7) * 0.4;
      needles.forEach(({ n, rest, shake }, i) => { n.rotation.z = rest + (shake ? Math.sin(s * (2.3 + i)) * 0.018 + Math.sin(s * 9.1 + i) * 0.007 : 0); });
      fall.forEach((g) => { const k = (s * 0.7 + g.userData.at) % 1; g.position.y = H - 0.1 - k * k * (H - 0.3); });
    },
    where: 'indoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
