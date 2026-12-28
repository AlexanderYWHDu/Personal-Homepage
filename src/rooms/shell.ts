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
