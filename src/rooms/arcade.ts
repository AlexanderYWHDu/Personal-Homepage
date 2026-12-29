// The arcade: violet, windowless, under the record shop. One wall to read, one wall to hit things.
import * as THREE from 'three';
import type { Work } from '../content/types.ts';
import { buildCoin, cabinet, pixels } from './coin.ts';
import { cover, type Paper } from './covers.ts';
import { makeKit, type Draw } from './kit.ts';
import { buildDoor, buildLadder, buildShell } from './shell.ts';
import type { Room, View } from './types.ts';

const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 2] },
  { name: 'east', yaw: -Math.PI / 2, eye: [0.3, 1.6, 0] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.15] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [-0.3, 1.6, 0] },
];
const SLOTS = 3, GAP = 1.06;
const READ: Paper[] = [{ paper: '#a9c4cc', tint: '#d7e2df', ink: '#16303c' }, { paper: '#7fa06a', tint: '#a9bf80', ink: '#16281a' }, { paper: '#5c6b86', tint: '#7f8ea5', ink: '#f0eadb' }];
const PLAY: Paper[] = [{ paper: '#b8623a', tint: '#d79554', ink: '#23130f' }, { paper: '#23272d', tint: '#454c55', ink: '#f1efe6' }, { paper: '#d86a96', tint: '#f0a0b8', ink: '#2c1024' }];

