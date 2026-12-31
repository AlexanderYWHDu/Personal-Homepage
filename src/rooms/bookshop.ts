// The bookshop: deep blue, narrow windows like spines, and everything buckled down for the night.
import * as THREE from 'three';
import { grained } from './surface.ts';
import type { Work } from '../content/types.ts';
import { buildCatalogue } from './catalogue.ts';
import { cover } from './covers.ts';
import { PAPERS } from './papers.ts';
import { dressing, seascape } from './dressing.ts';
import { makeKit } from './kit.ts';
import { buildDoor, buildHatch, buildShell } from './shell.ts';
import type { Room, View } from './types.ts';

/** Where the hatch is in the floor. */
const HATCH: [number, number] = [0.44, -1.14];
const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 2] },
  { name: 'east', yaw: -Math.PI / 2, eye: [-1.15, 1.6, 0] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.15] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [-0.25, 1.6, 0] },
];
const SHELVES = 4, GAP = 0.94;
const papers = PAPERS['bookshop:west']!;

export function buildBookshop(works: Work[]): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b1420');
  const kit = makeKit(scene, 11);
  const { rnd, pick, mat, add, box, cyl, ball, rod, hotspot, texture, strokes, planks, sideLamp, pendant } = kit;

  const navy = mat('#223f5e', { roughness: 0.6 }), sky = mat('#345a80', { roughness: 0.6 });
  const walnut = mat('#5a3b29'), pale = mat('#7a5236'), dark = mat('#2a2628'), brass = mat('#b58a45', { roughness: 0.4, metalness: 0.5 });
  const wall = mat('#ffffff', { map: texture(1024, 512, strokes('#2c4a6b', ['#203853', '#3a5f82', '#27435f', '#486a85', '#1f2f49', '#4d5f74'], 900, 190)) });
  const floor = mat('#c9b8a8', { map: texture(1024, 1024, planks, [1.4, 1.4]) });
  const X = 3.6, Z = 3.4, H = 3.1;

  // Three windows, tall and narrow, side by side
  const PANES = [-0.78, 0, 0.78], PW = 0.24, LOW = 0.95, HIGH = 2.5;
  const holes = PANES.map((c) => {
    const p = new THREE.Path();
    p.moveTo(c - PW, LOW); p.lineTo(c - PW, HIGH); p.lineTo(c + PW, HIGH); p.lineTo(c + PW, LOW); p.closePath();
    return p;
  });
  buildShell(kit, { x: X, z: Z, h: H, wall, floor, ceiling: '#263443', trim: walnut, eastHoles: holes, hatch: HATCH });

  // Books by the hundred: every one a box, no two quite the same height
  const colors = ['#8c3a2c', '#c79a4e', '#d9cda9', '#5f6d45', '#a45f34', '#3b2a35', '#b9b094', '#73403a', '#2f5a5c', '#e0b35c'];
  const spines = new THREE.InstancedMesh(grained(new THREE.BoxGeometry(1, 1, 1), 'y'), mat('#ffffff'), 1100);
  let n = 0; const m4 = new THREE.Matrix4(), turn = new THREE.Quaternion(), lean = new THREE.Quaternion(), e = new THREE.Euler();
  /** A case of shelves against a wall, `yaw` facing into the room; x runs along it. */
  const bookcase = (cx: number, cz: number, yaw: number, width: number, levels: number[], top: number, wood = walnut) => {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = yaw; scene.add(g);
    turn.setFromEuler(e.set(0, yaw, 0));
    for (const s of [-1, 1]) box(g, 0.06, top, 0.36, wood, s * width / 2, top / 2, 0);
    box(g, width + 0.14, 0.07, 0.42, wood, 0, top, 0); box(g, width, top, 0.03, dark, 0, top / 2, -0.17);
    for (const y of levels) {
      box(g, width, 0.045, 0.34, wood, 0, y - 0.022, 0);
      box(g, width, 0.022, 0.022, brass, 0, y + 0.085, 0.175);     // fiddle rail
      for (let x = -width / 2 + 0.05; x < width / 2 - 0.09 && n < 1100;) {
        if (rnd() < 0.035) { x += 0.1; continue; }
        const w = 0.022 + rnd() * 0.04, h = 0.21 + rnd() * 0.13, d = 0.2 + rnd() * 0.06;
        lean.setFromEuler(e.set(0, 0, rnd() < 0.07 ? 0.16 : 0));
        m4.compose(new THREE.Vector3(x + w / 2, y + h / 2, 0.02).applyQuaternion(turn).add(g.position), turn.clone().multiply(lean), new THREE.Vector3(w, h, d));
        spines.setMatrixAt(n, m4); spines.setColorAt(n++, new THREE.Color(pick(colors)));
        x += w + 0.003;
      }
    }
  };

  // NORTH: a wall of books, the long desk, the register, the keeper
  bookcase(-1.6, -Z + 0.22, 0, 3.1, [1.2, 1.62, 2.04, 2.46], 2.86, navy);
  bookcase(1.6, -Z + 0.22, 0, 3.1, [1.2, 1.62, 2.04, 2.46], 2.86, navy);
  box(scene, 4.6, 0.9, 0.6, navy, 0, 0.45, -2.1);
  box(scene, 4.8, 0.06, 0.82, pale, 0, 0.94, -2.08);
  for (let i = -3; i <= 3; i++) box(scene, 0.56, 0.62, 0.02, sky, i * 0.64, 0.47, -1.79);
  box(scene, 4.8, 0.05, 0.02, brass, 0, 0.99, -1.68);              // and a rail on the desk as well
  cyl(scene, 0.1, 0.1, 0.012, dark, 0.02, 0.972, -1.98); cyl(scene, 0.05, 0.065, 0.1, mat('#17324f', { roughness: 0.2 }), 0.02, 1.02, -1.98); cyl(scene, 0.026, 0.026, 0.04, brass, 0.02, 1.08, -1.98);
  rod(scene, [0.03, 1.08, -1.98], [0.13, 1.33, -2.06], 0.006, mat('#e8dfc6'), 0.014);

  const ledger = hotspot('bookshop:ledger', 0, [0.95, 0.97, -1.98], -0.12);
  const slope = new THREE.Group(); slope.rotation.x = 0.42; slope.position.y = 0.14; ledger.add(slope);
  box(ledger, 0.9, 0.16, 0.1, pale, 0, 0.09, -0.2); box(slope, 1.0, 0.03, 0.62, pale, 0, -0.02, 0);
  const ruled = (written: boolean) => kit.print({ map: texture(256, 320, (g, w, h) => {
    g.fillStyle = '#ece2c4'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#9fb2b4'; g.lineWidth = 2;
    for (let y = 40; y < h; y += 30) { g.beginPath(); g.moveTo(14, y); g.lineTo(w - 14, y); g.stroke(); }
    g.strokeStyle = '#b5594a'; for (const x of [96, 176]) { g.beginPath(); g.moveTo(x, 14); g.lineTo(x, h - 14); g.stroke(); }
    if (!written) return;
    g.strokeStyle = '#2b3140'; g.lineWidth = 5;
    for (let i = 0; i < 9; i++) for (const [x, len] of [[22, 60], [106, 50], [186, 48]] as const) {
      if (i === 5 && x > 90) continue;                             // one line is only a title
      g.beginPath(); g.moveTo(x, 58 + i * 30); g.lineTo(x + len * (0.6 + rnd() * 0.4), 57 + i * 30); g.stroke();
    }
  }) });
  for (const s of [-1, 1]) {
    box(slope, 0.44, 0.05, 0.54, mat('#efe6cb'), s * 0.225, 0.02, 0);
    const leaf = add(slope, new THREE.PlaneGeometry(0.42, 0.52), ruled(s > 0), s * 0.225, 0.048, 0); leaf.rotation.x = -Math.PI / 2;
  }
  box(slope, 0.94, 0.02, 0.58, mat('#5f2a2b'), 0, -0.006, 0);

  const spot = hotspot('bookshop:keeper', 0, [-0.64, 0, -1.13], 0.16);
  spot.scale.setScalar(0.92);
  const index = buildCatalogue(kit, spot);

  buildHatch(kit, hotspot('bookshop:hatch', 0, [HATCH[0], 0, HATCH[1]]), { x: X, z: Z, floor }, '#8fd0a8');

  // EAST: the windows, a ledge below them, the ladder on its hooks
  const sea = kit.sea(26, 13, [X + 6, 1.6, 0], -Math.PI / 2);
  const panes = hotspot('bookshop:window', 1, [X - 0.03, 0, 0], -Math.PI / 2);
  for (const c of PANES) {
    for (const s of [-1, 1]) box(panes, 0.07, HIGH - LOW + 0.14, 0.12, walnut, c + s * (PW + 0.03), (HIGH + LOW) / 2, 0);
    for (const y of [LOW - 0.03, HIGH + 0.03]) box(panes, PW * 2 + 0.13, 0.07, 0.12, walnut, c, y, 0);
    box(panes, PW * 2, 0.03, 0.05, brass, c, (HIGH + LOW) / 2 + 0.2, 0);
    const hit = new THREE.Mesh(new THREE.PlaneGeometry(PW * 2, HIGH - LOW), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(c, (HIGH + LOW) / 2, 0); panes.add(hit);
  }
  box(scene, 0.42, 0.06, 2.5, pale, X - 0.21, 0.74, 0); box(scene, 0.34, 0.7, 2.3, walnut, X - 0.17, 0.36, 0);
  box(scene, 0.02, 0.04, 2.5, brass, X - 0.42, 0.79, 0);
  for (const [z, y, r] of [[-0.86, 0.8, 0.1], [-0.84, 0.85, 0.3], [-0.87, 0.895, -0.1]] as const) box(scene, 0.2, 0.045, 0.29, mat(pick(colors)), X - 0.22, y, z, r);
  cyl(scene, 0.045, 0.036, 0.09, mat('#e2d9c0', { roughness: 0.4 }), X - 0.24, 0.815, 0.62);
  bookcase(X - 0.2, -2.45, -Math.PI / 2, 1.5, [0.2, 0.62, 1.04, 1.46, 1.88], 2.3);
  bookcase(X - 0.2, 2.35, -Math.PI / 2, 1.7, [0.2, 0.62, 1.04, 1.46, 1.88, 2.3], 2.72);

  const ladder = hotspot('bookshop:ladder', 1, [X - 0.52, 0, 2.0], -Math.PI / 2);
  const lift = new THREE.Group(); lift.rotation.x = -0.1; ladder.add(lift);
  for (const s of [-1, 1]) rod(lift, [s * 0.24, 0.02, 0.12], [s * 0.2, 2.66, 0.12], 0.028, pale);
  for (let i = 0; i < 8; i++) rod(lift, [-0.235 + i * 0.004, 0.3 + i * 0.31, 0.12], [0.235 - i * 0.004, 0.3 + i * 0.31, 0.12], 0.018, pale);
  for (const y of [0.42, 2.16]) for (const s of [-1, 1]) {
    const strap = add(ladder, new THREE.TorusGeometry(0.055, 0.016, 8, 20), brass, s * 0.225, y, 0.11 - y * 0.1); strap.rotation.x = Math.PI / 2;
    box(ladder, 0.05, 0.05, 0.3, brass, s * 0.225, y, -0.02 - y * 0.1);
  }

  // SOUTH: the door, and somebody's oilskin
  buildDoor(kit, hotspot('bookshop:door', 2, [0.5, 0, Z - 0.06], Math.PI), '#1f4a55', walnut);
  bookcase(2.35, Z - 0.2, Math.PI, 1.7, [0.2, 0.62, 1.04, 1.46, 1.88], 2.3);
  const hook = hotspot('bookshop:coat', 2, [-1.15, 2.05, Z - 0.1], Math.PI);
  box(hook, 0.5, 0.1, 0.04, walnut, 0, 0.03, 0); rod(hook, [0, 0.02, 0], [0, 0.0, 0.13], 0.014, brass); ball(hook, 0.026, brass, 0, 0.0, 0.14);
  const coat = new THREE.Group(); coat.position.set(0, -0.02, 0.13); hook.add(coat);
  const oilskin = mat('#c99a35', { roughness: 0.42, side: THREE.DoubleSide }), seam = mat('#8f6a22');
  const cut = new THREE.Shape();
  cut.moveTo(-0.07, 0); cut.quadraticCurveTo(-0.22, -0.05, -0.25, -0.13); cut.lineTo(-0.23, -0.45); cut.quadraticCurveTo(-0.27, -0.85, -0.34, -1.14);
  cut.quadraticCurveTo(0, -1.22, 0.34, -1.14); cut.quadraticCurveTo(0.27, -0.85, 0.23, -0.45); cut.lineTo(0.25, -0.13); cut.quadraticCurveTo(0.22, -0.05, 0.07, 0); cut.closePath();
  add(coat, new THREE.ExtrudeGeometry(cut, { depth: 0.09, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 4, curveSegments: 14 }), oilskin, 0, 0, -0.06);
  for (const s of [-1, 1]) {
    rod(coat, [s * 0.25, -0.13, 0], [s * 0.36, -0.72, 0.05], 0.085, oilskin, 0.062); cyl(coat, 0.066, 0.066, 0.04, seam, s * 0.36, -0.73, 0.05, 18);
    box(coat, 0.15, 0.035, 0.02, seam, s * 0.16, -0.72, 0.078);
  }
  const collar = add(coat, new THREE.TorusGeometry(0.095, 0.035, 10, 28), oilskin, 0, 0, 0); collar.rotation.x = Math.PI / 2 - 0.3;
  box(coat, 0.012, 1.0, 0.012, seam, 0.02, -0.62, 0.075);
  for (let i = 0; i < 4; i++) ball(coat, 0.018, dark, 0.055, -0.2 - i * 0.2, 0.078);

  // WEST: the four, face out on a railed ledge, and a case for the rest
  works.filter((w) => w.featured).slice(0, SHELVES).forEach((w, i) => {
    const g = hotspot(`work:${w.id}`, 3, [-X + 0.13, 1.72, GAP * (1.5 - i)], Math.PI / 2);
    cover(kit, g, w, { w: 0.56, h: 0.84 }, papers[i]!, mat('#e6dcc0')).rotation.x = -0.07;
    box(g, 0.68, 0.04, 0.17, walnut, 0, -0.45, 0.03); box(g, 0.68, 0.05, 0.02, brass, 0, -0.4, 0.12);
  });
  const shelf = hotspot('bookshop:shelf', 3, [-X + 0.24, 0, 0], Math.PI / 2);
  box(shelf, 4.0, 0.06, 0.46, pale, 0, 1.0, 0); box(shelf, 3.9, 0.98, 0.03, dark, 0, 0.5, -0.2);
  for (let i = 0; i <= 4; i++) box(shelf, 0.05, 1.0, 0.42, walnut, -1.95 + i * 0.975, 0.5, 0);
  for (const y of [0.12, 0.55]) { box(shelf, 3.9, 0.04, 0.42, walnut, 0, y, 0); box(shelf, 3.9, 0.022, 0.022, brass, 0, y + 0.1, 0.2); }
  for (const [x, y, r] of [[-1.5, 0.145, 0.2], [0.42, 0.575, -0.3], [1.3, 0.145, 0.1]] as const) box(shelf, 0.17, 0.01, 0.11, mat('#ece2c4'), x, y, 0.05, r);
  turn.setFromEuler(e.set(0, Math.PI / 2, 0));                     // some of it is taken; there is plenty of later left
  for (const [bay, y, from, to] of [[0, 0.57, 0, 0.62], [1, 0.57, 0, 0.42], [2, 0.57, 0.5, 0.9], [3, 0.57, 0, 0.9], [0, 0.14, 0.5, 0.9], [1, 0.14, 0, 0.9], [2, 0.14, 0, 0.55], [3, 0.14, 0, 0.36]] as const)
    for (let x = -1.91 + bay * 0.975 + from; x < -1.91 + bay * 0.975 + to && n < 1100;) {
      const w = 0.022 + rnd() * 0.04, h = 0.22 + rnd() * 0.12, last = x + w + 0.05 > -1.91 + bay * 0.975 + to; lean.setFromEuler(e.set(0, 0, last && to < 0.9 ? 0.2 : 0));
      m4.compose(new THREE.Vector3(x + w / 2 + (last ? 0.02 : 0), y + h / 2, 0.02).applyQuaternion(turn).add(shelf.position), turn.clone().multiply(lean), new THREE.Vector3(w, h, 0.2 + rnd() * 0.06)); spines.setMatrixAt(n, m4); spines.setColorAt(n++, new THREE.Color(pick(colors))); x += w + 0.003;
    }

  // The rest of the room
  const d = dressing(kit);
  d.wainscot(X, Z, 0.92, '#203a56', '#4e3527', 1.2); d.doormat(0.5, Z - 0.5); d.rug(0.2, 1.2, 2.3, 1.5, ['#274a5c', '#c9a35e', '#8c3a2c'], -0.05);
  d.umbrellas(-0.42, Z - 0.26, ['#8c3a2c', '#5f6d45']); d.stool(-2.0, Z - 0.42, '#8c6243', 0.46); d.pile(-2.0, 0.485, Z - 0.42, 5, colors); d.pile(-2.55, 0, Z - 0.35, 7, colors); d.plant(-3.1, 0, Z - 0.5, 1.2, '#30506a');
  d.picture(-2.3, 1.72, Z - 0.03, Math.PI, 0.74, 0.52, seascape(kit, '#7d8fa8', '#22405a', '#eecf94'));
  {   // a globe on the ledge under the windows
    const g = d.spot(X - 0.25, 0.77, 0.05, 0.4); d.lathe(g, [[0, 0], [0.09, 0], [0.085, 0.015], [0.03, 0.03], [0.015, 0.06], [0, 0.06]], d.paint('plain', '#5a3b29')); ball(g, 0.115, d.paint('plain', '#3f7f93', { roughness: 0.4 }), 0, 0.2, 0); for (const [a, b, s] of [[0.5, 0.2, 0.07], [2.2, -0.1, 0.06], [3.7, 0.3, 0.075], [5.0, -0.25, 0.05]] as const) ball(g, s, d.paint('plain', '#c9b06c'), Math.sin(a) * 0.055, 0.2 + b * 0.18, Math.cos(a) * 0.055); add(g, new THREE.TorusGeometry(0.132, 0.007, 8, 40), brass, 0, 0.2, 0).rotation.set(0, 0, 0.4);
  }
  {   // a chair pulled up to it
    const g = d.spot(X - 0.92, 0, 0.25, -Math.PI / 2 + 0.3), m = d.paint('plain', '#7a5236'), c = d.paint('plain', '#8c3a2c'); box(g, 0.46, 0.05, 0.44, m, 0, 0.45, 0); box(g, 0.42, 0.05, 0.4, c, 0, 0.49, 0); for (const x of [-0.2, 0.2]) { rod(g, [x, 0, 0.19], [x, 0.44, 0.17], 0.02, m); rod(g, [x, 0, -0.21], [x, 0.98, -0.23], 0.02, m); } for (const y of [0.68, 0.82, 0.95]) box(g, 0.4, 0.06, 0.02, m, 0, y, -0.225); for (const z of [0.18, -0.2]) rod(g, [-0.2, 0.2, z], [0.2, 0.2, z], 0.012, m);
  }
  d.done();

  // light
  scene.add(new THREE.HemisphereLight('#8fb0d0', '#352a28', 0.95));
  const swing = pendant([0, H, -1.1], '#8a6530');
  sideLamp('west', hotspot('bookshop:redlamp', 3, [-X + 0.05, 2.55, 0], Math.PI / 2), 1.5);
  sideLamp('east', hotspot('bookshop:greenlamp', 1, [X - 0.05, 2.6, -1.4], -Math.PI / 2), 2.6);
  const dusk = new THREE.SpotLight('#ff9a5c', 30, 12, 0.5, 0.5, 1.2);
  dusk.position.set(X + 3, 2.7, 0.2); dusk.target.position.set(-1, 0.2, 0); scene.add(dusk, dusk.target); kit.still(dusk);
  const wash = new THREE.SpotLight('#ffe2b8', 11, 6.5, 0.85, 0.8, 1.2);   // picture light on the four
  wash.position.set(-0.6, 2.9, 0); wash.target.position.set(-X, 1.45, 0); scene.add(wash, wash.target);
  const fill = new THREE.PointLight('#e0b080', 5, 7, 1.5); fill.position.set(-0.6, 2.3, 1.6); scene.add(fill);
  const porch = new THREE.PointLight('#ffc890', 4, 5, 1.5); porch.position.set(-0.5, 2.4, 1.9); scene.add(porch);

  spines.count = n; spines.castShadow = spines.receiveShadow = true; scene.add(spines);

  kit.fill('indoors');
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
