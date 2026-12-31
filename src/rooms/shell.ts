// Four walls, a floor and a ceiling, and the door every room leaves by.
import * as THREE from 'three';
import { grained } from './surface.ts';
import type { Kit } from './kit.ts';

export interface ShellSpec {
  /** Half the width, half the depth, and the height. */
  x: number; z: number; h: number;
  wall: THREE.Material; floor: THREE.Material; ceiling: string; trim: THREE.Material;
  /** Window openings in the east wall. Across is measured from the middle of the wall, north to the left; up from the floor. */
  eastHoles?: THREE.Path[];
  /** Where in the floor there is a hatch, as x and z of its middle. */
  hatch?: [number, number];
}

/** How long each side of a hatch is. */
const HATCH = 0.94;
/** A rectangle with holes in it, covered by the whole of a picture just as a plain one would be. */
export function pierced(w: number, h: number, holes: THREE.Path[]): THREE.ShapeGeometry {
  const shape = new THREE.Shape([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([a, b]) => new THREE.Vector2(a, b))); shape.holes.push(...holes);
  const geo = new THREE.ShapeGeometry(shape, 48), uv = geo.attributes.uv!, pos = geo.attributes.position!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  return geo;
}
export const opening = (x0: number, y0: number, x1: number, y1: number): THREE.Path => new THREE.Path([[x0, y0], [x0, y1], [x1, y1], [x1, y0]].map(([a, b]) => new THREE.Vector2(a, b)));

export function buildShell(kit: Kit, { x: X, z: Z, h: H, wall, floor, ceiling, trim, eastHoles = [], hatch }: ShellSpec): void {
  const { scene, mat, box, plane } = kit;
  const ground = plane(X * 2, Z * 2, floor, [0, 0, 0], -Math.PI / 2, 0);
  if (hatch) { const [x, z] = hatch, W = HATCH / 2; ground.geometry.dispose(); ground.geometry = grained(pierced(X * 2, Z * 2, [opening(x - W, -z - W, x + W, -z + W)])); }
  plane(X * 2, Z * 2, mat(ceiling), [0, H, 0], Math.PI / 2, 0);
  plane(X * 2, H, wall, [0, H / 2, -Z], 0, 0);
  plane(X * 2, H, wall, [0, H / 2, Z], 0, Math.PI);
  plane(Z * 2, H, wall, [-X, H / 2, 0], 0, Math.PI / 2);

  const shape = new THREE.Shape([[-Z, 0], [Z, 0], [Z, H], [-Z, H]].map(([a, b]) => new THREE.Vector2(a, b)));
  shape.holes.push(...eastHoles);
  const geo = new THREE.ShapeGeometry(shape, 48);
  const uv = geo.attributes.uv!, pos = geo.attributes.position!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + Z) / (Z * 2), pos.getY(i) / H);
  const east = new THREE.Mesh(grained(geo), wall);
  east.position.set(X, 0, 0); east.rotation.y = -Math.PI / 2; east.receiveShadow = true; scene.add(east);

  for (const y of [0.09, 2.2]) {        // skirting and picture rail
    box(scene, X * 2, y < 1 ? 0.18 : 0.05, 0.05, trim, 0, y, -Z + 0.03);
    box(scene, X * 2, y < 1 ? 0.18 : 0.05, 0.05, trim, 0, y, Z - 0.03);
    box(scene, 0.05, y < 1 ? 0.18 : 0.05, Z * 2, trim, -X + 0.03, y, 0);
  }
  for (const z of [-2.2, 0, 2.2]) box(scene, X * 2, 0.16, 0.2, trim, 0, H - 0.08, z);
}

