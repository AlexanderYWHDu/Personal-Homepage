// One lamp, made four times by the hand that hung the doors: a post that was something else once, an iron neck, a six-sided lantern, and on top the shape of the key to that house.
import * as THREE from 'three';
import { mergeInto } from '../dressing.ts';
import type { Kit } from '../kit.ts';
import { HOMES, site } from './index.ts';
import { cos, PI, sin, V2, yard, type Pt } from './parts.ts';

export interface Lamp { group: THREE.Group; /** 0 = dark, 1 = lit. */ light(k: number): void; /** All four hang on one breath: that of the horizon. */ swing(t: number, calm: boolean): void }
const IDS = HOMES.map((h) => h.id) as string[], ARM = 0.5, SWING = THREE.MathUtils.degToRad(2), POWER = 8;
/** How far from the wall it stands, and whether its neck goes out over the grass or in over the house: the two near ones stand at the edge of the picture. */
const STANDS: Record<string, readonly [number, 1 | -1]> = { 'record-shop': [0.45, 1], bookshop: [0.45, 1], 'screening-room': [0.28, -1], workshop: [0.26, -1] };

const disc = (r: number) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, PI * 2, false); return s; };
const hole = (x: number, y: number, r: number) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, PI * 2, true); return p; };

export function buildLamp(kit: Kit, id: string, lit: boolean): Lamp {
  const { w, post: hand } = HOMES.find((h) => h.id === id)!, { x, y, z, yaw } = site(id), n = IDS.indexOf(id), [gap, out] = STANDS[id]!, side = hand * out;
  const o = yard(kit, 131 + n * 7, y, () => 0), { heap, add, box, cyl, rod, bent, spot, dye, glow, lamps, metal, stone } = o, iron = o.of('iron', { under: '#46565a', stain: '#5a2f1c', worn: 0.5, metalness: 0.3, roughness: 0.6 }), dark = iron('#22343a'), rope = o.wood('#b09a70'), gilt = metal('#c0974c');
  const P = spot(heap, hand * (w / 2 + gap), 0, -1.45); P.rotation.set([0.02, -0.015, 0.01, -0.02][n]!, 0, [0.022, -0.026, 0.018, -0.02][n]!);
  // Two stones, and a square post that somebody has turned a little on its way up. Salt has paled the foot of it.
  box(P, 0.36, 0.34, 0.26, stone('#7b807a'), 0.12, -0.06, 0.05, 0.3); box(P, 0.3, 0.3, 0.3, stone('#6d7470'), -0.12, -0.08, -0.05, -0.2); cyl(P, 0.13, 0.17, 0.24, dark, 0, 0.18, 0, 8); cyl(P, 0.18, 0.18, 0.06, dark, 0, 0.08, 0, 8);
  const post = new THREE.BoxGeometry(0.13, 2.1, 0.13, 1, 8, 1), a = post.attributes.position!, timber = new THREE.Color('#8a7660'), salt = new THREE.Color('#c9c2ae'); for (let i = 0; i < a.count; i++) { const t = a.getY(i) / 2.1 + 0.5, k = 1 - t * 0.24, r = t * 0.1, X = a.getX(i) * k, Z = a.getZ(i) * k; a.setXYZ(i, X * cos(r) - Z * sin(r), a.getY(i), X * sin(r) + Z * cos(r)); }
  post.computeVertexNormals(); dye(post, (_x, h, _z, c) => c.copy(timber).lerp(salt, THREE.MathUtils.smoothstep(-h, 0.45, 0.95) * 0.7)); add(P, post, o.wood('#8a7660'), 0, 1.3, 0);
  for (const h of [0.62, 1.86]) box(P, 0.16, 0.06, 0.16, dark, 0, h, 0, 0.05); for (const h of [1.07, 1.12, 1.17]) add(P, new THREE.TorusGeometry(0.09, 0.022, 5, 14), rope, 0, h, 0).rotation.x = PI / 2 + 0.08; cyl(P, 0.085, 0.07, 0.07, dark, 0, 2.38, 0, 8);
  // The neck, with one scroll under it
  bent(P, [[0, 2.12], [0.1, 2.36], [0.28, 2.5], [0.45, 2.44], [ARM, 2.3]].map(([u, v]) => [side * u!, v!, 0]), 0.034, dark, 20); bent(P, Array.from({ length: 21 }, (_, i) => { const t = i / 20, q = -PI / 2 + t * PI * 2.4, r = 0.12 * (1 - t * 0.7); return [side * (0.19 + cos(q) * r), 2.22 + sin(q) * r, 0]; }), 0.022, dark, 24, 5); rod(P, [side * 0.04, 1.98, 0], [side * 0.19, 2.1, 0], 0.022, dark);
  // What the key is, before anybody has found the key
  const top = spot(P, 0, 2.63, 0), flat = (s: THREE.Shape, k: typeof dark, d: number, dz: number) => add(top, new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 12 }), k, 0, 0, dz);
  if (id === 'record-shop') { flat(disc(0.21), dark, 0.05, -0.025); flat(disc(0.09), gilt, 0.02, -0.043); add(top, new THREE.TorusGeometry(0.2, 0.018, 5, 28), gilt, 0, 0, 0); }
  else if (id === 'bookshop') for (const s of [-1, 1]) { const page: Pt[] = [[0, -0.17], [0.24, -0.1], [0.24, 0.2], [0.12, 0.17], [0, 0.11]], leaf = add(top, new THREE.ExtrudeGeometry(new THREE.Shape((s > 0 ? page : [...page].reverse()).map(([u, v]) => V2(u * s, v))), { depth: 0.05, bevelEnabled: false }), gilt, 0, 0, -0.025); leaf.rotation.y = s * 0.3; }
  else if (id === 'screening-room') { const s = disc(0.21); for (let i = 0; i < 5; i++) s.holes.push(hole(sin(i * 1.2566) * 0.125, cos(i * 1.2566) * 0.125, 0.05)); flat(s, gilt, 0.05, -0.025); }
  else { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) for (const [e, r] of [[-0.24, 0.155], [-0.17, 0.225], [0.17, 0.225], [0.24, 0.155]] as const) { const q = i * PI / 4 + e; s[i || e !== -0.24 ? 'lineTo' : 'moveTo'](cos(q) * r, sin(q) * r); } s.holes.push(hole(0, 0, 0.07)); flat(s, gilt, 0.05, -0.025); }

  // The lantern, one flat side to whoever comes up the path. Its upper third is black with soot; there is a wick in it, lit or not.
  const work = new THREE.Group(), hexes = PI / 6, black = iron('#0e1517');
  add(work, new THREE.TorusGeometry(0.05, 0.018, 6, 14), black, 0, 0.27, 0); add(work, new THREE.LatheGeometry([V2(0.02, 0.24), V2(0.05, 0.21), V2(0.05, 0.17), V2(0.11, 0.13), V2(0.17, 0.08), V2(0.25, 0.035), V2(0.25, 0.015), V2(0.17, 0.015)], 6), black, 0, 0, 0, hexes); cyl(work, 0.135, 0.12, 0.05, black, 0, -0.42, 0, 6).rotation.y = hexes; cyl(work, 0.06, 0.02, 0.08, black, 0, -0.47, 0, 8);
  for (let i = 0; i < 6; i++) { const q = i * PI / 3 + hexes; rod(work, [sin(q) * 0.165, 0.02, cos(q) * 0.165], [sin(q) * 0.122, -0.41, cos(q) * 0.122], 0.019, black); }
  const milk = glow({ dark: '#8fa39c', sheen: '#8fa39c', cold: 0, body: '#3a1c08', warm: '#ff8a2c', bright: 0.75 }), soot = glow({ dark: '#39423f', sheen: '#39423f', cold: 0, body: '#1a0d05', warm: '#e8601a', bright: 0.4 }), flame = glow({ dark: '#1b1817', sheen: '#1b1817', cold: 0, body: '#ffe9b0', warm: '#ffc466', bright: 1.7 });
  const pane = add(work, new THREE.CylinderGeometry(0.143, 0.115, 0.29, 6, 1, true), milk, 0, -0.26, 0, hexes); add(work, new THREE.CylinderGeometry(0.155, 0.143, 0.13, 6, 1, true), soot, 0, -0.05, 0, hexes); pane.castShadow = false; const wick = add(work, new THREE.SphereGeometry(0.036, 10, 8).scale(1, 2.1, 0.7), flame, 0, -0.27, -0.105); wick.castShadow = false;
  // A soft ring of light round it, thinning out to nothing
  const RINGS = [0, 0.12, 0.26, 0.42, 0.62], fade = [0.42, 0.26, 0.12, 0.04, 0], N = 20, at: number[] = [], tone: number[] = [], faces: number[] = []; RINGS.forEach((r, k) => { for (let i = 0; i < N; i++) { const q = i / N * PI * 2; at.push(sin(q) * r, cos(q) * r, 0); tone.push(fade[k]!, fade[k]! * 0.42, fade[k]! * 0.13, 1); } }); for (let k = 0; k < RINGS.length - 1; k++) for (let i = 0; i < N; i++) { const p = k * N + i, q = k * N + (i + 1) % N; faces.push(p, q, p + N, q, q + N, p + N); }
  const ring = new THREE.BufferGeometry(); ring.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); ring.setAttribute('color', new THREE.Float32BufferAttribute(tone, 4)); ring.setIndex(faces); ring.computeVertexNormals();
  const shine = kit.glint({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

  o.finish(); const { group } = o, hang = new THREE.Group(), lantern = new THREE.Group(); hang.position.copy(P.localToWorld(new THREE.Vector3(side * ARM, 2.29, 0))); hang.add(lantern); group.add(hang); lantern.userData.part = 'lantern'; work.position.y = -0.27; mergeInto(lantern, work);
  const halo = kit.add(lantern, ring, shine, 0, -0.5, 0.2); halo.castShadow = halo.receiveShadow = false; halo.raycast = () => {}; halo.userData.part = 'halo'; lantern.traverse((m) => { if (m instanceof THREE.Mesh && m.material === milk.m && lit) m.userData.glow = id; });
  const bulb = new THREE.PointLight('#ff9540', 0, 7, 1.4); bulb.position.set(0, -0.5, -0.5); bulb.userData.lamp = id; lantern.add(bulb);
  lamps.push((k) => { shine.color.setScalar(k); halo.visible = k > 0; bulb.intensity = POWER * k; });
  const light = (k: number) => { for (const l of lamps) l(k); }; group.position.set(x, y, z); group.rotation.y = yaw; light(lit ? 1 : 0);
  return { group, light, swing(t, calm) { lantern.rotation.z = calm ? 0 : Math.sin(t * 0.45) * SWING; } };
}