export function buildArcade(works: Work[]): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0d0a16');
  const kit = makeKit(scene, 88);
  const { rnd, pick, mat, add, box, cyl, ball, rod, hotspot, texture, strokes, sideLamp, pendant } = kit;
  const X = 3.6, Z = 3.4, H = 2.7;

  const black = mat('#1b1824', { roughness: 0.5 }), plum = mat('#3b2c5c', { roughness: 0.6 }), violet = mat('#5b4490', { roughness: 0.55 }), cream = mat('#e2d8bd', { roughness: 0.6 }), brass = mat('#b58a45', { roughness: 0.4, metalness: 0.5 });
  const red = mat('#cf4038', { roughness: 0.4 }), teal = mat('#2f8d92', { roughness: 0.5 }), grey = mat('#5c5a66', { roughness: 0.6 });
  const neon = (color: string, power = 1.7) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: power, roughness: 0.5 });
  const cyan = neon('#3fc9ea'), magenta = neon('#e254c8', 1.4), lilac = neon('#8d62ff');
  const wall = mat('#ffffff', { map: texture(1024, 512, strokes('#54407f', ['#463470', '#66509a', '#3c2d63', '#745aa0', '#4b4384'], 900, 190)) });
  const carpet: Draw = (g, w, h) => {
    strokes('#1c1928', ['#15131f', '#262236', '#1a1b2c'], 420, 130)(g, w, h);
    g.lineCap = g.lineJoin = 'round';
    for (let i = 0; i < 26; i++) {
      const x = rnd() * w, y = rnd() * h, a = rnd() * 6.3, c = pick(['#2f8fc4', '#3aa7d8', '#8a4fc0', '#c04a90']);
      g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = c; g.lineWidth = 9; g.beginPath();
      if (i % 4) { g.moveTo(-70, 0); for (let k = 0; k < 5; k++) g.lineTo(-42 + k * 28, k % 2 ? 0 : -30); } else g.arc(0, 0, 24, 0, 6.3);
      g.stroke(); g.restore();
    }
  };
  buildShell(kit, { x: X, z: Z, h: H, wall, floor: mat('#ffffff', { map: texture(1024, 1024, carpet, [1.6, 1.6]), roughness: 1 }), ceiling: '#241c38', trim: plum });
  // A line of light under the ceiling, all the way round
  for (const s of [-1, 1]) { box(scene, X * 2, 0.03, 0.03, s < 0 ? cyan : lilac, 0, H - 0.2, s * (Z - 0.04)).castShadow = false; box(scene, 0.03, 0.03, Z * 2, s < 0 ? magenta : cyan, s * (X - 0.04), H - 0.2, 0).castShadow = false; }

  // NORTH: two machines playing by themselves, a television with two cushions, and every cable tied down
  const machines = hotspot('arcade:cabinets', 0, [0, 0, 0]);
  const BIG = [[-0.42, 0], [0.34, 0], [0.34, 0.86], [0.48, 0.93], [0.48, 0.99], [0.22, 1.07], [0.06, 1.56], [0.32, 1.66], [0.32, 1.92], [-0.42, 1.92]] as const;
  const machine = (x: number, turn: number, body: THREE.Material, stripe: THREE.Material, sign: THREE.Material) => {
    const g = new THREE.Group(); g.position.set(x, 0, -2.88); g.rotation.y = turn; machines.add(g);
    add(g, cabinet(BIG, 0.76), body, 0, 0, 0);
    for (const s of [-1, 1]) { add(g, cabinet(BIG.map(([z, y]) => [z * 1.05, y * 1.012] as const), 0.03), black, s * 0.395, 0, 0); box(g, 0.012, 1.6, 0.09, stripe, s * 0.413, 0.9, -0.2, 0).rotation.x = 0.1; }
    box(g, 0.7, 0.2, 0.02, sign, 0, 1.79, 0.33).castShadow = false; box(g, 0.5, 0.34, 0.02, black, 0, 0.45, 0.345); for (const s of [-1, 1]) box(g, 0.05, 0.09, 0.02, brass, s * 0.1, 0.5, 0.36);
    for (const s of [-1, 1]) { rod(g, [s * 0.2 - 0.08, 0.98, 0.36], [s * 0.2 - 0.08, 1.09, 0.38], 0.01, grey); ball(g, 0.03, s < 0 ? red : teal, s * 0.2 - 0.08, 1.1, 0.383); for (const k of [0, 1]) cyl(g, 0.022, 0.022, 0.02, k ? brass : red, s * 0.2 + 0.03 + k * 0.06, 1.02, 0.36, 16).rotation.x = 0.3; }
    const screen = new THREE.Group(); screen.position.set(0, 1.315, 0.152); screen.rotation.x = -0.316; g.add(screen);
    box(screen, 0.72, 0.5, 0.02, black, 0, 0, 0); box(screen, 0.6, 0.42, 0.012, new THREE.MeshStandardMaterial({ color: '#0d1826', emissive: '#14304a', emissiveIntensity: 0.9 }), 0, 0, 0.012).castShadow = false;
    return screen;
  };
  const blocks = machine(-0.32, 0.1, violet, magenta, neon('#f0b13d', 1)), ripples = machine(0.72, -0.05, teal, cyan, neon('#ec6fae', 1));
  const CELL = 0.041, bright = ['#ff6b5e', '#ffd05a', '#6fe0a0', '#5fb4ff', '#c98bff'].map((c) => new THREE.MeshBasicMaterial({ color: c }));
  pixels(kit, blocks, ['#  ## ##  ##', '## ######## ', '#### #######'], CELL, bright[3]!).position.set(0, -0.145, 0.024); pixels(kit, blocks, [' #  ## #', '        ', '    #   '], CELL, bright[1]!).position.set(0.02, -0.145, 0.026);
  const falling = pixels(kit, blocks, [' # ', '###'], CELL, bright[0]!);
  const rings = [0, 1, 2, 3].map((i) => { const o = add(ripples, new THREE.TorusGeometry(0.17, 0.008, 6, 40), bright[2 + i % 3]!, 0, 0, 0.026); o.castShadow = false; return o; });

  const TV = 2.1, stand = new THREE.Group(); stand.position.set(TV, 0, -2.75); stand.rotation.y = -0.22; scene.add(stand);
  box(stand, 1.3, 0.36, 0.52, plum, 0, 0.18, 0); box(stand, 1.34, 0.03, 0.56, brass, 0, 0.375, 0); box(stand, 0.56, 0.2, 0.02, black, -0.28, 0.18, 0.262); box(stand, 0.42, 0.1, 0.3, cream, -0.28, 0.16, 0.14); box(stand, 0.24, 0.03, 0.05, red, -0.28, 0.21, 0.27);
  box(stand, 0.94, 0.72, 0.5, grey, 0, 0.76, -0.02); box(stand, 0.98, 0.76, 0.06, black, 0, 0.76, 0.24);
  const scenery: Draw = (g, w, h) => {
    g.fillStyle = '#5f8fd0'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd977'; g.fillRect(186, 30, 34, 34); g.fillStyle = '#e9f0f2'; for (const [x, y, n] of [[26, 44, 60], [42, 32, 34], [116, 62, 48]] as const) g.fillRect(x, y, n, 14);
    g.fillStyle = '#4b9a5b'; for (let i = 0; i < 16; i++) { const y = 128 - Math.round(Math.sin(i * 0.5) * 2.4) * 10; g.fillRect(i * 16, y, 16, h); } g.fillStyle = '#7a5236'; g.fillRect(0, 168, w, 24); g.fillStyle = '#d14b3e'; g.fillRect(74, 82, 16, 24);
  };
  add(stand, new THREE.PlaneGeometry(0.7, 0.54), new THREE.MeshBasicMaterial({ map: texture(256, 192, scenery) }), -0.08, 0.77, 0.274).castShadow = false; for (const y of [0.9, 0.78]) cyl(stand, 0.035, 0.035, 0.03, brass, 0.37, y, 0.28, 18).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) rod(stand, [s * 0.05, 1.12, 0], [s * 0.3, 1.5, -0.05], 0.007, brass);

  const seats = hotspot('arcade:cushions', 0, [0, 0, 0]);
  const cushion = (x: number, z: number, high: number, m: THREE.Material, edge: THREE.Material) => {
    const c = ball(seats, 0.3, m, x, high * 0.5 + 0.01, z); c.scale.y = high / 0.6; const rim = add(seats, new THREE.TorusGeometry(0.295, 0.014, 8, 40), edge, x, high * 0.5 + 0.01, z); rim.rotation.x = Math.PI / 2;
    ball(seats, 0.022, edge, x, high + 0.008, z);
  };
  cushion(1.2, -1.62, 0.11, red, brass); cushion(1.88, -1.5, 0.25, teal, cream);
  const cables = hotspot('arcade:cables', 0, [0, 0, -2.22]), RUN = [-0.55, 1.5] as const;
  [['#d6453d', 0], ['#3f86c8', 1], ['#e2c14e', 2], ['#cfcfd4', 3]].forEach(([c, i]) => rod(cables, [RUN[0], 0.026, (i as number) * 0.036], [RUN[1], 0.026, (i as number) * 0.036], 0.017, mat(c as string, { roughness: 0.5 })));
  for (let i = 0; i < 6; i++) {
    const x = RUN[0] + 0.12 + i * 0.37; box(cables, 0.05, 0.055, 0.17, black, x, 0.028, 0.054);
    add(cables, new THREE.TorusGeometry(0.03, 0.008, 6, 18), brass, x, 0.035, 0.155).rotation.x = 0.5; if (i % 2) box(cables, 0.1, 0.005, 0.07, cream, x + 0.13, 0.052, 0.054);
  }
  for (const [x, dz] of [[-0.3, -0.25], [0.7, -0.25], [1.45, -0.2]] as const) rod(cables, [x, 0.026, 0], [x, 0.026, dz], 0.017, black);

  const spot = hotspot('arcade:keeper', 0, [-1.42, 0, -1.35], 0.3); spot.scale.setScalar(0.94);
  const coin = buildCoin(kit, spot);
  const heart = pixels(kit, scene, [' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   '], 0.085, magenta); heart.position.set(TV, 1.98, -Z + 0.06);
  for (let i = 0; i < 6; i++) rod(scene, [-3.2 + i * 0.32, i % 2 ? 1.62 : 1.94, -Z + 0.07], [-2.88 + i * 0.32, i % 2 ? 1.94 : 1.62, -Z + 0.07], 0.016, cyan).castShadow = false;

  // WEST and EAST: three pictures each in a frame of light, and a cabinet underneath
  const hang = (wallName: string, side: number, papers: Paper[], light: THREE.Material) => works.filter((w) => w.featured && w.wall === wallName).slice(0, SLOTS).forEach((w, i) => {
    const g = hotspot(`work:${w.id}`, side < 0 ? 3 : 1, [side * (X - 0.12), 1.58, side * GAP * (i - 1)], -side * Math.PI / 2);
    cover(kit, g, w, { w: 0.8, h: 1.2 }, papers[i]!, black); box(g, 0.94, 1.34, 0.05, black, 0, 0, -0.04);
    for (const s of [-1, 1]) { box(g, 0.9, 0.02, 0.02, light, 0, s * 0.635, 0).castShadow = false; box(g, 0.02, 1.29, 0.02, light, s * 0.44, 0, 0).castShadow = false; }
  });
  hang('novels', -1, READ, lilac); hang('games', 1, PLAY, cyan);

  const LONG = 3.3, TALL = 0.72;
  const carcass = (talk: string, side: number, rows: number) => {
    const g = hotspot(talk, side < 0 ? 3 : 1, [side * (X - 0.28), 0, 0], -side * Math.PI / 2);
    box(g, LONG, 0.05, 0.46, violet, 0, TALL, 0); box(g, LONG, 0.06, 0.46, black, 0, 0.05, 0); box(g, LONG, TALL, 0.03, black, 0, TALL / 2, -0.21);
    for (let i = 0; i <= 3; i++) box(g, 0.04, TALL, 0.44, violet, (i / 3 - 0.5) * (LONG - 0.04), TALL / 2, 0);
    for (let r = 0; r < rows; r++) { const y = 0.08 + r * (TALL - 0.1) / rows; if (r) box(g, LONG, 0.025, 0.42, violet, 0, y - 0.0125, 0); box(g, LONG, 0.03, 0.02, brass, 0, y + 0.05, 0.22); }
    return g;
  };
  const m4 = new THREE.Matrix4(), size = new THREE.Vector3(), at = new THREE.Vector3(), still = new THREE.Quaternion();
  /** Fills each of the three bays with things of slightly different widths, side by side. */
  const fill = (g: THREE.Object3D, rows: number, [thin, thick]: readonly [number, number], high: number, colors: readonly string[]) => {
    const all = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.34), mat('#ffffff'), 240); let n = 0;
    for (let r = 0; r < rows; r++) for (let b = 0; b < 3; b++) {
      const from = (b / 3 - 0.5) * LONG + 0.05, to = from + LONG / 3 - 0.09;
      for (let x = from; n < 240;) {
        const w = thin + rnd() * (thick - thin), h = high * (0.92 + rnd() * 0.08); if (x + w > to) break;
        all.setMatrixAt(n, m4.compose(at.set(x + w / 2, 0.08 + r * (TALL - 0.1) / rows + h / 2, 0), still, size.set(w - 0.006, h, 1))); all.setColorAt(n++, new THREE.Color(pick(colors))); x += w;
      }
    }
    all.count = n; all.receiveShadow = true; g.add(all);
  };
  fill(carcass('arcade:novel-case', -1, 1), 1, [0.1, 0.2], 0.54, ['#d9c9b0', '#8fb3c4', '#c98a94', '#5d6d8e', '#9aa87a', '#e4dcc8', '#4a3f63']);
  fill(carcass('arcade:game-case', 1, 2), 2, [0.045, 0.07], 0.25, ['#d2503f', '#e0b64a', '#3f7fb5', '#50505c', '#4f9a78', '#c9c4b4', '#8a5bb0']);

  // SOUTH: the high scores, the door, and the ladder up to the record shop
  const scores = hotspot('arcade:scores', 2, [2.05, 1.52, Z - 0.05], Math.PI);
  box(scores, 0.98, 1.24, 0.06, black, 0, 0, 0); for (const s of [-1, 1]) { box(scores, 1.02, 0.03, 0.03, magenta, 0, s * 0.63, 0.03).castShadow = false; box(scores, 0.03, 1.28, 0.03, magenta, s * 0.5, 0, 0.03).castShadow = false; }
  // alpha .5 with NoBlending = "keep this sharp" for the paint filter
  add(scores, new THREE.PlaneGeometry(0.9, 1.16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, blending: THREE.NoBlending, map: texture(400, 516, (g, w, h) => {
    g.fillStyle = '#120f1c'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle'; g.font = '700 36px Consolas, monospace'; g.fillStyle = '#ff7fc4'; g.textAlign = 'center'; g.fillText('HIGH SCORES', w / 2, 40);
    for (let i = 0; i < 10; i++) { g.fillStyle = i ? '#7fe0ea' : '#ffd75e'; const y = 96 + i * 42; g.textAlign = 'right'; g.fillText(String(i + 1), 66, y); g.textAlign = 'left'; g.fillText('AAA', 112, y); g.textAlign = 'right'; g.fillText(String(99900 - i * 4700), 366, y); }
  }) }), 0, 0, 0.035).castShadow = false;
  buildDoor(kit, hotspot('arcade:door', 2, [0.55, 0, Z - 0.06], Math.PI), '#7a3f8a', plum);
  buildLadder(kit, hotspot('arcade:ladder', 2, [-1.2, 0, Z - 0.02], Math.PI), H);

  // Light
  scene.add(new THREE.HemisphereLight('#a99ae0', '#3a2440', 1.15));
  const swing = pendant([-0.3, H, -0.7], '#a03a7a', 6, 0.12);
  sideLamp('west', hotspot('arcade:redlamp', 3, [-X + 0.05, 2.42, 0], Math.PI / 2), 1.3);
  sideLamp('east', hotspot('arcade:greenlamp', 1, [X - 0.05, 2.42, 0], -Math.PI / 2), 1.3);
  for (const s of [-1, 1]) { const wash = new THREE.SpotLight('#ffe9d0', 13, 6, 0.8, 0.8, 1.2); wash.position.set(s * 0.8, 2.6, 0); wash.target.position.set(s * X, 1.4, 0); scene.add(wash, wash.target); }
  for (const [color, power, x, y, z] of [['#58c8f0', 4, 2, 1.1, -2.1], ['#e868d0', 4, -2.6, 1.8, -2.6], ['#ffc48a', 4, -0.2, 2, 2.4]] as const) { const l = new THREE.PointLight(color, power, 5, 1.5); l.position.set(x, y, z); scene.add(l); }
  kit.dropSmallShadows();

  return {
    scene, views, hotspots: kit.hotspots,
    update(t, mood) {
      const k = mood.calm ? 0 : 1, s = t * k;
      falling.position.set(-0.06 + (Math.floor(s / 4.5) % 3) * CELL * 2, 0.17 - Math.floor((s * 2) % 9) * CELL * 0.75, 0.026);
      rings.forEach((r, i) => r.scale.setScalar(0.1 + ((s * 0.22 + i / 4) % 1) * 1.02));
      heart.scale.setScalar(1 + Math.max(0, Math.sin(s * 5.2)) * 0.05 * k);
      swing(t, mood.calm); coin.update(t, mood);
    },
    dispose: kit.dispose,
  };
}