/** A heavy door with a round pane and a raised sill, as on ships. It opens towards you, on the dark. */
export function buildDoor(kit: Kit, parent: THREE.Object3D, leaf: string, sill: THREE.Material): void {
  const { mat, add, box, cyl } = kit;
  const dark = mat('#2d2a2b'), brass = mat('#b58a45', { roughness: 0.4, metalness: 0.5 }), paint = mat(leaf), shade = mat(`#${new THREE.Color(leaf).multiplyScalar(0.62).getHexString()}`), black = kit.glint({ color: '#050607' });
  add(parent, new THREE.PlaneGeometry(1.0, 2.06), black, 0, 1.03, 0.012).castShadow = false;
  for (const s of [-1, 1]) box(parent, 0.08, 2.2, 0.12, dark, s * 0.53, 1.1, 0.02);
  box(parent, 1.14, 0.08, 0.12, dark, 0, 2.16, 0.02); box(parent, 1.18, 0.03, 0.15, dark, 0, 2.21, 0.03);
  const g = new THREE.Group(); g.position.set(-0.49, 0, 0.03); g.userData.part = 'leaf'; parent.add(g);
  box(g, 0.98, 2.04, 0.08, paint, 0.49, 1.02, 0);
  // Two sunk panels under the pane, a raised rim round it, and a plate where a hundred hands have pushed
  for (const [y, h] of [[0.46, 0.5], [0.96, 0.22]] as const) { box(g, 0.72, h, 0.012, shade, 0.49, y, 0.042); for (const s of [-1, 1]) { box(g, 0.76, 0.022, 0.022, paint, 0.49, y + s * h / 2, 0.047); box(g, 0.022, h, 0.022, paint, 0.49 + s * 0.37, y, 0.047); } }
  for (const y of [0.32, 1.72]) { box(g, 0.34, 0.05, 0.016, brass, 0.17, y, 0.046); for (const x of [0.06, 0.3]) add(g, new THREE.SphereGeometry(0.013, 8, 6), dark, x, y, 0.056).castShadow = false; cyl(g, 0.02, 0.02, 0.14, brass, 0.0, y, 0.045, 10); }
  const glass = kit.glow({ color: '#1b3a44', emissive: '#2a5a66', emissiveIntensity: 0.7, roughness: 0.3 });
  const port = cyl(g, 0.2, 0.2, 0.04, glass, 0.49, 1.5, 0.05); port.rotation.x = Math.PI / 2;
  add(g, new THREE.TorusGeometry(0.2, 0.03, 10, 32), brass, 0.49, 1.5, 0.07);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; add(g, new THREE.SphereGeometry(0.012, 8, 6), dark, 0.49 + Math.cos(a) * 0.2, 1.5 + Math.sin(a) * 0.2, 0.1).castShadow = false; }
  box(g, 0.07, 0.24, 0.012, brass, 0.87, 1.02, 0.045); add(g, new THREE.SphereGeometry(0.045, 14, 10), brass, 0.87, 1.0, 0.1); cyl(g, 0.014, 0.014, 0.06, brass, 0.87, 1.0, 0.07, 10).rotation.x = Math.PI / 2;
  box(parent, 1.12, 0.16, 0.16, sill, 0, 0.08, 0.04); box(parent, 0.9, 0.012, 0.17, brass, 0, 0.165, 0.045);
  parent.userData.way = { kind: 'door', open: (k: number) => { g.rotation.y = -1.75 * k; } };
}

/** A wall clock with eight numbers. `hands` turns them away from the record shop's time. */
export function buildClock(kit: Kit, parent: THREE.Object3D, hands = 0): void {
  const { mat, add, texture } = kit, brass = mat('#b58a45', { roughness: 0.4, metalness: 0.5 });
  const face = texture(256, 256, (g, w) => {
    g.fillStyle = '#dcd6bf'; g.fillRect(0, 0, w, w);
    g.translate(128, 128); g.fillStyle = g.strokeStyle = '#20292c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 38px serif';
    for (let i = 1; i <= 8; i++) { const a = i / 8 * 6.283 - 1.571; g.fillText(String(i), Math.cos(a) * 92, Math.sin(a) * 92); }
    g.rotate(hands);
    g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(42, 46); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(-20, -76); g.stroke();
  });
  add(parent, new THREE.CircleGeometry(0.29, 40), mat('#ffffff', { map: face, transparent: true, opacity: 0.6, blending: THREE.NoBlending }), 0, 0, 0.06).castShadow = false;
  add(parent, new THREE.TorusGeometry(0.3, 0.045, 12, 40), brass, 0, 0, 0.05);
}

/** A square of floor that lifts. Shut, it is the floor: the same boards running straight across it, a joint you could take for a crack, and along
 *  one side the least thread of light from below. `room` is half its width, half its depth and what its floor is made of. */
