// The corridor under the island: iron grey, no windows, four rooms along the sides and at each end a door that takes some opening.
import * as THREE from 'three';
import { grained } from './surface.ts';
import { makeKit, type Draw, type P3 } from './kit.ts';
import { buildClock, buildDoor, opening, pierced } from './shell.ts';
import { buildStairs, RISE } from './stairs.ts';
import type { Outside, Room, View } from './types.ts';

const X = 1.5, Z = 4.2, H = 2.6, DOOR = 1;
const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 1.6] },
  { name: 'east', yaw: -Math.PI / 2, eye: [-1.4, 1.6, 0] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.6] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [1.4, 1.6, 0] },
];

/** What is painted on the plate over each door. The canvas is 128 square. */
const signs: Record<string, Draw> = {
  arcade: (g) => { g.fillRect(50, 22, 28, 84); g.fillRect(22, 50, 84, 28); },
  contemplation: (g) => { g.beginPath(); g.arc(64, 64, 36, 0.5, 5.9); g.stroke(); },
  'anime-room': (g) => { g.strokeRect(24, 46, 80, 58); g.beginPath(); g.moveTo(44, 18); g.lineTo(64, 46); g.lineTo(84, 18); g.stroke(); },
  'composition-room': (g) => { g.beginPath(); g.moveTo(50, 20); g.lineTo(76, 50); g.lineTo(54, 70); g.lineTo(80, 96); g.quadraticCurveTo(46, 84, 66, 112); g.stroke(); },
};
/** Each room's own colour, on its door. */
const ROOMS = [
  { id: 'arcade', side: -1, z: -DOOR, leaf: '#4c3a78', glow: '#a273ff' },
  { id: 'anime-room', side: -1, z: DOOR, leaf: '#b0623a', glow: '#ffa95e' },
  { id: 'contemplation', side: 1, z: -DOOR, leaf: '#234038', glow: '#8fd0a8' },
  { id: 'composition-room', side: 1, z: DOOR, leaf: '#6b6078', glow: '#cbb4ea' },
];

