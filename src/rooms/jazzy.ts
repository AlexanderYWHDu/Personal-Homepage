// Jazzy: a snare drum on three legs, with a gramophone flower for a head and one eye in the middle of it.
import * as THREE from 'three';
import { buildChassis } from './chassis.ts';
import type { Kit } from './kit.ts';
import type { Mood } from './types.ts';

export function buildJazzy(kit: Kit, parent: THREE.Object3D): { update(t: number, mood: Mood): void } {
  const { mat, stuff, add, box, cyl, rod, ball } = kit;
  const wine = stuff('painted', '#7d2436', { roughness: 0.42, under: '#a9714a', stain: '#4a1420', worn: 0.3, relief: 0.4 }), cream = mat('#e2d6b4'), black = stuff('iron', '#22201f', { roughness: 0.5, under: '#6f6558', stain: '#22201f', worn: 0.35, relief: 0.4 });
  const brass = stuff('brass', '#b58a45');
  const { body, beat } = buildChassis(kit, parent);

  cyl(body, 0.36, 0.36, 0.26, wine, 0, 0.7, 0, 48);
  for (const y of [0.58, 0.82]) {
    const hoop = add(body, new THREE.TorusGeometry(0.365, 0.02, 10, 56), brass, 0, y, 0); hoop.rotation.x = Math.PI / 2;
  }
  cyl(body, 0.35, 0.35, 0.02, cream, 0, 0.83, 0, 48);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.283 + 0.2; box(body, 0.03, 0.15, 0.03, brass, Math.cos(a) * 0.372, 0.7, Math.sin(a) * 0.372, -a);
  }
  const disc = new THREE.Group(); disc.position.set(0, 0.85, 0.02); body.add(disc);
  cyl(disc, 0.27, 0.27, 0.012, mat('#15171a', { roughness: 0.3 }), 0, 0, 0, 48);
  cyl(disc, 0.085, 0.085, 0.016, mat('#d89a3a'), 0, 0, 0); box(disc, 0.04, 0.018, 0.03, wine, 0.05, 0, 0);
  const neck = new THREE.CatmullRomCurve3([[0.0, 0.8, -0.27], [0.0, 1.05, -0.36], [0.0, 1.27, -0.36], [0.0, 1.36, -0.22]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  add(body, new THREE.TubeGeometry(neck, 24, 0.034, 12), brass, 0, 0, 0);

  const head = new THREE.Group(); head.position.set(0, 1.36, -0.22); body.add(head);
  const horn = (scale: number) => {
    const g = new THREE.LatheGeometry([[0.034, 0], [0.042, 0.12], [0.07, 0.22], [0.13, 0.3], [0.22, 0.355], [0.33, 0.385], [0.36, 0.375]]
      .map(([r, y]) => new THREE.Vector2(r! * scale, y)), 72);
    const p = g.attributes.position!;                            // eight soft petals
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), f = 1 + 0.09 * Math.max(0, (r - 0.1) / 0.26) * Math.cos(8 * Math.atan2(z, x));
      p.setX(i, x * f); p.setZ(i, z * f);
    }
    g.computeVertexNormals(); return g;
  };
  const bell = add(head, horn(1), stuff('iron', '#c89643', { roughness: 0.38, metalness: 0.45, side: THREE.DoubleSide, under: '#8a6a35', stain: '#6b5a2c', worn: 0.4, relief: 0.4 }), 0, 0, 0);
  const lining = add(head, horn(0.97), stuff('iron', '#a5364a', { roughness: 0.6, metalness: 0, side: THREE.DoubleSide, under: '#c47a5c', stain: '#6a2030', worn: 0.35, relief: 0.4 }), 0, 0, 0.008);
  bell.rotation.x = lining.rotation.x = Math.PI / 2; lining.castShadow = false;
  const eye = new THREE.Group(); eye.position.set(0, 0, 0.33); head.add(eye);
  ball(eye, 0.115, mat('#f0e6c8', { roughness: 0.3 }), 0, 0, 0);
  const look = new THREE.Group(); eye.add(look);
  const irisMat = kit.glow({ color: '#1d6f73', emissive: '#1d8f8a', emissiveIntensity: 0.6, roughness: 0.3 });
  const cap = (r: number, th: number, m: THREE.Material) => { const c = add(look, new THREE.SphereGeometry(r, 28, 10, 0, 6.2832, 0, th), m, 0, 0, 0); c.rotation.x = Math.PI / 2; c.castShadow = false; };
  cap(0.118, 0.62, irisMat); cap(0.121, 0.3, black);
  ball(look, 0.014, kit.glint({ color: '#fff6dc' }), 0.035, 0.04, 0.112);
  const lid = add(eye, new THREE.SphereGeometry(0.127, 28, 12, 0, 6.2832, 0, Math.PI / 2), brass, 0, 0, 0);

  const arm = (side: number) => {
    const g = new THREE.Group(); g.position.set(side * 0.37, 0.76, 0.06); body.add(g);
    ball(g, 0.045, brass, 0, 0, 0);
    rod(g, [0, 0, 0], [side * 0.17, 0.1, 0.1], 0.02, black); ball(g, 0.032, brass, side * 0.17, 0.1, 0.1);
    return g;
  };
  const armR = arm(1), armL = arm(-1);
  rod(armR, [0.17, 0.1, 0.1], [0.1, 0.3, 0.26], 0.018, black); ball(armR, 0.036, cream, 0.1, 0.3, 0.26);
  rod(armR, [0.12, 0.27, 0.23], [0.04, 0.38, 0.36], 0.014, wine);
  for (let i = -4; i <= 4; i++) rod(armR, [0.04, 0.38, 0.36], [-0.05 + i * 0.012, 0.5 + Math.abs(i) * -0.006, 0.45 + i * 0.012], 0.0045, cream);
  rod(armL, [-0.17, 0.1, 0.1], [-0.24, 0.32, 0.16], 0.018, black); ball(armL, 0.036, cream, -0.24, 0.32, 0.16);
  for (const [x, z] of [[-0.05, 0.02], [0, 0.05], [0.05, 0]] as const) rod(armL, [-0.24, 0.33, 0.16], [-0.24 + x, 0.42, 0.16 + z], 0.013, brass);

  return {
    update(t, { calm, talking }) {
      const k = calm ? 0 : 1, sway = beat(t, calm), b = t * 2.6;
      disc.rotation.y = -t * 2.2 * k;
      head.rotation.set(-0.06 + sway * 0.03 + (talking ? Math.sin(t * 7) * 0.035 * k : 0),
        Math.sin(t * 0.37) * 0.24 * k, Math.sin(t * 0.8) * 0.09 * k);
      look.rotation.set(-0.05, Math.sin(t * 0.6 + Math.sin(t * 0.23) * 2) * 0.28 * k, 0);
      irisMat.emissiveIntensity = talking ? 1.1 + Math.sin(t * 11) * 0.4 * k : 0.6;
      lid.rotation.x = t % 4.7 < 0.14 && k ? 1.35 : talking ? -0.75 : -0.45;     // blinks now and then
      armR.rotation.set(Math.sin(b) * 0.12 * k, Math.sin(b / 2) * 0.35 * k, 0);
      armL.rotation.set(0, 0, (talking ? Math.sin(t * 4) * 0.22 : Math.sin(t * 0.9) * 0.06) * k);
    },
  };
}