export function buildHatch(kit: Kit, parent: THREE.Object3D, room: { x: number; z: number; floor: THREE.Material }, glow: string): void {
  const { mat, add, box, rod, scene } = kit, W = HATCH / 2, L = HATCH - 0.014, T = 0.045, { x: px, z: pz } = parent.position;
  const under = mat('#5a4333'), dark = mat('#17110e'), iron = mat('#8d9290', { roughness: 0.4, metalness: 0.45 });
  const lid = new THREE.Group(); lid.position.set(0, -0.001, -W + 0.007); lid.userData.part = 'hatch'; parent.add(lid);
  const slab = new THREE.BoxGeometry(L, T, L), uv = slab.attributes.uv!, at = slab.attributes.position!;
  for (let i = 8; i < 12; i++) uv.setXY(i, (px + at.getX(i)) / (room.x * 2) + 0.5, 0.5 - (pz + at.getZ(i)) / (room.z * 2));     // the boards of the floor carry on over the top face
  const grain = grained(slab).attributes.grain!; for (let i = 0; i < grain.count; i++) grain.setXYZW(i, grain.getX(i) + px, grain.getY(i) - pz, 0, 0);      // and nothing gives its edges away
  const board = new THREE.Mesh(slab, [under, under, room.floor, under, under, under]); board.position.set(0, -T / 2, W - 0.007); board.receiveShadow = board.castShadow = true; lid.add(board);
  for (const z of [0.2, W - 0.007, HATCH - 0.22]) box(lid, L - 0.1, 0.03, 0.09, dark, 0, -T - 0.014, z);                    // battens underneath, for when it is up
  box(lid, 0.1, 0.004, 0.018, dark, 0.02, 0.001, HATCH - 0.09).castShadow = false;                                          // room for two fingers
  // The joint: black all round, and light in it on the side you come from
  const seam = (w: number, d: number, x: number, z: number, m: THREE.Material) => { const o = box(parent, w, 0.01, d, m, x, -0.012, z); o.castShadow = false; };
  for (const s of [-1, 1]) { seam(0.03, HATCH, s * W, 0, dark); seam(HATCH, 0.03, 0, s * W, dark); }
  const thread = kit.glow({ color: '#0a0808', emissive: glow, emissiveIntensity: 0.55 });
  const crack = box(parent, HATCH * 0.55, 0.012, 0.012, thread, -HATCH * 0.12, -0.007, W - 0.004); crack.castShadow = false;

  // What is under it. Nobody sees this until the lid is up
  const DEEP = 2.3, shaft = new THREE.Group(); shaft.position.set(px, 0, pz); shaft.visible = false; shaft.userData.part = 'shaft'; scene.add(shaft);
  const fade = kit.texture(8, 256, (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#0b0a0a'); f.addColorStop(0.55, '#4a4a4a'); f.addColorStop(1, '#ffffff'); g.fillStyle = f; g.fillRect(0, 0, w, h); });
  const side = kit.glow({ color: '#4a382c', emissive: glow, emissiveMap: fade, emissiveIntensity: 0.85, roughness: 0.9 });
  for (const [x, z, ry] of [[0, -W, 0], [0, W, Math.PI], [-W, 0, Math.PI / 2], [W, 0, -Math.PI / 2]] as const) add(shaft, new THREE.PlaneGeometry(HATCH, DEEP), side, x, -DEEP / 2, z, ry).castShadow = false;
  const foot = add(shaft, new THREE.PlaneGeometry(HATCH, HATCH), kit.glow({ color: '#3a2c24', emissive: glow, emissiveIntensity: 1.1 }), 0, -DEEP, 0); foot.rotation.x = -Math.PI / 2; foot.castShadow = false;
  for (const s of [-1, 1]) rod(shaft, [s * 0.22, -0.02, -W + 0.09], [s * 0.22, -DEEP, -W + 0.09], 0.022, iron);
  for (let y = -0.16; y > -DEEP; y -= 0.27) rod(shaft, [-0.22, y, -W + 0.09], [0.22, y, -W + 0.09], 0.018, iron);
  parent.userData.way = { kind: 'hatch', open: (k: number) => { lid.rotation.x = -1.92 * k; shaft.visible = k > 0; crack.visible = k === 0; } };
}

/** A straight ladder against the wall, up to a square hole in a ceiling `h` high. Stands at z = 0 and faces +z. */
export function buildLadder(kit: Kit, parent: THREE.Object3D, h: number): void {
  const { mat, box, rod } = kit, iron = mat('#6d777a', { roughness: 0.45, metalness: 0.35 }), worn = mat('#b9b39c', { roughness: 0.4, metalness: 0.3 });
  const light = kit.glow({ color: '#ffe2b0', emissive: '#ffd79a', emissiveIntensity: 0.9 });
  box(parent, 0.8, 0.02, 0.72, light, 0, h - 0.012, 0.36).castShadow = false;
  for (const s of [-1, 1]) { box(parent, 0.88, 0.07, 0.06, iron, 0, h - 0.035, 0.36 + s * 0.38); box(parent, 0.06, 0.07, 0.8, iron, s * 0.42, h - 0.035, 0.36); }
  for (const s of [-1, 1]) { rod(parent, [s * 0.24, 0, 0.2], [s * 0.24, h - 0.02, 0.2], 0.026, iron); for (const y of [0.35, 1.3, 2.25]) box(parent, 0.04, 0.05, 0.2, iron, s * 0.24, y, 0.1); }
  for (let y = 0.28; y < h - 0.15; y += 0.29) rod(parent, [-0.24, y, 0.2], [0.24, y, 0.2], 0.019, worn);
  parent.userData.way = { kind: 'ladder', rise: h };
}