export function buildCorridor(now: Outside): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#101416');
  const kit = makeKit(scene, 53);
  const { mat, add, box, cyl, ball, rod, plane, hotspot, texture, strokes, sideLamp } = kit;

  const iron = mat('#59646a', { roughness: 0.55, metalness: 0.25 }), deep = mat('#39434a', { roughness: 0.6 }), dark = mat('#22282b'), brass = mat('#b58a45', { roughness: 0.4, metalness: 0.5 }), wood = mat('#6a4a33', { roughness: 0.6 });
  const lagging = mat('#c9c2ae', { roughness: 0.95 }), copper = mat('#a4613d', { roughness: 0.45, metalness: 0.4 });
  const wall = mat('#ffffff', { map: texture(1024, 512, strokes('#6d787d', ['#5b666c', '#7f898b', '#667277', '#8b9290', '#505b61'], 900, 190)) });
  const floor = mat('#ffffff', { map: texture(512, 1024, strokes('#474d4f', ['#3a4042', '#555b5b', '#424b4d'], 500, 160)) });

  plane(X * 2, Z * 2, floor, [0, 0, 0], -Math.PI / 2, 0); plane(X * 2, Z * 2, mat('#4a5357'), [0, H, 0], Math.PI / 2, 0);
  const end = plane(X * 2, H, wall, [0, H / 2, -Z], 0, 0); end.geometry.dispose(); end.geometry = grained(pierced(X * 2, H, [opening(-0.56, RISE * 2 - H / 2, 0.56, 2.32 - H / 2)])); plane(X * 2, H, wall, [0, H / 2, Z], 0, Math.PI);
  for (const s of [-1, 1]) {
    plane(Z * 2, H, wall, [s * X, H / 2, 0], 0, -s * Math.PI / 2);
    box(scene, 0.05, 0.2, Z * 2, deep, s * (X - 0.03), 0.1, 0);
    // A rail to hold on to wherever there is no door
    for (const [a, b] of [[-Z + 0.1, -DOOR - 0.72], [-DOOR + 0.72, DOOR - 0.72], [DOOR + 0.72, Z - 0.1]] as const) {
      rod(scene, [s * (X - 0.12), 0.98, a], [s * (X - 0.12), 0.98, b], 0.024, wood);
      for (const z of [a + 0.06, b - 0.06]) { box(scene, 0.12, 0.04, 0.04, brass, s * (X - 0.06), 0.98, z); ball(scene, 0.032, brass, s * (X - 0.12), 0.98, z); }
    }
  }
  for (const z of [-3.4, -2.05, 0, 2.05, 3.4]) { box(scene, X * 2, 0.14, 0.12, iron, 0, H - 0.07, z); if (z) for (const s of [-1, 1]) box(scene, 0.07, H, 0.12, iron, s * (X - 0.03), H / 2, z); }
  const runner = texture(256, 1024, (g, w, h) => {
    strokes('#37573f', ['#2c4a35', '#476a4c', '#33543d'], 260, 120)(g, w, h);
    g.globalAlpha = 0.5; g.fillStyle = '#7d8468'; for (let i = 0; i < 90; i++) { g.beginPath(); g.ellipse(w / 2 + (kit.rnd() - 0.5) * 80, kit.rnd() * h, 14 + kit.rnd() * 22, 40 + kit.rnd() * 60, 0, 0, 6.3); g.globalAlpha = 0.09; g.fill(); }
    g.globalAlpha = 1; g.fillStyle = '#b59a56'; for (const x of [12, w - 20]) g.fillRect(x, 0, 8, h);
  });
  plane(1.1, Z * 2 - 0.5, mat('#ffffff', { map: runner, roughness: 1 }), [0, 0.008, 0], -Math.PI / 2, 0);

  // Overhead: three pipes, stouter and wrapped towards the south
  for (const [x, r, m] of [[-0.8, 0.05, copper], [-0.62, 0.035, deep], [0.8, 0.06, iron]] as const) {
    rod(scene, [x, H - 0.15, -Z], [x, H - 0.15, 0.6], r, m);
    for (const z of [-3.2, -1.6, -0.2]) add(scene, new THREE.TorusGeometry(r + 0.014, 0.012, 6, 18), brass, x, H - 0.15, z);
  }

  // The four rooms, each with a painted plate and a small lamp of its own
  const lamps: { id: string; m: THREE.MeshStandardMaterial }[] = [];
  for (const { id, side, z, leaf, glow } of ROOMS) {
    const g = hotspot(`place:${id}`, side < 0 ? 3 : 1, [side * (X - 0.05), 0, z], -side * Math.PI / 2);
    buildDoor(kit, g, leaf, iron);
    const plate = add(g, new THREE.PlaneGeometry(0.26, 0.26), mat('#ffffff', { roughness: 0.5, transparent: true, opacity: 0.5, blending: THREE.NoBlending, map: texture(128, 128, (c, w, h) => {
      c.fillStyle = '#e4dcc4'; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = leaf; c.lineWidth = 11; c.lineCap = c.lineJoin = 'round'; signs[id]!(c, w, h);
    }) }), -0.19, 2.32, 0.035);
    plate.castShadow = false; box(g, 0.31, 0.31, 0.03, deep, -0.19, 2.32, 0.012);
    const m = kit.glow({ color: '#4d4a44', emissive: glow, emissiveIntensity: 0, roughness: 0.4 });
    const bulb = ball(g, 0.075, m, 0.2, 2.31, 0.09); bulb.userData.part = 'lamp'; bulb.castShadow = false;
    box(g, 0.2, 0.2, 0.05, dark, 0.2, 2.31, 0.02); for (const x of [-0.055, 0.055]) rod(g, [0.2 + x, 2.21, 0.13], [0.2 + x, 2.41, 0.13], 0.006, brass);
    lamps.push({ id, m });
  }

  // NORTH: two steps up to the door nobody is meant to open from here, and the rest of the stairs behind it. The bolts and the wheel move once there is a key for it
  const fore = hotspot('corridor:fore', 0, [0, 0, -Z + 0.06]), base = RISE * 2;
  for (let i = 0; i < 2; i++) { box(fore, 1.36, RISE * (i + 1), 0.3, iron, 0, RISE * (i + 1) / 2, 0.47 - i * 0.3); box(fore, 1.36, 0.02, 0.05, brass, 0, RISE * (i + 1) + 0.004, 0.6 - i * 0.3); }
  for (const s of [-1, 1]) { box(fore, 0.12, 2.0, 0.16, dark, s * 0.6, base + 1.0, 0.02); rod(fore, [s * 0.74, 0, 0.58], [s * 0.74, 0.92, 0.58], 0.02, brass); rod(fore, [s * 0.74, 0.92, 0.58], [s * 0.74, 1.26, 0.04], 0.02, brass); ball(fore, 0.032, brass, s * 0.74, 0.93, 0.58); }
  box(fore, 1.32, 0.12, 0.16, dark, 0, base + 2.0, 0.02);
  buildStairs(kit, [0, base, -Z], 0, 7, '#9fc0ea');
  const slab = new THREE.Group(); slab.position.set(-0.54, base, 0.05); fore.add(slab); const plate = mat('#4a5a63', { roughness: 0.5, metalness: 0.3 });
  box(slab, 1.08, 1.94, 0.09, plate, 0.54, 0.97, 0); box(slab, 0.86, 0.05, 0.03, deep, 0.54, 1.62, 0.055); box(slab, 0.86, 0.05, 0.03, deep, 0.54, 0.24, 0.055); for (const s of [-1, 1]) box(slab, 0.05, 1.38, 0.03, deep, 0.54 + s * 0.41, 0.93, 0.055);
  const bolts: { m: THREE.Mesh; s: number }[] = [], wheel = new THREE.Group(); wheel.position.set(0.54, 0.95, 0); slab.add(wheel);
  for (const y of [0.4, 0.95, 1.5]) for (const s of [-1, 1]) {
    bolts.push({ m: box(slab, 0.28, 0.07, 0.06, iron, 0.54 + s * 0.5, y, 0.1), s }); cyl(slab, 0.05, 0.05, 0.09, brass, 0.54 + s * 0.4, y, 0.1, 16).rotation.x = Math.PI / 2;
  }
  add(wheel, new THREE.TorusGeometry(0.27, 0.03, 12, 44), brass, 0, 0, 0.17); cyl(wheel, 0.065, 0.065, 0.18, brass, 0, 0, 0.1, 20).rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3; rod(wheel, [0, 0, 0.17], [Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.17], 0.017, brass); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) ball(slab, 0.018, iron, 0.54 + s * 0.5, 0.12 + i * 0.21, 0.048);
  let gone = 0; const swing = (k: number) => { slab.rotation.y = -1.8 * Math.max(gone, k); };
  fore.userData.way = { kind: 'stairs', rise: RISE * 9, open: swing };
  const clock = hotspot('corridor:clock', 0, [1.12, 1.78, -Z + 0.05]); clock.scale.setScalar(0.92); buildClock(kit, clock, 2.1);

  // SOUTH: the door with a hole for every key, and the pipes that go in beside it
  const aft = hotspot('corridor:aft', 2, [0, 0, Z - 0.06], Math.PI);
  box(aft, 1.5, 2.2, 0.1, dark, 0, 1.1, 0);
  const leaf = new THREE.Group(); leaf.position.x = -0.65; aft.add(leaf);                    // hinged on the left, and only ever ajar
  const gap = add(aft, new THREE.PlaneGeometry(0.3, 1.94), kit.glow({ color: '#2a0f05', emissive: '#ff8a3a', emissiveIntensity: 1.9 }), 0.5, 1.14, 0.055);
  box(leaf, 1.3, 1.96, 0.15, mat('#6a4a3c', { roughness: 0.55, metalness: 0.3 }), 0.65, 1.14, 0.03);
  const ember = kit.glow({ color: '#2a0f05', emissive: '#ff7a2c', emissiveIntensity: 2.2 });
  box(aft, 1.24, 0.05, 0.02, ember, 0, 0.13, 0.12).castShadow = false; box(aft, 1.5, 0.1, 0.18, iron, 0, 0.05, 0.05);
  aft.userData.way = { kind: 'door', open: (k: number) => { leaf.rotation.y = -0.6 - k; } };
  const panel = new THREE.Group(); panel.position.set(0.65, 1.32, 0.12); leaf.add(panel); box(panel, 1.04, 0.58, 0.03, deep, 0, 0, 0);
  for (const [x, y] of [[-0.48, 0.25], [0.48, 0.25], [-0.48, -0.25], [0.48, -0.25]] as const) ball(panel, 0.018, brass, x, y, 0.02);
  const plugged: THREE.Object3D[] = [];
  now.holes.forEach((_, i) => {
    const per = Math.max(1, Math.ceil(now.holes.length / 2)), x = (i % per - (per - 1) / 2) * 0.24, y = i < per ? 0.13 : -0.13;
    const hole = new THREE.Group(); hole.position.set(x, y, 0.016); hole.userData.part = 'keyhole'; panel.add(hole);
    cyl(hole, 0.06, 0.06, 0.012, brass, 0, 0, 0.004, 24).rotation.x = Math.PI / 2; cyl(hole, 0.02, 0.02, 0.016, dark, 0, 0.012, 0.006, 14).rotation.x = Math.PI / 2; box(hole, 0.018, 0.045, 0.016, dark, 0, -0.012, 0.006);
    const key = new THREE.Group(); key.userData.part = 'key'; hole.add(key); plugged.push(key);
    rod(key, [0, 0, 0], [0, 0, 0.07], 0.011, brass); add(key, new THREE.TorusGeometry(0.036, 0.011, 8, 24), brass, 0, 0.0, 0.105).rotation.y = Math.PI / 2;
  });
  const hot = hotspot('corridor:pipes', 2, [0, 0, 0]);
  for (const [x, r, wrap] of [[-1, 0.11, lagging], [1, 0.12, lagging], [0.72, 0.045, copper]] as const) {
    const y = H - 0.14, out = Math.sign(x) * (Math.abs(x) === 1 ? 1.14 : 0.93), over: P3 = [x * 0.8, y, Z - 0.3], down: P3 = [out, y, Z - 0.3];
    rod(hot, [x * 0.8, y, 0.6], over, r, wrap); rod(hot, over, down, r, wrap); rod(hot, down, [out, 0.02, Z - 0.3], r, wrap);
    for (const bend of [over, down]) ball(hot, r * 1.02, wrap, ...bend);
    for (const h of [0.5, 1.15, 1.8]) add(hot, new THREE.TorusGeometry(r + 0.006, 0.012, 6, 24), brass, out, h, Z - 0.3).rotation.x = Math.PI / 2;
  }
  add(hot, new THREE.TorusGeometry(0.1, 0.018, 8, 26), mat('#b33a26', { roughness: 0.5 }), 1.14, 1.45, Z - 0.5); rod(hot, [1.14, 1.45, Z - 0.42], [1.14, 1.45, Z - 0.5], 0.014, brass);

  // Light: two caged lamps overhead, the red and the green, and what comes from under the south door
  scene.add(new THREE.HemisphereLight('#a9bcc4', '#3a3230', 1.25));
  const cage = kit.glow({ color: '#ffe0a8', emissive: '#ffd08a', emissiveIntensity: 1.8 });
  for (const z of [-2.6, 2.6]) {
    const lamp = cyl(scene, 0.09, 0.09, 0.2, cage, 0, H - 0.2, z, 18); lamp.castShadow = false; cyl(scene, 0.13, 0.13, 0.05, dark, 0, H - 0.07, z);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; rod(scene, [Math.cos(a) * 0.115, H - 0.08, z + Math.sin(a) * 0.115], [Math.cos(a) * 0.08, H - 0.33, z + Math.sin(a) * 0.08], 0.007, dark); }
    if (z > 0) { const light = new THREE.PointLight('#ffc987', 7, 7, 1.5); light.position.set(0, H - 0.4, z); scene.add(light); continue; }
    const light = new THREE.SpotLight('#ffc987', 21, 9, 1.45, 0.8, 1.3); light.position.set(0, H - 0.34, z); light.target.position.set(0, 0, z); scene.add(light, light.target); kit.still(light);
  }
  const under = new THREE.PointLight('#ff7a30', 2.2, 3.5, 1.5); under.position.set(0, 0.2, Z - 0.6); scene.add(under);
  sideLamp('west', hotspot('corridor:redlamp', 3, [-X + 0.05, 1.95, 0], Math.PI / 2), 1.8);
  sideLamp('east', hotspot('corridor:greenlamp', 1, [X - 0.05, 1.95, 0], -Math.PI / 2), 1.8);
  kit.dropSmallShadows();

  let heat = 2.2;
  const sync = (o: Outside) => {
    for (const { id, m } of lamps) m.emissiveIntensity = o.lit.includes(id) ? 1.7 : 0;
    plugged.forEach((key, i) => { key.visible = o.holes[i] ?? false; });
    const ajar = o.ready.includes('aft'), drawn = o.ready.includes('fore');
    gone = o.been?.includes('fore') ? 1 : 0; swing(0);                                      // left open, once somebody has been up there
    leaf.rotation.y = ajar ? -0.6 : 0; gap.visible = ajar; heat = ajar ? 5 : 2.2;
    wheel.rotation.z = drawn ? Math.PI / 4 : 0; for (const { m, s } of bolts) m.position.x = 0.54 + s * (drawn ? 0.38 : 0.5);
  };
  sync(now);
  kit.fill('indoors');
  return {
    scene, views, hotspots: kit.hotspots, sync,
    update(t, { calm }) { const k = calm ? 0 : 1; ember.emissiveIntensity = 2.2 + Math.sin(t * 5.3) * 0.25 * k + Math.sin(t * 1.7) * 0.4 * k; under.intensity = heat + Math.sin(t * 1.7) * 0.5 * k; },
    where: 'indoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
