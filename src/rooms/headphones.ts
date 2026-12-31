// The headphones: standing on their cups, the cable wound a few times and plugged into nothing.
import * as THREE from 'three';
import type { Kit, P3 } from './kit.ts';

/** One unit tall, standing on y = 0. The band goes from side to side. Hung up somewhere, they have no use for a coil: whoever hangs them lays the cable. */
export function buildHeadphones(kit: Kit, parent: THREE.Object3D, coiled: unknown = true): { update(t: number, calm: boolean): void } {
  const { mat, add, cyl, rod, ball } = kit, g = new THREE.Group(); parent.add(g);
  const black = mat('#26232b', { roughness: 0.45, worn: 0.6, under: '#7d7886' }), soft = mat('#8d8599', { roughness: 0.95 }), steel = mat('#a9a6b2', { roughness: 0.3, metalness: 0.5, worn: 0.75, under: '#e6e4ea', stain: '#2f2b33' }), cloth = mat('#5f5670', { roughness: 1 }), gold = mat('#d1a95a', { roughness: 0.3, metalness: 0.5 });
  const R = 0.36, MID = 0.62;
  const arc = (r: number, thick: number, m: THREE.Material, from: number, flat: number, y = MID) => { const o = add(g, new THREE.TorusGeometry(r, thick, 14, 48, Math.PI - from * 2), m, 0, y, 0); o.rotation.z = from; o.scale.z = flat; return o; };
  arc(R, 0.02, steel, -0.12, 2.1); arc(R - 0.018, 0.038, soft, 0.5, 2.0);
  for (const s of [-1, 1]) {
    rod(g, [s * R, MID + 0.02, 0], [s * (R + 0.012), 0.42, 0], 0.017, steel);
    for (const z of [-1, 1]) rod(g, [s * (R + 0.012), 0.43, 0], [s * (R + 0.004), 0.25, z * 0.17], 0.014, steel);
    const cup = new THREE.Group(); cup.userData.part = 'cup'; cup.position.set(s * (R - 0.005), 0.22, 0); cup.rotation.set(0, 0, -s * 0.07); g.add(cup);
    const disc = (r: number, r2: number, w: number, m: THREE.Material, x: number) => { const o = cyl(cup, r, r2, w, m, s * x, 0, 0, 40); o.rotation.z = -s * Math.PI / 2; o.scale.x = 1.13; return o; };
    disc(0.17, 0.19, 0.075, black, 0.045); disc(0.13, 0.15, 0.014, steel, 0.088); disc(0.065, 0.065, 0.01, cloth, 0.094);
    const cushion = add(cup, new THREE.TorusGeometry(0.135, 0.056, 14, 40), soft, -s * 0.035, 0, 0); cushion.rotation.y = Math.PI / 2; cushion.scale.y = 1.13; disc(0.1, 0.1, 0.02, cloth, -0.005);
  }
  if (coiled === false) return { update() {} };
  // The cable leaves the left cup, goes round itself, and ends in the air
  const start: P3 = [-0.37, 0.03, 0.04], coil = new THREE.CatmullRomCurve3([new THREE.Vector3(...start), new THREE.Vector3(-0.3, 0.014, 0.18), ...Array.from({ length: 50 }, (_, i) => { const a = 2.6 - i / 49 * Math.PI * 7, r = 0.13 + Math.sin(i * 0.9) * 0.008; return new THREE.Vector3(-0.06 + Math.cos(a) * r * 1.3, 0.014 + i / 49 * 0.045, 0.27 + Math.sin(a) * r); }), new THREE.Vector3(0.16, 0.05, 0.38), new THREE.Vector3(0.27, 0.02, 0.4)]);
  add(g, new THREE.TubeGeometry(coil, 260, 0.0115, 7), black, 0, 0, 0);
  const plug = new THREE.Group(); plug.userData.part = 'plug'; plug.position.set(0.27, 0.02, 0.4); plug.rotation.y = 0.15; g.add(plug);
  rod(plug, [0, 0, 0], [0.075, 0, 0], 0.02, black); rod(plug, [0.075, 0, 0], [0.145, 0, 0], 0.0115, gold); ball(plug, 0.012, gold, 0.148, 0, 0);
  return { update() {} };
}
