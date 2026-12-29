// Four walls, a floor and a ceiling, and the door every room leaves by.
import * as THREE from 'three';
import type { Kit } from './kit.ts';

export interface ShellSpec {
  /** Half the width, half the depth, and the height. */
  x: number; z: number; h: number;
  wall: THREE.Material; floor: THREE.Material; ceiling: string; trim: THREE.Material;
  /** Window openings in the east wall. Across is measured from the middle of the wall, north to the left; up from the floor. */
  eastHoles?: THREE.Path[];
}

export function buildShell(kit: Kit, { x: X, z: Z, h: H, wall, floor, ceiling, trim, eastHoles = [] }: ShellSpec): void {
  const { scene, mat, box, plane } = kit;
  plane(X * 2, Z * 2, floor, [0, 0, 0], -Math.PI / 2, 0);
  plane(X * 2, Z * 2, mat(ceiling), [0, H, 0], Math.PI / 2, 0);
  plane(X * 2, H, wall, [0, H / 2, -Z], 0, 0);
  plane(X * 2, H, wall, [0, H / 2, Z], 0, Math.PI);
  plane(Z * 2, H, wall, [-X, H / 2, 0], 0, Math.PI / 2);

  const shape = new THREE.Shape([[-Z, 0], [Z, 0], [Z, H], [-Z, H]].map(([a, b]) => new THREE.Vector2(a, b)));
  shape.holes.push(...eastHoles);
  const geo = new THREE.ShapeGeometry(shape, 48);
  const uv = geo.attributes.uv!, pos = geo.attributes.position!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + Z) / (Z * 2), pos.getY(i) / H);
  const east = new THREE.Mesh(geo, wall);
  east.position.set(X, 0, 0); east.rotation.y = -Math.PI / 2; east.receiveShadow = true; scene.add(east);

  for (const y of [0.09, 2.2]) {        // skirting and picture rail
    box(scene, X * 2, y < 1 ? 0.18 : 0.05, 0.05, trim, 0, y, -Z + 0.03);
    box(scene, X * 2, y < 1 ? 0.18 : 0.05, 0.05, trim, 0, y, Z - 0.03);
    box(scene, 0.05, y < 1 ? 0.18 : 0.05, Z * 2, trim, -X + 0.03, y, 0);
  }
  for (const z of [-2.2, 0, 2.2]) box(scene, X * 2, 0.16, 0.2, trim, 0, H - 0.08, z);
}

/** A heavy door with a round pane and a raised sill, as on ships. */
export function buildDoor(kit: Kit, parent: THREE.Object3D, leaf: string, sill: THREE.Material): void {
  const { mat, add, box, cyl } = kit;
  const dark = mat('#2d2a2b'), brass = mat('#b58a45', { roughness: 0.4, metalness: 0.5 });
  box(parent, 1.12, 2.16, 0.08, dark, 0, 1.08, 0);
  box(parent, 0.98, 2.04, 0.1, mat(leaf), 0, 1.02, 0.03);
  const glass = new THREE.MeshStandardMaterial({ color: '#1b3a44', emissive: '#2a5a66', emissiveIntensity: 0.7, roughness: 0.3 });
  const port = cyl(parent, 0.2, 0.2, 0.04, glass, 0, 1.5, 0.08); port.rotation.x = Math.PI / 2;
  add(parent, new THREE.TorusGeometry(0.2, 0.03, 10, 32), brass, 0, 1.5, 0.1);
  add(parent, new THREE.SphereGeometry(0.05, 14, 10), brass, 0.38, 1.0, 0.13);
  box(parent, 1.12, 0.16, 0.16, sill, 0, 0.08, 0.04);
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

/** A square of floor that lifts: brass edges, two hinges, a ring let into it, and a line of light from below all round. */
export function buildHatch(kit: Kit, parent: THREE.Object3D, plank: THREE.Material, glow: string): void {
  const { mat, add, box, cyl } = kit, SIDE = 0.95, W = SIDE / 2;
  const brass = mat('#b58a45', { roughness: 0.4, metalness: 0.5 }), dark = mat('#1c1715');
  const g = new THREE.Group(); g.userData.part = 'hatch'; parent.add(g);
  const light = new THREE.MeshStandardMaterial({ color: '#0a0808', emissive: glow, emissiveIntensity: 1.6 });
  box(g, SIDE + 0.05, 0.006, SIDE + 0.05, light, 0, 0.004, 0).castShadow = false;
  box(g, SIDE - 0.02, 0.026, SIDE - 0.02, dark, 0, 0.014, 0);
  for (let i = 0; i < 4; i++) box(g, (SIDE - 0.1) / 4 - 0.012, 0.012, SIDE - 0.1, plank, (i - 1.5) * (SIDE - 0.1) / 4, 0.032, 0);
  for (const s of [-1, 1]) { box(g, SIDE - 0.02, 0.02, 0.045, brass, 0, 0.034, s * (W - 0.03)); box(g, 0.045, 0.02, SIDE - 0.02, brass, s * (W - 0.03), 0.034, 0); }
  for (const x of [-0.25, 0.25]) { box(g, 0.13, 0.014, 0.1, brass, x, 0.046, -W + 0.06); const pin = cyl(g, 0.014, 0.014, 0.14, brass, x, 0.05, -W + 0.015, 10); pin.rotation.z = Math.PI / 2; }
  cyl(g, 0.085, 0.085, 0.012, dark, 0, 0.036, 0.24, 28); add(g, new THREE.TorusGeometry(0.062, 0.012, 8, 28), brass, 0, 0.048, 0.24).rotation.x = Math.PI / 2 - 0.12;
}

/** A straight ladder against the wall, up to a square hole in a ceiling `h` high. Stands at z = 0 and faces +z. */
export function buildLadder(kit: Kit, parent: THREE.Object3D, h: number): void {
  const { mat, box, rod } = kit, iron = mat('#6d777a', { roughness: 0.45, metalness: 0.35 }), worn = mat('#b9b39c', { roughness: 0.4, metalness: 0.3 });
  const light = new THREE.MeshStandardMaterial({ color: '#ffe2b0', emissive: '#ffd79a', emissiveIntensity: 0.9 });
  box(parent, 0.8, 0.02, 0.72, light, 0, h - 0.012, 0.36).castShadow = false;
  for (const s of [-1, 1]) { box(parent, 0.88, 0.07, 0.06, iron, 0, h - 0.035, 0.36 + s * 0.38); box(parent, 0.06, 0.07, 0.8, iron, s * 0.42, h - 0.035, 0.36); }
  for (const s of [-1, 1]) { rod(parent, [s * 0.24, 0, 0.2], [s * 0.24, h - 0.02, 0.2], 0.026, iron); for (const y of [0.35, 1.3, 2.25]) box(parent, 0.04, 0.05, 0.2, iron, s * 0.24, y, 0.1); }
  for (let y = 0.28; y < h - 0.15; y += 0.29) rod(parent, [-0.24, y, 0.2], [0.24, y, 0.2], 0.019, worn);
}
