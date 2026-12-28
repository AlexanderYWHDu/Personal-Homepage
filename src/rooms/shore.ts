// Where you wake: the island's south edge, facing open water. The island itself is behind you.
import * as THREE from 'three';
import { makeKit, SUN } from './kit.ts';
import type { Room } from './types.ts';

/** Whose lamp is whose, in the order of places.yaml. */
export const LAMPS = ['record-shop', 'bookshop', 'screening-room', 'workshop'];

const SEA = 0, ISLAND = 1;
/** Laid out as on the map: north is +z here, and west is on your left as you face it. `post`: which side the lamp stands, 1 = west. */
const HOMES = [
  { id: 'record-shop', x: 3.1, z: 18.5, w: 2.7, h: 1.9, post: -1 },
  { id: 'bookshop', x: -3.2, z: 17.2, w: 2.3, h: 2.5, post: -1 },
  { id: 'screening-room', x: 4.7, z: 11.6, w: 3.2, h: 2, post: 1 },
  { id: 'workshop', x: -4.6, z: 10.6, w: 2.7, h: 1.8, post: -1 },
] as const;
const FOOT = 4.3;                                                 // where the shelf ends and the ground begins

/** Height of the ground: a gentle rise to the north, falling into the water on both sides. */
function ground(x: number, z: number): number {
  const s = Math.min(1, Math.max(0, (z - FOOT) / 17)), side = Math.max(0, Math.abs(x) - 8.6 + s * 1.6);
  return s * s * (3 - 2 * s) * 1.9 + Math.min(1, s * 6) * (Math.sin(x * 0.9 + z * 0.4) * 0.09 + Math.sin(z * 0.8 - x * 0.3) * 0.07)
    - Math.min(4, side * side * 0.5) - Math.max(0, z - 23) ** 2 * 0.25;
}

