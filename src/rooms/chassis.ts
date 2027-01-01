// The tripod every keeper on the island stands on. Whatever they do for a living goes on `body`.
import * as THREE from 'three';
import type { Kit, P3 } from './kit.ts';

export interface Chassis { body: THREE.Group; beat(t: number, calm: boolean): number }

export function buildChassis(kit: Kit, parent: THREE.Object3D): Chassis {
  const { mat, stuff, rod, ball, cyl } = kit;
  const black = stuff('iron', '#22201f', { roughness: 0.5, under: '#6f6558', stain: '#22201f', worn: 0.35, relief: 0.4 }), brass = stuff('brass', '#b58a45'), cream = mat('#e2d6b4', { foot: 0.05 });
  for (const a of [0.55, Math.PI - 0.55, -Math.PI / 2]) {
    const at = (r: number, y: number): P3 => [Math.cos(a) * r, y, Math.sin(a) * r];
    rod(parent, at(0.24, 0.6), at(0.5, 0.72), 0.04, black);
    rod(parent, at(0.5, 0.72), at(0.6, 0.06), 0.034, black, 0.022);
    ball(parent, 0.058, brass, ...at(0.5, 0.72));
    cyl(parent, 0.045, 0.075, 0.07, cream, ...at(0.6, 0.035));
  }
  const body = new THREE.Group(); parent.add(body);
  return {
    body,
    /** Legs stay planted while the body keeps time, slightly behind the beat. Returns the sway, −1.35…1.35. */
    beat(t, calm) {
      const k = calm ? 0 : 1, b = t * 2.6, swung = (Math.sin(b) + 0.35 * Math.sin(b * 2 + 0.6)) * k;
      body.position.y = swung * 0.014; body.rotation.z = Math.sin(b / 2) * 0.022 * k;
      return swung;
    },
  };
}
