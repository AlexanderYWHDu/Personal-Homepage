// Twenty-Four: a film projector on three legs. The lens is the face, the iris inside it blinks, and the two reels stand
// up behind like ears. The lens is never lit: whatever is on the screen isn't coming from here.
import * as THREE from 'three';
import { grained } from './surface.ts';
import { buildChassis } from './chassis.ts';
import type { Kit } from './kit.ts';
import type { Mood } from './types.ts';

const BLADES = 8;

export function buildTwentyFour(kit: Kit, parent: THREE.Object3D): { update(t: number, mood: Mood): void } {
  const { mat, stuff, add, box, cyl, rod, ball } = kit;
  const black = stuff('iron', '#34343b', { roughness: 0.4, metalness: 0.3, under: '#8b8579', stain: '#1b1a1c', worn: 0.5, relief: 0.5 }), trim = stuff('iron', '#4a484f', { roughness: 0.5, under: '#8b8579', stain: '#1b1a1c', worn: 0.4, relief: 0.5 }), brass = stuff('brass', '#a88040', { roughness: 0.46 });
  const cream = stuff('painted', '#d9cca8', { under: '#7d776a', worn: 0.4, relief: 0.4 }), wine = stuff('painted', '#8a2b3a', { roughness: 0.5, under: '#b08050', worn: 0.4, relief: 0.4 }), film = mat('#1b1517', { roughness: 0.25 });
  const { body, beat } = buildChassis(kit, parent);
  /** A cylinder lying along z. */
  const barrel = (p: THREE.Object3D, r0: number, r1: number, len: number, m: THREE.Material, z: number) => {
    const o = cyl(p, r1, r0, len, m, 0, 0, z, 40); o.rotation.x = Math.PI / 2; return o;
  };

  // A round waist, so that the head can turn on it
  cyl(body, 0.24, 0.28, 0.12, black, 0, 0.62, 0, 36); cyl(body, 0.255, 0.255, 0.03, brass, 0, 0.69, 0, 36);
  cyl(body, 0.11, 0.15, 0.16, trim, 0, 0.78, 0); cyl(body, 0.13, 0.13, 0.03, brass, 0, 0.87, 0);

  const head = new THREE.Group(); head.position.set(0, 1.08, 0); body.add(head);
  box(head, 0.42, 0.38, 0.52, black, 0, 0, -0.06);
  for (const y of [-0.18, 0.18]) box(head, 0.45, 0.03, 0.55, brass, 0, y, -0.06);
  for (const s of [-1, 1]) {                                      // vents and a side door
    for (let i = 0; i < 5; i++) box(head, 0.012, 0.018, 0.16, trim, s * 0.214, 0.09 - i * 0.04, -0.18);
    box(head, 0.014, 0.24, 0.17, trim, s * 0.213, 0, 0.07); ball(head, 0.016, brass, s * 0.224, 0, 0.0);
  }
  const face = new THREE.Group(); face.position.set(0, 0, 0.2); head.add(face);
  barrel(face, 0.175, 0.165, 0.09, trim, 0.045); barrel(face, 0.145, 0.145, 0.16, black, 0.16); barrel(face, 0.155, 0.17, 0.08, brass, 0.27);
  const glass = new THREE.Mesh(grained(new THREE.CircleGeometry(0.142, 40)), mat('#24414c', { roughness: 0.12 })); glass.position.z = 0.312; face.add(glass);
  const pupil = new THREE.Mesh(grained(new THREE.CircleGeometry(0.06, 32)), mat('#0b1114', { roughness: 0.1 })); pupil.position.z = 0.314; face.add(pupil);
  // The iris: blades hinged at the rim that swing over the middle
  const cut = new THREE.Shape();
  cut.moveTo(0, 0.035); cut.quadraticCurveTo(-0.09, 0.05, -0.165, 0); cut.quadraticCurveTo(-0.09, -0.035, 0, -0.03); cut.closePath();
  const blade = grained(new THREE.ShapeGeometry(cut, 10)), steel = stuff('iron', '#8a8b8c', { roughness: 0.4, metalness: 0.4, worn: 0.2, relief: 0.3, side: THREE.DoubleSide });
  const blades = Array.from({ length: BLADES }, (_, i) => {
    const a = i / BLADES * Math.PI * 2, hinge = new THREE.Group();
    hinge.position.set(Math.cos(a) * 0.142, Math.sin(a) * 0.142, 0.318 + i * 0.0008); hinge.rotation.z = a; face.add(hinge);
    const m = new THREE.Mesh(blade, steel); hinge.add(m); return m;
  });
  const rim = add(face, new THREE.TorusGeometry(0.152, 0.021, 12, 48), brass, 0, 0, 0.32); rim.castShadow = false;
  ball(face, 0.015, kit.glint({ color: '#f3f0df' }), 0.055, 0.06, 0.325).castShadow = false;

  const reel = (side: number) => {
    const g = new THREE.Group(); g.position.set(side * 0.235, 0.47, -0.16); g.rotation.y = side * 0.14; head.add(g);
    rod(head, [side * 0.12, 0.18, -0.16], [side * 0.235, 0.47, -0.16], 0.022, brass);
    const spin = new THREE.Group(); g.add(spin);
    const plate = new THREE.Shape(); plate.absarc(0, 0, 0.225, 0, Math.PI * 2, false);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + 0.3, hole = new THREE.Path(); hole.absarc(Math.cos(a) * 0.132, Math.sin(a) * 0.132, 0.05, 0, Math.PI * 2, true); plate.holes.push(hole);
    }
    const sides = new THREE.ExtrudeGeometry(plate, { depth: 0.012, bevelEnabled: false, curveSegments: 20 });
    add(spin, sides, side < 0 ? cream : brass, 0, 0, 0.028); add(spin, sides.clone(), side < 0 ? cream : brass, 0, 0, -0.04);
    barrel(spin, side < 0 ? 0.2 : 0.14, side < 0 ? 0.2 : 0.14, 0.05, film, 0); barrel(spin, 0.04, 0.04, 0.12, wine, 0);
    for (const z of [0.036, -0.036]) add(spin, new THREE.TorusGeometry(0.225, 0.011, 8, 44), brass, 0, 0, z);
    return spin;
  };
  const reels = [reel(-1), reel(1)];

  // Two thin arms; one carries an usher's torch
  const arm = (side: number, elbow: [number, number, number], hand: [number, number, number]) => {
    const g = new THREE.Group(); g.position.set(side * 0.26, 0.66, 0.04); body.add(g);
    ball(g, 0.04, brass, 0, 0, 0); rod(g, [0, 0, 0], elbow, 0.018, black); ball(g, 0.03, brass, ...elbow);
    rod(g, elbow, hand, 0.016, black); ball(g, 0.04, cream, ...hand);
    return g;
  };
  arm(-1, [-0.15, -0.09, -0.02], [-0.06, -0.06, 0.2]);
  const guide = arm(1, [0.17, -0.07, 0.06], [0.16, -0.05, 0.3]);
  const torch = new THREE.Group(); torch.position.set(0.16, -0.05, 0.32); torch.rotation.x = 0.55; guide.add(torch);
  barrel(torch, 0.026, 0.026, 0.18, wine, 0.03); barrel(torch, 0.028, 0.052, 0.07, brass, 0.15);
  const bulb = barrel(torch, 0.045, 0.045, 0.01, kit.glow({ color: '#ffe2a0', emissive: '#ffcf7a', emissiveIntensity: 1.6 }), 0.187); bulb.castShadow = false;

  let turned = 0, spun = 0, last = 0;
  return {
    update(t, { calm, talking }) {
      const k = calm ? 0 : 1, sway = beat(t * 0.5, calm), dt = Math.min(0.1, Math.max(0, t - last)); last = t;
      // Watches the window until spoken to, then turns to you
      turned += ((talking ? 1 : 0) - turned) * (1 - Math.exp(-dt * 4)) * k;
      spun += dt * turned * 1.6 * k;
      head.rotation.set(0.02 + sway * 0.008, 0.42 - turned * 0.62 + Math.sin(t * 0.33) * 0.05 * k, 0);
      reels[0]!.rotation.z = -spun; reels[1]!.rotation.z = -spun * 1.35;
      const blink = k && t % 6.1 < 0.22 ? Math.sin((t % 6.1) / 0.22 * Math.PI) : 0, open = 1.2 + turned * 0.12;
      for (const b of blades) b.rotation.z = open * (1 - blink);
      guide.rotation.x = Math.sin(t * 0.7) * 0.05 * k;
    },
  };
}
