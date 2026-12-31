// The captain's room, half under the front of the island: dusk blue, windows on three sides, and the sea coming to meet you.
import * as THREE from 'three';
import { bent, cushion, cut, draped, own } from './shapes.ts';
import { grained } from './surface.ts';
import { makeKit, type P3 } from './kit.ts';
import { dressing, mergeInto, seascape } from './dressing.ts';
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

/** A sheet with the way to the stairs taken out of its lower edge, up to `y`. */
const bitten = (w: number, h: number, x: number, y: number) => new THREE.ShapeGeometry(new THREE.Shape([[-w / 2, -h / 2], [x - HALF, -h / 2], [x - HALF, y], [x + HALF, y], [x + HALF, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([a, b]) => new THREE.Vector2(a, b))));
/** Cut out of a board `deep` thick, seen from the front. */
const plate = (points: readonly (readonly [number, number])[], deep: number): THREE.BufferGeometry => {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: deep - 0.01, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 1 }); g.translate(0, 0, -deep / 2 + 0.005); return grained(g);
};
/** What holds up a corner: straight along the top and down the left side, hollow between. */
const knee = (w: number, h: number, deep: number) => plate([[0, 0], [w, 0], ...Array.from({ length: 7 }, (_, i): [number, number] => { const a = i / 6 * Math.PI / 2; return [w - (w - 0.03) * Math.sin(a), -h + (h - 0.03) * Math.cos(a)]; }), [0, -h]], deep);
/** Boards that stand up, most of them in one length: the pattern has a joint in every metre or so, and here a metre is six. */
const upright = <G extends THREE.BufferGeometry>(g: G): G => { const k = grained(g, 'y').attributes.grain!; for (let i = 0; i < k.count; i++) k.setXYZW(i, k.getX(i), k.getY(i) * 0.17, 0, 0); return g; };