export function buildShore(lit: string[]): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c1a20');
  const kit = makeKit(scene, 23);
  const { mat, add, box, cyl, ball, hotspot, texture, strokes, rnd, pick } = kit;

  const sea = kit.openSea();
  const water = hotspot('shore:sea', SEA, [0, -7.4, -15.9]);
  water.add(new THREE.Mesh(new THREE.PlaneGeometry(72, 18), new THREE.MeshBasicMaterial({ visible: false })));

  // The shelf: big slabs with a dead straight edge towards the water
  const rocks = hotspot('shore:rocks', SEA, [0, 0, 0]);
  const stone = ['#5d6a68', '#4d5b5c', '#6d7369', '#465457'].map((c, i) =>
    mat('#ffffff', { map: texture(512, 512, strokes(c, ['#7d8478', '#39484b', '#8c8a76', '#2f3e43'], 260, 170), [1 + i * 0.2, 1]) }));
  const EDGE = -2.6;
  for (let row = 0; row < 4; row++) {
    for (let x = -9 - row * 0.7; x < 9;) {
      const w = 1.6 + rnd() * 1.9, d = 1.75;
      box(rocks, w - 0.035, 0.5, d - 0.035, pick(stone), x + w / 2, -0.26 + rnd() * 0.05, EDGE + d * (row + 0.5));
      x += w;
    }
  }
  box(rocks, 20, 3, 0.4, stone[3]!, 0, -1.72, EDGE + 0.25);
  for (let i = 0; i < 16; i++) {                                 // loose stones the water left behind
    const s = ball(rocks, 0.05 + rnd() * 0.1, pick(stone), (rnd() - 0.5) * 7, 0.03, EDGE + 0.3 + rnd() * 2.4);
    s.scale.set(1.3, 0.6, 1); s.rotation.y = rnd() * 3;
  }

  // The island: a grassy rise with four houses on it
  const grass = mat('#ffffff', { map: texture(1024, 1024, strokes('#4c6450', ['#5f7a58', '#3a5148', '#7b8258', '#33483f', '#8a8a5c'], 900, 120), [2, 2]) });
  const hill = add(scene, new THREE.PlaneGeometry(36, 26, 90, 65), grass, 0, 0, FOOT + 12.9);
  const p = hill.geometry.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getY(i);
    p.setXYZ(i, x, ground(-x, z + FOOT + 12.9), z);               // turned over below, so the upper side faces up
  }
  hill.geometry.scale(-1, 1, 1); hill.geometry.computeVertexNormals();
  (grass as THREE.MeshStandardMaterial).side = THREE.DoubleSide;

  const homes = hotspot('shore:lamps', ISLAND, [0, 0, 0]);
  const roof = mat('#5b3b35'), slate = mat('#3b4a50'), door = mat('#3a2a26'), post = mat('#1a2529'), dim = mat('#8fa39c', { roughness: 0.4 });
  const pane = mat('#22343a', { roughness: 0.35 });
  const flame = (k: number) => new THREE.MeshStandardMaterial({ color: '#ffbf6b', emissive: '#ffa034', emissiveIntensity: k });
  const walls: Record<string, string> = { 'record-shop': '#5f7f78', bookshop: '#a08d6c', 'screening-room': '#7a5450', workshop: '#8c9088' };
  for (const { id, x, z, w, h, post: hand } of HOMES) {
    const g = new THREE.Group(), on = lit.includes(id), glass = on ? flame(1.5) : pane, d = 2.2, front = -d / 2;
    g.position.set(x, ground(x, z) - 0.12, z); g.rotation.y = Math.atan2(x, z) * 0.7; g.userData.home = id; homes.add(g);
    const wall = mat('#ffffff', { map: texture(256, 256, strokes(walls[id]!, ['#c2b79a', '#3f5254', walls[id]!], 60, 90)) });
    box(g, w, h, d, wall, 0, h / 2, 0);
    const gable = (rise: number, m: THREE.Material) => {
      const half = w / 2 + 0.2, shape = new THREE.Shape([[-half, 0], [half, 0], [0, rise]].map(([a, b]) => new THREE.Vector2(a, b)));
      add(g, new THREE.ExtrudeGeometry(shape, { depth: d + 0.4, bevelEnabled: false }), m, 0, h, front - 0.2);
    };
    const opening = (ox: number, oy: number, ow: number, oh: number) => { box(g, ow + 0.14, oh + 0.14, 0.05, door, ox, oy, front - 0.02); box(g, ow, oh, 0.06, glass, ox, oy, front - 0.03); };
    let doorX = 0;
    if (id === 'record-shop') {                                    // a round window, like the one inside
      gable(1, roof); doorX = -0.65;
      const ring = add(g, new THREE.TorusGeometry(0.42, 0.07, 10, 32), post, 0.6, 1.1, front - 0.03); ring.castShadow = false;
      add(g, new THREE.CircleGeometry(0.4, 28), glass, 0.6, 1.1, front - 0.02, Math.PI);
    } else if (id === 'bookshop') {                                // tall and narrow, windows like spines
      gable(1.35, slate); doorX = 0.55;
      for (const ox of [-0.75, -0.4, -0.05]) opening(ox, 1.25, 0.17, 1.1);
    } else if (id === 'screening-room') {                          // no windows, a board above the door
      box(g, w + 0.24, 0.2, d + 0.24, slate, 0, h + 0.08, 0);
      box(g, 1.9, 0.42, 0.28, on ? flame(1.1) : mat('#c9bfa0'), 0, h - 0.1, front - 0.14);
    } else {                                                       // one big window and a chimney
      gable(0.7, roof); doorX = 0.75;
      for (const ox of [-0.95, -0.5, -0.05]) opening(ox, 1.05, 0.32, 0.8);
      cyl(g, 0.12, 0.15, 1.1, post, 0.8, h + 0.75, 0.3, 12);
    }
    box(g, 0.72, 1.4, 0.08, door, doorX, 0.72, front - 0.03);
    ball(g, 0.045, dim, doorX + 0.24, 0.72, front - 0.09);
    const lampX = hand * (w / 2 + 0.45), lampZ = front - 0.35;
    cyl(g, 0.035, 0.05, 2, post, lampX, 1, lampZ, 8);
    const lamp = ball(g, 0.19, on ? flame(3) : dim, lampX, 2.12, lampZ);
    lamp.castShadow = false;
    if (!on) continue;
    lamp.userData.glow = id;
    const light = new THREE.PointLight('#ffb25e', 16, 7, 1.5); light.position.set(lampX, 2, lampZ - 0.5); g.add(light);
  }

  // One path from the shelf, soon four
  const paths = hotspot('shore:path', ISLAND, [0, 0, 0]), dirt = mat('#a48e6a', { side: THREE.DoubleSide });
  for (const { x, z } of HOMES) {
    const end = z - 1.3, at = (k: number) => new THREE.QuadraticBezierCurve(new THREE.Vector2(0, FOOT - 0.1), new THREE.Vector2(x * 0.12, FOOT + (end - FOOT) * 0.6), new THREE.Vector2(x, end)).getPoint(k);
    const corners: number[] = [], faces: number[] = [], N = 60;
    for (let i = 0; i <= N; i++) {
      const c = at(i / N), a = at(Math.max(0, i / N - 0.01)), b = at(Math.min(1, i / N + 0.01)), len = a.distanceTo(b), half = 0.42 - 0.1 * i / N;
      for (const side of [-1, 1]) {
        const px = c.x + side * half * (b.y - a.y) / len, pz = c.y - side * half * (b.x - a.x) / len;
        corners.push(px, Math.max(0.03, ground(px, pz) + 0.05), pz);
      }
      if (i < N) faces.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const strip = new THREE.BufferGeometry();
    strip.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3)); strip.setIndex(faces); strip.computeVertexNormals();
    add(paths, strip, dirt, 0, 0, 0).castShadow = false;
  }
  const bush = mat('#35503f');
  for (const [x, z, r] of [[7, 7.6, 0.5], [-7, 7.2, 0.42], [6.4, 15, 0.6], [-6.8, 14, 0.55], [0.4, 14.8, 0.34], [-7.4, 9.4, 0.34], [7.6, 9.6, 0.36], [0.2, 20.6, 0.6]] as const)
    for (let i = 0; i < 4; i++) ball(scene, r * (0.6 + rnd() * 0.5), bush, x + (rnd() - 0.5) * r * 2, ground(x, z) + r * 0.3, z + (rnd() - 0.5) * r).scale.y = 0.75;

  scene.add(new THREE.HemisphereLight('#8fb0bd', '#2c2a2c', 1.6));
  const sun = new THREE.DirectionalLight('#ff9f63', 3.2);
  sun.position.copy(SUN).add(new THREE.Vector3(0, 0, 6)); sun.target.position.set(0, 0, 6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 40 });
  scene.add(sun, sun.target);

  return {
    scene, hotspots: kit.hotspots,
    views: [{ name: 'sea', yaw: 0, eye: [0, 1.6, 2.6] }, { name: 'island', yaw: Math.PI, eye: [0, 1.6, -0.6] }],
    update(t, { calm }) { sea(calm ? 0 : t); },
    dispose: kit.dispose,
  };
}
