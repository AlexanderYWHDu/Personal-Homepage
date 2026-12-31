// The captain's room, half under the front of the island: dusk blue, windows on three sides, and the sea coming to meet you.
import * as THREE from 'three';
import { grained } from './surface.ts';
import { makeKit } from './kit.ts';
import { dressing, seascape } from './dressing.ts';
import { opening, pierced } from './shell.ts';
import { buildStairs, RISE, TREAD } from './stairs.ts';
import type { Outside, Room, View } from './types.ts';

const X = 2.3, Z = 2.1, H = 2.4, SILL = 0.96, HEAD = 2.06;
/** The stairs down: how far along the south wall, and where the first of them is. */
const WELL = 0.42, EDGE = 1.0, HALF = 0.56;
const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 1.2] },
  { name: 'east', yaw: -Math.PI / 2, eye: [-1.2, 1.6, 0] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.3] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [1.2, 1.6, 0] },
];

export function buildCaptainsRoom(_: Outside): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c1a20');
  const kit = makeKit(scene, 131);
  const { rnd, mat, add, box, cyl, ball, rod, plane, hotspot, texture, strokes, planks, sideLamp, pendant } = kit;
  const sea = kit.openSea({ astern: 1, level: -1.2, coast: false });

  const wood = mat('#5b3b2b', { roughness: 0.5 }), dark = mat('#26262c', { roughness: 0.6 }), brass = mat('#c39a4e', { roughness: 0.3, metalness: 0.55 }), worn = mat('#e6c987', { roughness: 0.2, metalness: 0.45 }), cream = mat('#e8dfc6', { roughness: 0.85 }), blue = mat('#2f4a66', { roughness: 0.6 });
  const wall = mat('#ffffff', { map: texture(1024, 512, strokes('#40597a', ['#34496a', '#51698a', '#2f4260', '#5d7797', '#3a5273'], 700, 180)) });
  const ground = plane(X * 2, Z * 2, mat('#ffffff', { map: texture(1024, 1024, (g, w, h) => { planks(g, w, h); g.globalAlpha = 0.3; g.fillStyle = '#22304a'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }, [1, 1]) }), [0, 0, 0], -Math.PI / 2, 0);
  plane(X * 2, Z * 2, mat('#26364a'), [0, H, 0], Math.PI / 2, 0); const back = plane(X * 2, H, wall, [0, H / 2, Z], 0, Math.PI);
  ground.geometry.dispose(); ground.geometry = grained(pierced(X * 2, Z * 2, [opening(WELL - HALF, -Z + 0.001, WELL + HALF, -EDGE)])); back.geometry.dispose(); back.geometry = grained(pierced(X * 2, H, [opening(-WELL - HALF, -H / 2 + 0.001, -WELL + HALF, 2.0 - H / 2)]));

  // Three walls that are mostly window. `side` turns each one's own frame, whose inside faces +z, into the room's
  for (const [yaw, half, off] of [[0, X, Z], [-Math.PI / 2, Z, X], [Math.PI / 2, Z, X]] as const) {
    const g = new THREE.Group(); g.rotation.y = yaw; scene.add(g);
    box(g, half * 2, SILL, 0.12, wall, 0, SILL / 2, -off - 0.06); box(g, half * 2, H - HEAD, 0.12, wall, 0, (H + HEAD) / 2, -off - 0.06);
    box(g, half * 2, 0.06, 0.3, wood, 0, SILL, -off + 0.07); box(g, half * 2, 0.07, 0.1, wood, 0, HEAD, -off + 0.02); box(g, half * 2, 0.16, 0.05, wood, 0, 0.08, -off + 0.03);
    for (const x of [-half * 0.42, half * 0.42]) box(g, 0.05, HEAD - SILL, 0.08, wood, x, (HEAD + SILL) / 2, -off);
    for (const x of [-half + 0.04, half - 0.04]) box(g, 0.1, H, 0.1, wood, x, H / 2, -off + 0.02);
    rod(g, [-half + 0.1, SILL + 0.09, -off + 0.2], [half - 0.1, SILL + 0.09, -off + 0.2], 0.012, brass);                  // so that nothing slides off the sill
    box(g, half * 2 + 3, 0.3, 1.3, mat('#5a6a5c'), 0, SILL - 0.24, -off - 0.78);                                          // the grass outside is at the height of the sill
  }
  for (let i = 0; i < 46; i++) { const s = Math.floor(rnd() * 3), along = (rnd() - 0.5) * 4.4, out = 0.3 + rnd() * 0.9, at: [number, number] = s === 0 ? [along, -Z - out] : [(s === 1 ? 1 : -1) * (X + out), along]; rod(scene, [at[0], SILL - 0.1, at[1]], [at[0] + (rnd() - 0.5) * 0.06, SILL + 0.02 + rnd() * 0.09, at[1]], 0.007, mat('#75866a'), 0.002); }
  for (const z of [-1.1, 1.1]) box(scene, X * 2, 0.12, 0.14, wood, 0, H - 0.06, z);

  // NORTH: the wheel, and what is in front of it
  const ahead = hotspot('fore:ahead', 0, [0, 1.62, -Z - 3]); ahead.add(new THREE.Mesh(new THREE.PlaneGeometry(9, 1.9), new THREE.MeshBasicMaterial({ visible: false })));
  const helm = hotspot('fore:helm', 0, [0, 0, -Z + 0.62]), hub = 0.98, R = 0.36;
  box(helm, 0.5, 0.1, 0.42, dark, 0, 0.05, -0.12); cyl(helm, 0.1, 0.17, 0.86, wood, 0, 0.5, -0.12, 28); add(helm, new THREE.SphereGeometry(0.13, 24, 16), brass, 0, hub, -0.12); rod(helm, [0, hub, -0.12], [0, hub, 0.06], 0.04, brass);
  const wheel = new THREE.Group(); wheel.position.set(0, hub, 0.06); helm.add(wheel);
  add(wheel, new THREE.TorusGeometry(R, 0.034, 14, 60), wood, 0, 0, 0); for (const s of [-1, 1]) add(wheel, new THREE.TorusGeometry(R, 0.01, 8, 56), brass, 0, 0, s * 0.034);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, at = (r: number): [number, number, number] => [Math.cos(a) * r, Math.sin(a) * r, 0]; rod(wheel, at(0.05), at(R), 0.018, wood); rod(wheel, at(R), at(R + 0.14), 0.021, i === 1 ? worn : wood, 0.026); }
  cyl(wheel, 0.07, 0.07, 0.07, brass, 0, 0, 0, 28).rotation.x = Math.PI / 2;
  const compass = new THREE.Group(); compass.position.set(0.78, SILL + 0.03, -Z + 0.12); scene.add(compass); cyl(compass, 0.1, 0.12, 0.05, brass, 0, 0.025, 0, 30); add(compass, new THREE.CircleGeometry(0.085, 30), kit.print({ map: texture(128, 128, (g, w) => { g.fillStyle = '#efe6cd'; g.fillRect(0, 0, w, w); g.translate(64, 64); g.fillStyle = '#a5321f'; g.beginPath(); g.moveTo(0, -46); g.lineTo(9, 0); g.lineTo(-9, 0); g.fill(); g.fillStyle = '#22303c'; g.beginPath(); g.moveTo(0, 46); g.lineTo(9, 0); g.lineTo(-9, 0); g.fill(); }) }), 0, 0.053, 0).rotation.x = -Math.PI / 2;

  // EAST: the chart table under the window, with the chart and the log on it, and its lamp
  const top = 0.92, desk = new THREE.Group(); desk.position.set(X - 0.52, 0, 0.0); scene.add(desk);
  box(desk, 0.84, 0.05, 2.5, wood, 0, top - 0.03, 0); for (const z of [-1.18, 1.18]) for (const x of [-0.34, 0.34]) box(desk, 0.07, top - 0.05, 0.07, wood, x, (top - 0.05) / 2, z); for (let i = 0; i < 3; i++) { box(desk, 0.02, 0.13, 0.74, blue, -0.4, top - 0.14, (i - 1) * 0.8); ball(desk, 0.018, brass, -0.42, top - 0.14, (i - 1) * 0.8); } box(desk, 0.03, 0.035, 2.5, brass, -0.42, top + 0.01, 0);
  /** A sloped board on the table, tipped towards whoever is reading. Its own +y is the top of the page. */
  const board = (talk: string, z: number, w: number, h: number, tip: number) => { const g = hotspot(talk, 1, [X - 0.6, top, z], -Math.PI / 2), page = new THREE.Group(); page.position.set(0, h * Math.sin(tip) / 2 + 0.02, 0); page.rotation.x = -Math.PI / 2 + tip; g.add(page); box(page, w + 0.06, h + 0.06, 0.02, dark, 0, 0, -0.012); return page; };
  const map = board('fore:chart', -0.56, 1.06, 0.62, 0.42);
  add(map, new THREE.PlaneGeometry(1.06, 0.62), kit.print({ map: texture(848, 496, (g, w, h) => {
    strokes('#a9bfbe', ['#97b0b1', '#b8cbc6', '#9fb7b5'], 90, 170)(g, w, h); g.strokeStyle = '#6f9396'; g.lineWidth = 3; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, h); g.stroke(); } for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(0, i * h / 5); g.lineTo(w, i * h / 5); g.stroke(); }
    g.fillStyle = '#3f6067'; g.font = '22px Georgia, serif'; for (let i = 0; i < 60; i++) g.fillText(String(20 + Math.floor(rnd() * 70)), rnd() * w, rnd() * h);
    g.strokeStyle = '#1c2a33'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * 0.44, h); g.bezierCurveTo(w * 0.4, h * 0.82, w * 0.52, h * 0.72, w * 0.5, h * 0.5); g.stroke(); g.beginPath(); g.arc(w * 0.5, h * 0.5, 13, 0, 6.3); g.stroke();       // comes in from the edge and stops half-way
  }) }), 0, 0, 0.002).castShadow = false; for (const [x, y] of [[-0.48, 0.26], [0.48, 0.26], [-0.48, -0.26], [0.48, -0.26]] as const) cyl(map, 0.03, 0.03, 0.02, brass, x, y, 0.012, 18).rotation.x = Math.PI / 2;
  const log = board('fore:log', 0.55, 0.72, 0.48, 0.5);
  for (const s of [-1, 1]) { const leaf = new THREE.Group(); leaf.position.x = s * 0.178; leaf.rotation.y = s * -0.1; log.add(leaf); box(leaf, 0.35, 0.46, 0.035, cream, 0, 0, 0.022).castShadow = false; add(leaf, new THREE.PlaneGeometry(0.33, 0.44), kit.print({ map: texture(256, 340, (g, w, h) => { strokes('#cfc4a6', ['#c0b390', '#dcd2b6'], 24, 90)(g, w, h); g.strokeStyle = '#33404a'; g.lineCap = 'round'; g.lineWidth = 5; for (let i = 0; i < (s < 0 ? 11 : 6); i++) { const y = 40 + i * 26; g.beginPath(); g.moveTo(26, y); for (let x = 26; x < 210 - rnd() * 40; x += 9) g.lineTo(x + 5, y + (rnd() - 0.5) * 9); g.stroke(); } }) }), 0, 0, 0.041).castShadow = false; }
  box(log, 0.03, 0.47, 0.012, mat('#8e2a1c'), 0.02, -0.02, 0.05).castShadow = false;
  rod(scene, [X - 0.8, top + 0.02, 1.02], [X - 0.62, top + 0.02, 1.1], 0.011, dark, 0.004);                                // the pen
  for (let i = 0; i < 4; i++) { const r = cyl(scene, 0.035, 0.035, 0.6, i % 2 ? cream : mat('#c9d6d4'), X - 0.3 + (i % 3) * 0.075, top + 0.04 + (i > 2 ? 0.06 : 0), -0.95 + (i % 3) * 0.02, 14); r.rotation.x = Math.PI / 2; }

  // WEST: nothing between you and the water but a pipe to talk down
  const tube = hotspot('fore:tube', 3, [-X + 0.24, 0, 0.62], Math.PI / 2);
  rod(tube, [0, 0, 0], [0, 1.12, 0], 0.035, brass); const bend = add(tube, new THREE.TorusGeometry(0.11, 0.035, 12, 20, Math.PI / 2), brass, 0, 1.12, 0.11); bend.rotation.y = Math.PI / 2; const bell = add(tube, new THREE.CylinderGeometry(0.11, 0.036, 0.16, 30, 1, true), mat('#c39a4e', { roughness: 0.3, metalness: 0.55, side: THREE.DoubleSide }), 0, 1.23, 0.18); bell.rotation.x = Math.PI / 2; for (const y of [0.3, 0.8]) box(tube, 0.13, 0.05, 0.1, dark, 0, y, -0.05);
  const case_ = new THREE.Group(); case_.position.set(-X + 0.3, 0, -0.75); scene.add(case_); box(case_, 0.42, 0.72, 1.3, wood, 0, 0.36, 0); box(case_, 0.46, 0.04, 1.36, dark, 0, 0.74, 0); for (let i = 0; i < 12; i++) box(case_, 0.02, 0.4 + rnd() * 0.12, 0.07 + rnd() * 0.02, mat(['#7a3326', '#2f4a66', '#b39455', '#38493f'][i % 4]!), 0.22, 0.34, -0.55 + i * 0.1); rod(case_, [0.25, 0.3, -0.62], [0.25, 0.3, 0.62], 0.01, brass);

  // SOUTH: the stairs down to the corridor with a rail round them, and one empty chair
  buildStairs(kit, [WELL, 0, EDGE], Math.PI, -9, '#ffb469', Z - EDGE);
  const down = hotspot('fore:door', 2, [WELL, 0, Z - 0.06], Math.PI), front = Z - 0.06 - EDGE;
  for (const s of [-1, 1]) {
    box(down, 0.09, 2.06, 0.1, wood, s * (HALF + 0.045), 1.03, 0.01); box(down, 0.05, 0.05, front, wood, s * (HALF + 0.03), 0.025, front / 2);
    rod(down, [s * (HALF + 0.04), 0, front], [s * (HALF + 0.04), 0.96, front], 0.028, brass); ball(down, 0.045, brass, s * (HALF + 0.04), 0.99, front); rod(down, [s * (HALF + 0.04), 0.5, front], [s * (HALF + 0.04), 0.5, 0.04], 0.013, brass); rod(down, [s * (HALF + 0.04), 0.94, front], [s * (HALF + 0.04), 0.94, 0.04], 0.022, wood);
  }
  box(down, HALF * 2 + 0.28, 0.1, 0.12, wood, 0, 2.05, 0.02); box(down, HALF * 2, 0.03, 0.06, worn, 0, 0.0, front - 0.02);
  down.userData.way = { kind: 'stairs', rise: -RISE * 8 };
  const chair = hotspot('fore:chair', 2, [-1.12, 0, 1.12], Math.PI + 0.5);
  cyl(chair, 0.24, 0.26, 0.03, brass, 0, 0.015, 0, 36); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ball(chair, 0.02, dark, Math.cos(a) * 0.2, 0.035, Math.sin(a) * 0.2); } cyl(chair, 0.05, 0.07, 0.42, dark, 0, 0.23, 0, 24);
  box(chair, 0.56, 0.1, 0.52, blue, 0, 0.49, 0); box(chair, 0.6, 0.05, 0.56, wood, 0, 0.43, 0); box(chair, 0.52, 0.56, 0.08, blue, 0, 0.92, -0.25).rotation.x = -0.12; box(chair, 0.6, 0.07, 0.1, wood, 0, 1.22, -0.3).rotation.x = -0.12;
  for (const s of [-1, 1]) { rod(chair, [s * 0.29, 0.44, -0.23], [s * 0.29, 1.24, -0.31], 0.026, wood); rod(chair, [s * 0.3, 0.44, 0.2], [s * 0.3, 0.7, 0.22], 0.022, wood); box(chair, 0.065, 0.045, 0.52, wood, s * 0.3, 0.72, -0.02); }
  for (let i = 0; i < 3; i++) { rod(scene, [1.45 + i * 0.22, 1.72, Z - 0.02], [1.45 + i * 0.22, 1.72, Z - 0.1], 0.014, brass); } box(scene, 0.75, 0.09, 0.03, wood, 1.67, 1.74, Z - 0.02); const oil = mat('#c08f2c', { roughness: 0.55 }), coat = cyl(scene, 0.09, 0.24, 0.84, oil, 1.67, 1.28, Z - 0.13, 20); coat.scale.z = 0.4; for (const s of [-1, 1]) rod(scene, [1.67 + s * 0.1, 1.62, Z - 0.13], [1.67 + s * 0.25, 1.06, Z - 0.15], 0.055, oil, 0.07); rod(scene, [1.67, 1.68, Z - 0.19], [1.67, 0.9, Z - 0.235], 0.008, dark);        // one oilskin on three pegs

  // Light: the evening outside, and the one lamp somebody left on
  scene.add(new THREE.HemisphereLight('#a9bfdc', '#39404e', 1.5));
  const swing = pendant([X - 0.75, H, 0.6], '#2f4a66', 3.4, 0.2);
  const dusk = new THREE.SpotLight('#8fb0dd', 14, 12, 0.6, 0.6, 1.2); dusk.position.set(0.4, 2.2, -5); dusk.target.position.set(0, 0.9, 0); scene.add(dusk, dusk.target); kit.still(dusk);
  for (const [color, power, x, y, z] of [['#ffd9a8', 2.8, -0.2, 1.8, 0.7], ['#a8c4ea', 2.4, -0.9, 1.7, -0.6]] as const) { const l = new THREE.PointLight(color, power, 5, 1.5); l.position.set(x, y, z); scene.add(l); }
  const d = dressing(kit); d.picture(-1.35, 1.72, Z - 0.02, Math.PI, 0.72, 0.48, seascape(kit, '#8f9ab0', '#1f4560', '#f2d6a0')); d.plant(-2.0, 0, Z - 0.3, 0.8, '#8a6a30');
  {   // a barometer by the stairs
    const g = d.spot(-0.52, 1.62, Z - 0.02, Math.PI); cyl(g, 0.13, 0.13, 0.05, wood, 0, 0, 0.025, 32).rotation.x = Math.PI / 2; cyl(g, 0.1, 0.1, 0.01, d.paint('plain', '#e6dcc0'), 0, 0, 0.055, 32).rotation.x = Math.PI / 2; add(g, new THREE.TorusGeometry(0.105, 0.012, 8, 32), brass, 0, 0, 0.055); rod(g, [0, -0.02, 0.065], [0.05, 0.06, 0.065], 0.005, d.paint('plain', '#8e2a1c'));
  }
  d.done();
  sideLamp('west', hotspot('fore:redlamp', 3, [-X + 0.06, (H + HEAD) / 2 + 0.02, 0], Math.PI / 2), 1); sideLamp('east', hotspot('fore:greenlamp', 1, [X - 0.06, (H + HEAD) / 2 + 0.02, 0], -Math.PI / 2), 1);
  kit.dropSmallShadows();

  kit.fill('indoors');
  return {
    scene, views, hotspots: kit.hotspots,
    update(t, { calm, spare }) { const s = calm ? 0 : t; sea.update(s, spare); swing(t, calm); wheel.rotation.z = Math.sin(s * 0.31) * 0.16 + Math.sin(s * 0.13 + 1) * 0.1; },
    where: 'indoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