export function buildCaptainsRoom(_: Outside): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c1a20');
  const kit = makeKit(scene, 579682950), d = dressing(kit), { paint, lathe } = d;
  const { rnd, mat, stuff, add, box, cyl, ball, rod, plane, hotspot, texture, strokes, sideLamp, pendant, under, inside } = kit, dice = own(29);
  const sea = kit.openSea({ astern: 1, level: -1.2, coast: false });
  {   // the stairs go down further than the water stands outside, so there is none of it where they are
    const { geometry } = scene.children.find((o) => o.userData.part === 'water') as THREE.Mesh, p = geometry.attributes.position!, all = geometry.index!, dry = (i: number) => Math.abs(p.getX(i) - WELL) < HALF + 0.2 && p.getZ(i) > 0 && p.getZ(i) < Z + 3, kept: number[] = [];
    for (let i = 0; i < all.count; i += 3) { const three = [0, 1, 2].map((k) => all.getX(i + k)); if (!three.some(dry)) kept.push(...three); } geometry.setIndex(kept);
  }
  /** Parts of one thing that is clicked as a whole: built apart, then put in as a handful of pieces. */
  const put = (into: THREE.Object3D, build: (g: THREE.Group) => void) => { const g = new THREE.Group(); build(g); mergeInto(into, g); };

  // Red-brown wood, oxblood hide, brass, and boards painted the blue of the hour: four things that used to be one
  const wood = paint('wood', '#693a2b', { worn: 0.5, foot: 0.2, under: '#a86e49', roughness: 0.68 }), deep = paint('wood', '#40221b', { worn: 0.4, foot: 0.2 }), pale = paint('wood', '#965537', { worn: 0.85, under: '#c98d5c', roughness: 0.6 }), handled = paint('wood', '#a5683f', { worn: 0.95, under: '#d29f6b', roughness: 0.5 }), rubbed = paint('wood', '#e6bd84', { worn: 0.9, under: '#ffe2ae', roughness: 0.36 });
  const brass = paint('brass', '#b58a45'), dull = paint('brass', '#7f6a3f', { worn: 0.15 }), bright = paint('brass', '#d9ae5c', { worn: 0.95, roughness: 0.26 }), dark = paint('plain', '#241f20'), leaf = paint('plain', '#cfc3a0'), room = [X, Z, H] as const;
  const wall = stuff('boards', '#44658f', { under: '#8d9da6', stain: '#1d2836', worn: 0.36, relief: 0.75, foot: 0.3, room }), deck = { under: '#a58d6c', stain: '#120d0b', worn: 0.4, relief: 0.8, scale: 1.12, room }, floor = stuff('boards', '#7b6654', deck), overhead = stuff('boards', '#33475f', { under: '#5e6f7c', stain: '#141b25', worn: 0.2, relief: 0.6, room });

  const ground = plane(X * 2, Z * 2, floor, [0, 0, 0], -Math.PI / 2, 0), roof = plane(X * 2, Z * 2, overhead, [0, H, 0], Math.PI / 2, 0), back = plane(X * 2, H, wall, [0, H / 2, Z], 0, Math.PI);
  ground.geometry.dispose(); ground.geometry = grained(bitten(X * 2, Z * 2, WELL, -EDGE), 'y'); back.geometry.dispose(); back.geometry = upright(bitten(X * 2, H, -WELL, 2.0 - H / 2)); grained(roof.geometry, 'y');
  back.castShadow = true; box(scene, X * 2 + 0.6, 0.1, Z * 2 + 0.5, wall, 0, H + 0.13, 0); box(scene, 0.06, 4.4, 3.2, wall, WELL - HALF - 0.07, 0.24, Z + 1.7);      // a lid, and a side to the stairwell: the sun comes in by the windows and nowhere else
  {   // where somebody has stood at the wheel: the same boards, each worn through in its own way
    const w = 0.135 / deck.scale; for (const [m, wide, long, y] of [[stuff('boards', '#a28a6c', { ...deck, worn: 0.8 }), 0.4, 0.36, 0.002], [stuff('boards', '#c0a47c', { ...deck, worn: 0.9 }), 0.27, 0.24, 0.004]] as const) {
      const at: number[] = [], grain: number[] = [], faces: number[] = [];
      for (let n = Math.floor(-wide / w); n * w < wide; n++) { const x = (n + 0.5) * w, k = 1 - (x / wide) ** 2; if (k < 0.12) continue; const half = long * Math.sqrt(k) * (0.8 + dice() * 0.35), mid = -0.98 + (dice() - 0.5) * 0.1, i = at.length / 3; for (const [a, b] of [[0.1, 1], [1, 1], [1, -1], [0.1, -1]] as const) { const px = (n + a) * w, pz = mid + b * half + (dice() - 0.5) * 0.07; at.push(px, y, pz); grain.push(px, -pz, 0, 0); } faces.push(i, i + 1, i + 2, i, i + 2, i + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('grain', new THREE.Float32BufferAttribute(grain, 4)); g.setIndex(faces); add(scene, g, m, 0, 0, 0).castShadow = false;
    }
  }

  // Three walls that are mostly window. `side` turns each one's own frame, whose inside faces +z, into the room's
  const turf = paint('cloth', '#5f7044', { under: '#a39a5c', worn: 0.75, relief: 1.6 }), blades: [P3, number, number, number][] = [];
  for (const [yaw, half, off] of [[0, X, Z], [-Math.PI / 2, Z, X], [Math.PI / 2, Z, X]] as const) {
    const g = d.spot(0, 0, 0, yaw), tall = HEAD - SILL, mid = (HEAD + SILL) / 2, posts = [-half + 0.03, -half * 0.435, half * 0.435, half - 0.03], in_ = -off;
    add(g, upright(new THREE.BoxGeometry(half * 2 + 0.2, SILL, 0.12)), wall, 0, SILL / 2, in_ - 0.06); add(g, upright(new THREE.BoxGeometry(half * 2 + 0.2, H - HEAD, 0.12)), wall, 0, (H + HEAD) / 2, in_ - 0.06);
    box(g, half * 2 + 0.5, H - HEAD + 0.1, 0.04, wall, 0, (H + HEAD) / 2 + 0.05, in_ - 0.19); box(g, half * 2 + 0.5, SILL - 0.05, 0.04, wall, 0, SILL / 2 - 0.025, in_ - 0.19);                                // weatherboards: with no thickness the sun would find the joints
    // The sill: a thick board with a round nose, a moulding under it, and outside it slopes away for the rain
    box(g, half * 2, 0.05, 0.28, pale, 0, SILL, in_ - 0.01); const nose = cyl(g, 0.025, 0.025, half * 2 - 0.1, pale, 0, SILL, in_ + 0.13, 12); nose.rotation.z = Math.PI / 2; box(g, half * 2, 0.035, 0.09, wood, 0, SILL - 0.042, in_ + 0.045); box(g, half * 2, 0.045, 0.05, wood, 0, SILL - 0.08, in_ + 0.025);
    box(g, half * 2 + 0.2, 0.03, 0.14, deep, 0, SILL - 0.012, in_ - 0.19).rotation.x = -0.22;
    box(g, half * 2, 0.055, 0.24, wood, 0, HEAD + 0.02, in_ - 0.03); box(g, half * 2, 0.03, 0.05, wood, 0, HEAD + 0.065, in_ + 0.025); box(g, half * 2, 0.022, 0.09, wood, 0, HEAD + 0.09, in_ + 0.045);
    box(g, half * 2, 0.13, 0.03, wood, 0, 0.065, in_ + 0.015); box(g, half * 2, 0.03, 0.045, wood, 0, 0.14, in_ + 0.022);
    for (const [i, x] of posts.entries()) {
      const end = i % 3 === 0; box(g, end ? 0.12 : 0.05, tall, 0.2, wood, x, mid, in_ - 0.05); if (end) { box(g, 0.12, SILL, 0.1, wood, x, SILL / 2, in_ + 0.03); box(g, 0.12, H - HEAD, 0.1, wood, x, (H + HEAD) / 2, in_ + 0.03); }
      else { box(g, 0.026, tall, 0.03, wood, x, mid, in_ + 0.062); box(g, 0.075, 0.06, 0.16, wood, x, SILL + 0.05, in_ - 0.02); }
      for (const s of [-1, 1]) if (i + s >= 0 && i + s < 4) { const k = add(g, knee(0.12, 0.13, 0.05), wood, x + s * (end ? 0.06 : 0.025), HEAD - 0.006, in_ - 0.03); if (s < 0) k.rotation.y = Math.PI; }
    }
    for (let i = 0; i < 3; i++) {   // each pane in a sash of its own, set well back
      const a = posts[i]! + (i ? 0.025 : 0.06), b = posts[i + 1]! - (i < 2 ? 0.025 : 0.06), w = b - a, x = (a + b) / 2; box(g, w, 0.055, 0.04, deep, x, SILL + 0.05, in_ - 0.09); box(g, w, 0.03, 0.04, deep, x, HEAD - 0.022, in_ - 0.09); for (const s of [-1, 1]) box(g, 0.024, tall, 0.04, deep, x + s * (w / 2 - 0.012), mid, in_ - 0.09);
      for (const s of [-1, 1]) { box(g, 0.05, 0.022, 0.012, brass, x + s * (w / 2 - 0.09), SILL + 0.052, in_ - 0.066); ball(g, 0.011, bright, x + s * (w / 2 - 0.09), SILL + 0.066, in_ - 0.058); }
    }
    rod(g, [-half + 0.1, SILL + 0.09, in_ + 0.095], [half - 0.1, SILL + 0.09, in_ + 0.095], 0.011, bright); for (let i = 0; i < 7; i++) { const x = (i / 6 - 0.5) * (half * 2 - 0.22); rod(g, [x, SILL + 0.02, in_ + 0.095], [x, SILL + 0.09, in_ + 0.095], 0.008, brass); cyl(g, 0.02, 0.022, 0.012, dull, x, SILL + 0.03, in_ + 0.095, 10); ball(g, 0.0155, brass, x, SILL + 0.09, in_ + 0.095); }     // so that nothing slides off the sill
    // The island goes on just outside, at the height of the sill: rough turf, and then the edge
    const long = half * 2 + 2.9, lip = new THREE.PlaneGeometry(long, 1.4, 30, 7), p = lip.attributes.position!, high = (x: number, out: number) => SILL - 0.022 + 0.03 * Math.sin(x * 3.1 + off + yaw) + 0.02 * Math.sin(x * 7.7 + out * 5) + 0.018 * Math.sin(out * 9 + x * 1.7) - 0.7 * Math.max(0, out - 0.75 - 0.12 * Math.sin(x * 2.3 + yaw)) ** 2;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), out = 0.8 + p.getY(i); p.setXYZ(i, x, high(x, out), in_ - out); } lip.computeVertexNormals(); add(g, lip, turf, 0, 0, 0).castShadow = false;
    for (let i = 0; i < 104; i++) {   // in tufts, thickest along the edge
      const cx = (dice() - 0.5) * (long - 0.3), far = i % 3 ? 0.6 + dice() * 0.55 : 0.2 + dice() * 0.5, big = 0.07 + dice() ** 2 * 0.13;
      for (let k = 0; k < 6; k++) { const x = cx + (dice() - 0.5) * 0.13, out = far + (dice() - 0.5) * 0.12, v = new THREE.Vector3(x, high(x, out) - 0.012, in_ - out).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw); blades.push([[v.x, v.y, v.z], yaw + (dice() - 0.5) * 1.5, 0.016 + dice() * 0.014, big * (0.6 + dice() * 0.6)]); }
    }
  }
  {   // every blade is bent, and in this wind they are bent the same way
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.36, 0.55, 0.12, 0.36, 0.55, 0.12, 0.1, 1, 0.5], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 5 }, () => [0, 0.7, 0.71]).flat(), 3)); g.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 4]);
    const grass = new THREE.InstancedMesh(grained(g), mat('#ffffff', { roughness: 0.9 }), blades.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), greens = ['#7f9150', '#627a44', '#9a985a', '#b0a266', '#4d6638'];
    blades.forEach(([at, yaw, w, h], i) => { grass.setMatrixAt(i, m.compose(new THREE.Vector3(...at), q.setFromEuler(new THREE.Euler(0.15, yaw, 0.18)), new THREE.Vector3(w, h, h))); grass.setColorAt(i, c.set(greens[i % 5]!).multiplyScalar(0.7 + dice() * 0.5)); });
    grass.raycast = () => {}; grass.receiveShadow = true; scene.add(grass);
  }
  for (const z of [-1.1, 1.1]) { const g = d.spot(0, H, z); box(g, X * 2, 0.12, 0.13, wood, 0, -0.06, 0); box(g, X * 2, 0.024, 0.07, deep, 0, -0.128, 0); for (const s of [-1, 1]) { const k = add(g, knee(0.34, 0.2, 0.08), wood, s * (X - 0.005), -0.118, 0); if (s > 0) k.rotation.y = Math.PI; } }

  // NORTH: the wheel, and what is in front of it
  const ahead = hotspot('fore:ahead', 0, [0, 1.62, -Z - 3]); ahead.add(new THREE.Mesh(new THREE.PlaneGeometry(9, 1.9), new THREE.MeshBasicMaterial({ visible: false })));
  const helm = hotspot('fore:helm', 0, [0, 0, -Z + 0.62]), hub = 0.98, R = 0.36;
  put(helm, (g) => {
    box(g, 0.56, 0.06, 0.46, deep, 0, 0.03, -0.12); box(g, 0.48, 0.045, 0.38, wood, 0, 0.08, -0.12); for (const s of [-1, 1]) for (const t of [-1, 1]) cyl(g, 0.014, 0.014, 0.01, brass, s * 0.245, 0.064, -0.12 + t * 0.195, 8);
    lathe(g, [[0, 0.1], [0.17, 0.1], [0.178, 0.125], [0.165, 0.15], [0.125, 0.165], [0.108, 0.2], [0.112, 0.27], [0.13, 0.36], [0.128, 0.44], [0.104, 0.56], [0.086, 0.68], [0.082, 0.74], [0.104, 0.755], [0.108, 0.775], [0.09, 0.795], [0, 0.795]], wood, 0, 0, -0.12, 32); for (const [y, r] of [[0.182, 0.122], [0.735, 0.089]] as const) add(g, new THREE.TorusGeometry(r, 0.009, 7, 30), dull, 0, y, -0.12).rotation.x = Math.PI / 2;
    cyl(g, 0.075, 0.088, 0.09, brass, 0, 0.835, -0.12, 26); lathe(g, [[0, -0.1], [0.08, -0.1], [0.118, -0.082], [0.134, -0.045], [0.138, 0], [0.134, 0.035], [0.112, 0.062], [0.066, 0.078], [0.05, 0.09], [0.046, 0.17], [0, 0.17]], brass, 0, hub, -0.12, 32).rotation.x = Math.PI / 2; add(g, new THREE.TorusGeometry(0.137, 0.008, 6, 34), dull, 0, hub, -0.12);
  });
  const wheel = new THREE.Group(); wheel.position.set(0, hub, 0.06); helm.add(wheel); const ring = new THREE.Group();
  const rim = lathe(ring, [[R - 0.035, -0.014], [R - 0.026, -0.024], [R - 0.012, -0.026], [R + 0.022, -0.026], [R + 0.034, -0.014], [R + 0.034, 0.014], [R + 0.022, 0.026], [R - 0.012, 0.026], [R - 0.026, 0.024], [R - 0.035, 0.014], [R - 0.035, -0.014]], wood, 0, 0, 0, 56); rim.rotation.x = Math.PI / 2; mergeInto(wheel, ring);
  put(wheel, (g) => {      // it turns and the shadows on the floor do not, so only the ring throws one: that looks the same whichever way it is
    for (const s of [-1, 1]) { add(g, new THREE.TorusGeometry(R + 0.004, 0.008, 6, 56), brass, 0, 0, s * 0.026); }
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, spoke = lathe(g, [[0.013, 0.05], [0.022, 0.09], [0.024, 0.105], [0.014, 0.118], [0.014, 0.13], [0.021, 0.165], [0.0255, 0.2], [0.02, 0.24], [0.013, 0.262], [0.023, 0.274], [0.023, 0.286], [0.013, 0.298], [0.015, 0.33]], wood, 0, 0, 0, 12); spoke.rotation.z = a - Math.PI / 2;
      const grip = lathe(g, [[0, 0.385], [0.02, 0.39], [0.021, 0.402], [0.012, 0.412], [0.017, 0.432], [0.0245, 0.465], [0.026, 0.49], [0.021, 0.512], [0.01, 0.525], [0, 0.527]], i === 1 ? rubbed : wood, 0, 0, 0, 14); grip.rotation.z = a - Math.PI / 2;
      const b = a + Math.PI / 8, seam = box(g, 0.069, 0.0045, 0.054, deep, Math.cos(b) * R, Math.sin(b) * R, 0); seam.rotation.z = b; for (const e of [-0.09, 0.09]) cyl(g, 0.0085, 0.0085, 0.056, dull, Math.cos(b + e) * (R - 0.017), Math.sin(b + e) * (R - 0.017), 0, 8).rotation.x = Math.PI / 2;
    }
    lathe(g, [[0, -0.05], [0.084, -0.05], [0.092, -0.036], [0.092, 0.018], [0.08, 0.03], [0.07, 0.036], [0, 0.036]], wood, 0, 0, 0, 28).rotation.x = Math.PI / 2; lathe(g, [[0, 0.03], [0.06, 0.03], [0.062, 0.042], [0.046, 0.05], [0.03, 0.054], [0.03, 0.062], [0, 0.064]], brass, 0, 0, 0, 24).rotation.x = Math.PI / 2; cyl(g, 0.017, 0.019, 0.022, bright, 0, 0, 0.07, 6).rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; ball(g, 0.0065, bright, Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0.036); }
    g.traverse((o) => { o.castShadow = false; });
  });
  {   // a compass on the sill, in a box of its own
    const g = d.spot(0.78, SILL + 0.025, -Z + 0.01), bowl = new THREE.Group(); box(g, 0.25, 0.06, 0.22, wood, 0, 0.03, 0); box(g, 0.27, 0.014, 0.24, pale, 0, 0.007, 0); bowl.position.set(0, 0.085, 0); bowl.rotation.x = 0.22; g.add(bowl);
    lathe(bowl, [[0, -0.03], [0.07, -0.03], [0.095, 0], [0.104, 0.012], [0.1, 0.022], [0.088, 0.024]], brass, 0, 0, 0, 30); add(bowl, new THREE.TorusGeometry(0.096, 0.007, 6, 30), bright, 0, 0.022, 0).rotation.x = Math.PI / 2; const card = add(bowl, new THREE.CircleGeometry(0.088, 30), kit.print({ map: texture(128, 128, (g, w) => { g.fillStyle = '#efe6cd'; g.fillRect(0, 0, w, w); g.translate(64, 64); g.fillStyle = '#a5321f'; g.beginPath(); g.moveTo(0, -46); g.lineTo(9, 0); g.lineTo(-9, 0); g.fill(); g.fillStyle = '#22303c'; g.beginPath(); g.moveTo(0, 46); g.lineTo(9, 0); g.lineTo(-9, 0); g.fill(); }) }), 0, 0.02, 0); card.rotation.x = -Math.PI / 2; card.castShadow = false;
  }

  // EAST: the chart table under the window, with the chart and the log on it, and its lamp
  const top = 0.92;
  {
    const g = d.spot(X - 0.52, 0, 0), leg: [number, number][] = [[0, 0], [0.026, 0], [0.034, 0.014], [0.036, 0.04], [0.024, 0.062], [0.02, 0.09], [0.032, 0.2], [0.041, 0.32], [0.036, 0.42], [0.024, 0.49], [0.036, 0.51], [0.036, 0.53], [0.024, 0.545], [0.03, 0.575], [0, 0.575]];
    box(g, 0.87, 0.036, 2.54, pale, 0, top - 0.018, 0); box(g, 0.84, 0.022, 2.5, wood, 0, top - 0.045, 0); box(g, 0.76, 0.17, 2.38, wood, 0.01, top - 0.14, 0); box(g, 0.79, 0.016, 2.42, wood, 0.005, top - 0.228, 0);
    for (const z of [-1.13, 1.13]) for (const x of [-0.32, 0.32]) { box(g, 0.085, 0.115, 0.085, wood, x, 0.632, z); lathe(g, leg, wood, x, 0, z, 16); } for (const z of [-1.13, 1.13]) box(g, 0.6, 0.035, 0.05, wood, 0, 0.13, z); box(g, 0.05, 0.035, 2.24, wood, 0.0, 0.13, 0);
    for (let i = 0; i < 3; i++) {   // three drawers, and where the hand goes
      const z = (i - 1) * 0.76; box(g, 0.02, 0.152, 0.71, deep, -0.366, top - 0.14, z); box(g, 0.022, 0.13, 0.68, pale, -0.377, top - 0.14, z); box(g, 0.012, 0.09, 0.62, wood, -0.386, top - 0.14, z); const cup = add(g, new THREE.SphereGeometry(0.046, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), bright, -0.392, top - 0.155, z); cup.scale.set(0.62, 0.72, 1.2); box(g, 0.006, 0.012, 0.13, brass, -0.393, top - 0.122, z);
    }
    for (const [z, w] of [[-0.86, 0.74], [0, 0.82], [0.86, 0.74]] as const) { box(g, 0.026, 0.026, w, wood, -0.42, top + 0.008, z); rod(g, [-0.42, top + 0.022, z - w / 2 + 0.02], [-0.42, top + 0.022, z + w / 2 - 0.02], 0.006, bright); } for (const s of [-1, 1]) box(g, 0.8, 0.03, 0.024, wood, 0.02, top + 0.01, s * 1.255);      // so that a pencil stays where it is
    under(X - 0.52, 0, 0.8, 2.44, 0.75);
    rod(g, [-0.3, top + 0.013, 1.17], [-0.24, top + 0.013, 1.03], 0.012, dark, 0.009); rod(g, [-0.24, top + 0.013, 1.03], [-0.227, top + 0.012, 1.0], 0.009, brass, 0.002); rod(g, [-0.272, top + 0.013, 1.105], [-0.268, top + 0.013, 1.095], 0.0135, brass);       // the pen
    for (let i = 0; i < 4; i++) { const x = 0.22 + (i % 3) * 0.075, y = top + 0.037 + (i > 2 ? 0.062 : 0), z = -0.95 + (i % 3) * 0.02 + (i > 2 ? 0.05 : 0), m = i % 2 ? leaf : paint('plain', '#b9c4bd'); rod(g, [x, y, z - 0.3], [x, y, z + 0.3], 0.035, m); for (const s of [-1, 1]) { cyl(g, 0.026, 0.026, 0.003, dark, x, y, z + s * 0.3, 14).rotation.x = Math.PI / 2; cyl(g, 0.018, 0.018, 0.006, m, x, y, z + s * 0.3, 12).rotation.x = Math.PI / 2; } add(g, new THREE.TorusGeometry(0.036, 0.004, 5, 18), paint('cloth', '#8e2a1c'), x, y, z + 0.05); }
  }
  /** A sloped board on the table, tipped towards whoever is reading. Its own +y is the top of the page. */
  const board = (talk: string, z: number, w: number, h: number, tip: number, m: THREE.Material) => {
    const g = hotspot(talk, 1, [X - 0.6, top, z], -Math.PI / 2), page = new THREE.Group(); page.position.set(0, h * Math.sin(tip) / 2 + 0.02, 0); page.rotation.x = -Math.PI / 2 + tip; g.add(page);
    put(page, (b) => { box(b, w + 0.07, h + 0.07, 0.022, m, 0, 0, -0.014); box(b, w - 0.1, 0.03, 0.03, deep, 0, h / 2 - 0.08, -0.04); }); put(g, (b) => { for (const s of [-1, 1]) add(b, cut([[-h * Math.cos(tip) / 2, 0], [-h * Math.cos(tip) / 2, h * Math.sin(tip) - 0.012], [h * Math.cos(tip) / 2, 0]].map(([a, c]) => [a!, c!] as const), 0.022, 0.003), wood, s * (w / 2 - 0.06), 0, 0); }); return page;
  };
  const map = board('fore:chart', -0.56, 1.06, 0.62, 0.42, wood);
  add(map, new THREE.PlaneGeometry(1.06, 0.62), kit.print({ map: texture(848, 496, (g, w, h) => {
    strokes('#a9bfbe', ['#97b0b1', '#b8cbc6', '#9fb7b5'], 90, 170)(g, w, h); g.strokeStyle = '#6f9396'; g.lineWidth = 3; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, h); g.stroke(); } for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(0, i * h / 5); g.lineTo(w, i * h / 5); g.stroke(); }
    g.fillStyle = '#3f6067'; g.font = '22px Georgia, serif'; for (let i = 0; i < 60; i++) g.fillText(String(20 + Math.floor(rnd() * 70)), rnd() * w, rnd() * h);
    g.strokeStyle = '#1c2a33'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * 0.44, h); g.bezierCurveTo(w * 0.4, h * 0.82, w * 0.52, h * 0.72, w * 0.5, h * 0.5); g.stroke(); g.beginPath(); g.arc(w * 0.5, h * 0.5, 13, 0, 6.3); g.stroke();       // comes in from the edge and stops half-way
  }) }), 0, 0, 0.002).castShadow = false;
  put(map, (g) => { for (const [x, y] of [[-0.48, 0.26], [0.48, 0.26], [-0.48, -0.26], [0.48, -0.26]] as const) { lathe(g, [[0, 0], [0.033, 0], [0.034, 0.01], [0.022, 0.016], [0.01, 0.02], [0.013, 0.03], [0.008, 0.037], [0, 0.038]], brass, x, y, 0.003, 18).rotation.x = Math.PI / 2; } });
  const log = board('fore:log', 0.55, 0.72, 0.48, 0.5, paint('leather', '#4c2226', { worn: 0.5, under: '#8a5244', scale: 3.8, relief: 0.5 }));
  for (const s of [-1, 1]) { const page = new THREE.Group(); page.position.x = s * 0.178; page.rotation.y = s * -0.1; log.add(page); put(page, (g) => { for (let i = 0; i < 4; i++) box(g, 0.35 + (3 - i) * 0.004, 0.46 + (3 - i) * 0.003, 0.0085, i % 2 ? leaf : paint('plain', '#b3a684'), s * (3 - i) * 0.002, 0, 0.008 + i * 0.0092).castShadow = false; }); add(page, new THREE.PlaneGeometry(0.33, 0.44), kit.print({ map: texture(256, 340, (g, w, h) => { strokes('#cfc4a6', ['#c0b390', '#dcd2b6'], 24, 90)(g, w, h); g.strokeStyle = '#33404a'; g.lineCap = 'round'; g.lineWidth = 5; for (let i = 0; i < (s < 0 ? 11 : 6); i++) { const y = 40 + i * 26; g.beginPath(); g.moveTo(26, y); for (let x = 26; x < 210 - rnd() * 40; x += 9) g.lineTo(x + 5, y + (rnd() - 0.5) * 9); g.stroke(); } }) }), 0, 0, 0.041).castShadow = false; }
  put(log, (g) => { const m = paint('cloth', '#8e2a1c'); box(g, 0.026, 0.5, 0.006, m, 0.012, -0.012, 0.05); box(g, 0.026, 0.07, 0.005, m, 0.017, -0.285, 0.03).rotation.x = 0.5; g.traverse((o) => { o.castShadow = false; }); });
  log.parent!.traverse((o) => { o.castShadow = false; });      // right under the lamp: its shadow would be one black corner between the two
  for (let i = 0; i < 24; i++) rnd();                                                                                       // and the picture by the stairs still comes out the way it was painted

  // WEST: nothing between you and the water but a pipe to talk down
  const tube = hotspot('fore:tube', 3, [-X + 0.24, 0, 0.62], Math.PI / 2);
  put(tube, (g) => {
    lathe(g, [[0, 0], [0.085, 0], [0.088, 0.012], [0.056, 0.02], [0.046, 0.05], [0.036, 0.06], [0, 0.06]], dull, 0, 0, 0, 24); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; ball(g, 0.009, brass, Math.cos(a) * 0.07, 0.016, Math.sin(a) * 0.07); }
    add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.04, 0], [0, 0.5, 0], [0, 1.0, 0], [0, 1.13, 0.012], [0, 1.2, 0.05], [0, 1.227, 0.11], [0, 1.23, 0.15]].map((a) => new THREE.Vector3(...a as P3))), 30, 0.031, 12), brass, 0, 0, 0);
    for (const y of [0.52, 1.02]) lathe(g, [[0.03, -0.025], [0.041, -0.025], [0.041, -0.008], [0.036, 0], [0.041, 0.008], [0.041, 0.025], [0.03, 0.025]], dull, 0, y, 0, 18);
    const line: [number, number][] = [[0.032, 0], [0.036, 0.03], [0.044, 0.065], [0.062, 0.1], [0.094, 0.128], [0.13, 0.142], [0.133, 0.147], [0.128, 0.15], [0.09, 0.137], [0.056, 0.108], [0.038, 0.07], [0.028, 0.03], [0, 0.03]], flower = new THREE.LatheGeometry(line.map(([a, b]) => new THREE.Vector2(a, b)), 40), p = flower.attributes.position!;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), k = 1 + 0.085 * Math.max(0, r - 0.05) / 0.08 * Math.cos(Math.atan2(z, x) * 6); p.setX(i, x * k); p.setZ(i, z * k); } flower.computeVertexNormals(); const mouth = add(g, flower, bright, 0, 1.23, 0.14); mouth.rotation.x = Math.PI / 2 - 0.12; const throat = add(g, new THREE.CircleGeometry(0.036, 18), dark, 0, 1.239, 0.207); throat.rotation.x = -0.12; throat.castShadow = false;
    for (const y of [0.28, 0.8]) { box(g, 0.15, 0.075, 0.02, wood, 0, y, -0.226); box(g, 0.045, 0.045, 0.19, dull, 0, y, -0.13); cyl(g, 0.044, 0.044, 0.034, brass, 0, y, 0, 18); for (const s of [-1, 1]) { ball(g, 0.0105, bright, s * 0.055, y, -0.214); ball(g, 0.0085, bright, s * 0.045, y, 0.0); } }
  });
  const CW = 1.7, CH = 0.86, CD = 0.46, cz = -1.0, cx = -X + 0.03 + CD / 2;
  {   // the low case under the window, shelves and all: whoever read these put them back in a hurry
    const g = d.spot(cx, 0, cz, Math.PI / 2), front = CD / 2; box(g, CW, CH, 0.02, deep, 0, CH / 2, -front + 0.012); box(g, CW + 0.03, 0.09, CD + 0.015, wood, 0, 0.045, 0.005); box(g, CW + 0.05, 0.022, CD + 0.035, wood, 0, 0.1, 0.008); box(g, CW + 0.03, 0.03, CD + 0.02, wood, 0, CH - 0.05, 0.005); box(g, CW + 0.1, 0.036, CD + 0.06, pale, 0, CH - 0.018, 0.02);
    for (const x of [-CW / 2 + 0.02, 0, CW / 2 - 0.02]) { box(g, 0.04, CH - 0.12, CD - 0.02, wood, x, CH / 2 + 0.02, 0); box(g, 0.062, CH - 0.16, 0.025, wood, x, CH / 2 + 0.02, front); box(g, 0.016, CH - 0.3, 0.012, deep, x, CH / 2 + 0.02, front + 0.012); box(g, 0.08, 0.04, 0.036, wood, x, CH - 0.085, front + 0.002); }
    const wide = CW / 2 - 0.06, shape = grained(new THREE.ExtrudeGeometry(new THREE.Shape([[-0.5, 0.5], [-0.5, -0.4], [-0.26, -0.485], [0, -0.5], [0.26, -0.485], [0.5, -0.4], [0.5, 0.5]].map(([a, b]) => new THREE.Vector2(a, b))), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateX(-Math.PI / 2), 'y');
    const books = new THREE.InstancedMesh(shape, mat('#ffffff', { roughness: 0.75 }), 135), bands = new THREE.InstancedMesh(grained(new THREE.BoxGeometry(1, 1, 1)), mat('#ffffff', { roughness: 0.6 }), 540), hides = ['#6e3029', '#3a4f66', '#7d6238', '#43574a', '#57372b', '#7a4a32', '#93876a', '#4a3f4c', '#4a2f28', '#5e2c2a', '#34463f', '#7f7a6c'], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), tint = new THREE.Color(); let n = 0, b = 0; g.updateWorldMatrix(true, false);
    const book = (x: number, y: number, z: number, w: number, h: number, deepness: number, [rx, ry, rz]: P3, color: string, gilt: boolean, shade = 0.8 + dice() * 0.4) => {
      q.setFromEuler(e.set(rx, ry, rz)); const at = new THREE.Vector3(x, y, z); books.setMatrixAt(n, m4.compose(at, q, new THREE.Vector3(w, h, deepness)).premultiply(g.matrixWorld)); books.setColorAt(n++, tint.set(color).multiplyScalar(shade));
      const strip = (up: number, out: number, wide: number, tall: number, long: number, c: string, k: number) => { bands.setMatrixAt(b, m4.compose(new THREE.Vector3(0, up, out).applyQuaternion(q).add(at), q, new THREE.Vector3(wide, tall, long)).premultiply(g.matrixWorld)); bands.setColorAt(b++, tint.set(c).multiplyScalar(k)); };
      strip(h / 2 - 0.001, -0.004, w * 0.74, 0.006, deepness * 0.86, '#a89a78', 0.9);      // the paper, seen from above
      for (const [up, tall] of gilt ? [[0.34, 0.03], [0.2, 0.055], [-0.36, 0.03]] as const : [[0.34, 0.03], [0.12, 0.03], [-0.34, 0.03]] as const) strip(up * h, deepness * 0.46, w * 0.86, tall * h, deepness * 0.1, gilt ? '#a8854a' : color, gilt ? 0.9 : 0.55);
    };
    for (const y of [0.112, 0.468]) for (const s of [-1, 1]) {
      const x0 = s * CW / 4 - wide / 2 + 0.012, x1 = x0 + wide - 0.02; if (y > 0.2) { box(g, wide + 0.02, 0.026, CD - 0.03, wood, s * CW / 4, y - 0.013, -0.005); } rod(g, [x0 - 0.01, y + 0.08, front - 0.02], [x1 + 0.01, y + 0.08, front - 0.02], 0.0085, brass);
      const gap = x0 + (0.25 + dice() * 0.45) * wide; let gone = false; const row: { at: P3; w: number; h: number; deepness: number; lean: number; color: string; gilt: boolean; shade: number; half: number }[] = [];
      for (let x = x0; x < x1 - 0.03;) {
        if (!gone && x > gap) { gone = true; x += 0.07 + dice() * 0.05; continue; }
        const many = dice() < 0.16 ? 3 + Math.floor(dice() * 2) : 1, color = hides[Math.floor(dice() * hides.length)]!, w = 0.018 + dice() ** 1.6 * 0.036, h = 0.17 + dice() * 0.125, deepness = 0.15 + dice() * 0.07, out = 0.07 + dice() * 0.09, lean = many === 1 && dice() < 0.22 ? 0.12 + dice() * 0.1 : 0, gilt = dice() < 0.5;
        for (let k = 0; k < many && x + w + lean * h < x1 && n + row.length < 131; k++) { row.push({ at: [x + w / 2 + lean * h / 2, y + h / 2, out - deepness / 2 + (dice() < 0.12 ? 0.03 : 0)], w, h, deepness, lean, color, gilt, shade: 0.8 + dice() * 0.4, half: (w + lean * h) / 2 }); x += w + 0.002; } x += lean * h + (many === 1 ? 0.002 : 0); if (x + w >= x1) x += w;
      }
      row.forEach((b, i) => {   // whatever leans has something to lean on: the next one, or the one before, or the side of the case
        const near = (o?: typeof b) => o && Math.abs(o.at[0] - b.at[0]) - o.half - b.half < 0.01, back = !near(row[i + 1]) && near(row[i - 1]); if (b.lean && !back && !near(row[i + 1])) b.at[0] = x1 + 0.02 - b.half;
        book(...b.at, b.w, b.h, b.deepness, [0, 0, back ? b.lean : -b.lean], b.color, b.gilt, b.shade);
      });
      const bay = new THREE.Group(); bay.position.set(s * CW / 4, y + 0.165, 0); g.add(bay); inside(bay, wide + 0.02, 0.33, CD - 0.03, 0.75); g.remove(bay);
    }
    for (const [i, [w, h, turn]] of ([[0.05, 0.3, 0.12], [0.036, 0.26, -0.2], [0.042, 0.23, 0.35]] as const).entries()) { const y = CH + [0.025, 0.068, 0.107][i]!; book(-0.52, y, 0.02, w, h, 0.2, [0, turn, Math.PI / 2], hides[[0, 6, 1][i]!]!, i < 2); }      // and three were left on top
    books.count = n; bands.count = b; books.castShadow = books.receiveShadow = bands.receiveShadow = true; scene.add(books, bands); under(cx, cz, CD, CW, 0.75);
  }

  // SOUTH: the stairs down to the corridor with a rail round them, and one empty chair
  buildStairs(kit, [WELL, 0, EDGE], Math.PI, -9, '#ffb469', Z - EDGE);
  const down = hotspot('fore:door', 2, [WELL, 0, Z - 0.06], Math.PI), front = Z - 0.06 - EDGE;
  put(down, (g) => {
    const post: [number, number][] = [[0, 0], [0.052, 0], [0.056, 0.014], [0.044, 0.03], [0.034, 0.05], [0.026, 0.08], [0.026, 0.44], [0.037, 0.455], [0.037, 0.545], [0.026, 0.56], [0.024, 0.86], [0.036, 0.88], [0.036, 0.96], [0.022, 0.972], [0.02, 0.985], [0, 0.985]];
    for (const s of [-1, 1]) {
      box(g, 0.1, 2.04, 0.1, wood, s * (HALF + 0.05), 1.02, 0.01); box(g, 0.028, 2.04, 0.03, wood, s * (HALF + 0.086), 1.02, 0.07); box(g, 0.026, 2.04, 0.022, deep, s * (HALF + 0.03), 1.02, 0.066); box(g, 0.13, 0.15, 0.13, wood, s * (HALF + 0.052), 0.075, 0.018);
      box(g, 0.06, 0.05, front, wood, s * (HALF + 0.035), 0.025, front / 2 + 0.03); lathe(g, post, brass, s * (HALF + 0.045), 0, front, 18); ball(g, 0.047, bright, s * (HALF + 0.045), 1.02, front); add(g, new THREE.TorusGeometry(0.031, 0.008, 6, 18), dull, s * (HALF + 0.045), 0.052, front).rotation.x = Math.PI / 2;
      rod(g, [s * (HALF + 0.045), 0.5, front], [s * (HALF + 0.045), 0.5, 0.05], 0.013, brass); rod(g, [s * (HALF + 0.045), 0.92, front - 0.03], [s * (HALF + 0.045), 0.92, 0.05], 0.024, wood); rod(g, [s * (HALF + 0.045), 0.923, front - 0.06], [s * (HALF + 0.045), 0.923, front - 0.34], 0.0246, handled);      // where a hand takes hold, coming up
      rod(g, [s * (HALF + 0.04), 0.92, front - 0.02], [s * (HALF - 0.07), 0.92, front - 0.02], 0.02, brass); ball(g, 0.031, bright, s * (HALF - 0.07), 0.92, front - 0.02); rod(g, [s * (HALF + 0.022), 0.05, front - 0.29], [s * (HALF + 0.022), 0.905, front - 0.29], 0.016, brass);      // what the rail down the stairs is held by
      for (const y of [0.5, 0.92]) cyl(g, 0.036, 0.036, 0.014, dull, s * (HALF + 0.045), y, 0.066, 16).rotation.x = Math.PI / 2;
    }
    for (const [w, h, deepness, y] of [[0.24, 0.1, 0.11, 2.05], [0.29, 0.03, 0.14, 2.108], [0.36, 0.03, 0.18, 2.138]] as const) box(g, HALF * 2 + w, h, deepness, wood, 0, y, deepness / 2 - 0.04); box(g, HALF * 2, 0.024, 0.02, deep, 0, 2.008, 0.066);
    box(g, HALF * 2, 0.026, 0.07, bright, 0, 0.0, front - 0.025);
  });
  down.userData.way = { kind: 'stairs', rise: -RISE * 8 };
  const chair = hotspot('fore:chair', 2, [-1.12, 0, 1.12], Math.PI + 0.5), hide = paint('leather', '#43121c', { worn: 0.5, under: '#7a3038', scale: 3.8, relief: 0.5, roughness: 0.7 }), sat = paint('leather', '#6a2228', { worn: 0.95, under: '#a8604e', scale: 3.8, relief: 0.5 });
  put(chair, (g) => {
    lathe(g, [[0, 0], [0.26, 0], [0.265, 0.012], [0.245, 0.028], [0.13, 0.042], [0.085, 0.07], [0.07, 0.11], [0.06, 0.13], [0, 0.13]], dull, 0, 0, 0, 36); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; cyl(g, 0.02, 0.022, 0.016, bright, Math.cos(a) * 0.212, 0.038, Math.sin(a) * 0.212, 6); }
    lathe(g, [[0.052, 0.12], [0.046, 0.15], [0.044, 0.25], [0.066, 0.262], [0.066, 0.3], [0.034, 0.312], [0.034, 0.36], [0.06, 0.372], [0.12, 0.4], [0, 0.4]], paint('iron', '#34383b', { worn: 0.5, under: '#8a8d88', metalness: 0.4 }), 0, 0, 0, 24); for (let i = 0; i < 3; i++) add(g, new THREE.TorusGeometry(0.036, 0.004, 5, 18), brass, 0, 0.322 + i * 0.013, 0).rotation.x = Math.PI / 2;
    box(g, 0.58, 0.05, 0.54, wood, 0, 0.42, 0); box(g, 0.595, 0.022, 0.555, wood, 0, 0.452, 0); add(g, cushion(0.55, 0.13, 0.52, { puff: 0.03, sag: 0.075 }), hide, 0, 0.505, 0.015); rod(g, [-0.26, 0.475, 0.277], [0.26, 0.475, 0.277], 0.007, sat); for (let i = 0; i < 13; i++) ball(g, 0.0085, bright, -0.264 + i * 0.044, 0.452, 0.28);
    // The back: buttoned hide between two turned posts, under a rail cut in a bow
    const grid = [-0.55, 0, 0.55].flatMap((x) => [-0.55, 0, 0.55].map((y) => [x, y] as const)), stuffed = cushion(0.47, 0.1, 0.56, { puff: 0.028, buttons: grid }), lean = new THREE.Group(); stuffed.rotateX(Math.PI / 2); lean.position.set(0, 0.47, -0.22); lean.rotation.x = -0.13; g.add(lean);
    add(lean, stuffed, hide, 0, 0.42, 0.012); for (const [x, y] of grid) ball(lean, 0.0115, bright, x * 0.235, 0.42 - y * 0.28, 0.07); box(lean, 0.48, 0.58, 0.03, wood, 0, 0.42, -0.045);
    for (const s of [-1, 1]) { lathe(lean, [[0, -0.05], [0.026, -0.05], [0.026, 0.05], [0.018, 0.07], [0.024, 0.18], [0.027, 0.3], [0.02, 0.42], [0.028, 0.436], [0.028, 0.455], [0.019, 0.47], [0.023, 0.6], [0.018, 0.72], [0.026, 0.735], [0.026, 0.75], [0, 0.75]], wood, s * 0.268, 0, -0.01, 14); }
    const crest = (y: number, w: number, up: number) => Array.from({ length: 17 }, (_, i): [number, number] => { const x = (i / 8 - 1) * w; return [x, y + up * (0.5 + 0.5 * Math.cos(x / w * Math.PI))]; });
    add(lean, plate([...crest(0.728, 0.32, 0.024), ...crest(0.8, 0.32, 0.055).reverse()], 0.055), wood, 0, 0, -0.012); add(lean, plate([...crest(0.755, 0.22, 0.016), ...crest(0.775, 0.22, 0.042).reverse()], 0.012), pale, 0, 0, 0.018);
    for (const s of [-1, 1]) {   // arms that rise, dip and turn over at the front; the varnish has gone where a wrist lies
      const arm: [number, number][] = [[-0.25, 0.715], [-0.12, 0.712], [0.02, 0.7], [0.14, 0.69], [0.21, 0.675], [0.25, 0.65], [0.285, 0.655], [0.297, 0.69], [0.28, 0.725], [0.23, 0.742], [0.12, 0.742], [0.0, 0.752], [-0.12, 0.77], [-0.25, 0.775]]; add(g, cut(new THREE.SplineCurve(arm.map(([a, b]) => new THREE.Vector2(a, b))).getPoints(30).map((q) => [q.x, q.y] as const), 0.066), wood, s * 0.292, 0, 0);
      add(g, cushion(0.058, 0.018, 0.27, { round: 0.008, puff: 0.006 }), handled, s * 0.292, 0.752, 0.1).rotation.x = 0.035; for (const e of [-1, 1]) add(g, new THREE.TorusGeometry(0.02, 0.006, 6, 16), pale, s * 0.292 + e * 0.034, 0.69, 0.262).rotation.y = Math.PI / 2;
      lathe(g, [[0, 0], [0.024, 0], [0.024, 0.03], [0.014, 0.045], [0.022, 0.1], [0.027, 0.135], [0.018, 0.18], [0.024, 0.195], [0.024, 0.21], [0.015, 0.225], [0.017, 0.26], [0, 0.26]], wood, s * 0.288, 0.44, 0.19, 14);
    }
    under(-1.12, 1.12, 0.62, 0.62, 0.65);
  });
  {   // one oilskin, on the middle one of three pegs
    const g = d.spot(1.67, 1.74, Z, Math.PI), oil = paint('leather', '#bf8a26', { roughness: 0.46, worn: 0.45, under: '#dcb765', stain: '#8a641f', relief: 0.3, scale: 3 }), edge = paint('leather', '#7d591c', { roughness: 0.5, worn: 0.3 }), lining = paint('cloth', '#2b2a30');
    box(g, 0.75, 0.1, 0.028, wood, 0, 0, 0.014); box(g, 0.78, 0.018, 0.045, pale, 0, 0.056, 0.02); for (const x of [-0.22, 0, 0.22]) { cyl(g, 0.026, 0.028, 0.012, dull, x, 0, 0.034, 16).rotation.x = Math.PI / 2; add(g, bent([[x, 0, 0.03], [x, -0.03, 0.07], [x, -0.025, 0.11], [x, 0.02, 0.125]], 0.0095, 12), brass, 0, 0, 0); ball(g, 0.017, bright, x, 0.026, 0.126); }
    const c = new THREE.Group(); c.position.set(0, -0.045, 0.115); g.add(c); const shape = [[0, 0.07, 0.045], [0.05, 0.15, 0.06], [0.12, 0.205, 0.075], [0.3, 0.2, 0.082], [0.65, 0.222, 0.09], [1, 0.262, 0.1]] as const, wide = (v: number, k: 1 | 2) => { const i = Math.max(1, shape.findIndex(([a]) => a >= v)), a = shape[i - 1]!, b = shape[i]!, t = (v - a[0]) / (b[0] - a[0]); return a[k] + (b[k] - a[k]) * t * t * (3 - 2 * t); };
    /** Hung by its neck, so the folds run down from there and spread. */
    const skin = (a: number, v: number): P3 => { const fold = 0.042 * Math.max(0, v - 0.1) ** 0.7 * (Math.cos(a * 6 + 1.1 + 0.7 * Math.sin(v * 4)) + 0.45 * Math.cos(a * 10 + 0.4)); return [Math.sin(a) * (wide(v, 1) + fold), -v * 0.86 + (v > 0.98 ? 0.016 * Math.cos(a * 6 + 1) : 0), Math.cos(a) * (wide(v, 2) + fold)]; };
    add(c, draped(52, 16, skin), oil, 0, 0, 0); add(c, draped(52, 1, (a, v) => { const [x, y, z] = skin(a, 0.955 + v * 0.045); return [x * 1.02, y, z * 1.04]; }), edge, 0, 0, 0);
    for (const s of [-1, 1]) {
      const line = new THREE.CatmullRomCurve3([[0.14, -0.08, 0], [0.225, -0.2, 0.01], [0.262, -0.4, 0.035], [0.268, -0.62, 0.06]].map(([x, y, z]) => new THREE.Vector3(x! * s, y, z)));
      add(c, draped(16, 12, (a, v) => { const p = line.getPoint(v), r = 0.071 - v * 0.012 + 0.006 * Math.cos(a * 3 + v * 15) + 0.004 * Math.sin(v * 24); return [p.x + Math.sin(a) * r, p.y, p.z + Math.cos(a) * r]; }), oil, 0, 0, 0); cyl(c, 0.063, 0.064, 0.035, edge, s * 0.268, -0.615, 0.06, 16); cyl(c, 0.05, 0.05, 0.006, lining, s * 0.268, -0.634, 0.06, 12);
      const flap = new THREE.PlaneGeometry(0.13, 0.1, 6, 3), p = flap.attributes.position!; for (let i = 0; i < p.count; i++) { const [x, y, z] = skin(s * 0.62 + p.getX(i) * 4.2, 0.66 - p.getY(i) * 1.1); p.setXYZ(i, x, y, z + 0.014); } flap.computeVertexNormals(); add(c, flap, edge, 0, 0, 0);
    }
    add(c, bent([0.08, 0.2, 0.36, 0.52, 0.68, 0.84, 0.985].map((v): P3 => { const p = skin(0.05, v); return [p[0], p[1], p[2] + 0.004]; }), 0.0085, 36), edge, 0, 0, 0); for (let i = 0; i < 4; i++) { const [x, y, z] = skin(0.22, 0.2 + i * 0.19); cyl(c, 0.017, 0.017, 0.012, dark, x, y, z + 0.007, 12).rotation.x = Math.PI / 2; }
    for (const [m, r0, r1, drop] of [[edge, 0.074, 0.135, 0.115], [oil, 0.076, 0.128, 0.098]] as const) add(c, draped(30, 3, (a, v) => { const r = r0 + (r1 - r0) * v + 0.007 * v * Math.cos(a * 5); return [Math.sin(a) * r * 1.18, 0.035 - v * drop + 0.012 * Math.cos(a + Math.PI) - 0.03 * v * Math.max(0, Math.cos(a)), Math.cos(a) * r * 0.86 + (m === oil ? 0.004 : 0)]; }), m, 0, 0, 0); cyl(c, 0.075, 0.06, 0.012, lining, 0, 0.018, 0, 18);
  }
  d.picture(-1.35, 1.72, Z - 0.005, Math.PI, 0.72, 0.48, seascape(kit, '#8f9ab0', '#1f4560', '#f2d6a0'), '#6a3a28'); d.plant(-2.02, 0, Z - 0.28, 0.7, '#8a6a30'); under(-2.0, Z - 0.3, 0.3, 0.3);
  {   // a barometer by the stairs
    const g = d.spot(-0.52, 1.62, Z, Math.PI), face = paint('plain', '#e6dcc0'); lathe(g, [[0, 0], [0.15, 0], [0.155, 0.014], [0.142, 0.026], [0.132, 0.044], [0.12, 0.05], [0, 0.05]], wood, 0, 0, 0, 36).rotation.x = Math.PI / 2; cyl(g, 0.1, 0.1, 0.008, face, 0, 0, 0.054, 32).rotation.x = Math.PI / 2; add(g, new THREE.TorusGeometry(0.106, 0.011, 8, 36), brass, 0, 0, 0.058); add(g, new THREE.TorusGeometry(0.095, 0.004, 5, 36), bright, 0, 0, 0.066);
    for (let i = 0; i < 13; i++) { const a = -0.7 + i / 12 * 4.54, long = i % 3 ? 0.012 : 0.022; box(g, 0.004, long, 0.002, dark, Math.cos(a) * (0.084 - long / 2), Math.sin(a) * (0.084 - long / 2), 0.059).rotation.z = a - Math.PI / 2; } rod(g, [-0.012, -0.024, 0.066], [0.034, 0.066, 0.066], 0.0045, paint('cloth', '#8e2a1c'), 0.002); cyl(g, 0.01, 0.01, 0.012, bright, 0, 0, 0.066, 12).rotation.x = Math.PI / 2;
  }
  d.done();

  // Light: the last of the sun, low through the west windows; the blue of the hour everywhere else; and the one lamp somebody left on
  scene.add(new THREE.HemisphereLight('#86a9dc', '#2f3444', 0.85));
  const swing = pendant([X - 0.75, H, 0.6], '#2f4a66', 5, 0.2);
  kit.daylight({ window: new THREE.Vector3(-X, (HEAD + SILL) / 2, 0.25), toward: new THREE.Vector3(0.33, 0, -0.7), color: '#ff9850', power: 170, width: 4.2 });
  for (const [color, power, x, y, z] of [['#ff9d62', 2, 0.5, 0.4, -0.6], ['#9dbbe8', 2.4, -0.3, 1.9, -0.2]] as const) { const l = new THREE.PointLight(color, power, 5, 1.5); l.position.set(x, y, z); scene.add(l); }
  const wash = new THREE.SpotLight('#ffc994', 4.2, 5, 0.6, 0.9, 1.2); wash.position.set(0.3, 1.9, -0.7); wash.target.position.set(cx, 0.4, cz); scene.add(wash, wash.target);      // enough to find a book by
  sideLamp('west', hotspot('fore:redlamp', 3, [-X + 0.06, (H + HEAD) / 2 + 0.02, 0], Math.PI / 2), 1.7, { age: 0.8 }); sideLamp('east', hotspot('fore:greenlamp', 1, [X - 0.06, (H + HEAD) / 2 + 0.02, 0], -Math.PI / 2), 0.9, { age: 0.8 });

  scene.traverse((o) => { if (o instanceof THREE.Mesh && [dull, bright, dark, leaf].includes(o.material)) o.castShadow = false; });      // knobs, rings and rolls: many together, but each too small to matter
  kit.dropSmallShadows(); kit.fill('indoors');
  return {
    scene, views, hotspots: kit.hotspots,
    update(t, { calm, spare }) { const s = calm ? 0 : t; sea.update(s, spare); swing(t, calm); wheel.rotation.z = Math.sin(s * 0.31) * 0.16 + Math.sin(s * 0.13 + 1) * 0.1; },
    where: 'indoors', redraw: kit.redraw, dispose: kit.dispose,
  };
}
