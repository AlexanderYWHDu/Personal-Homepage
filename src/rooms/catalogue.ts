// Index: an oak card cabinet on three legs. Its head is a drawer's label frame with a pair of eyes that read whatever
// is in front of them, left to right; its hands are two rubber stamps.
import * as THREE from 'three';
import { buildChassis } from './chassis.ts';
import type { Kit } from './kit.ts';
import type { Mood } from './types.ts';

const COLUMNS = 3, ROWS = 4, W = 0.21, H = 0.145, FRONT = 0.21;

export function buildCatalogue(kit: Kit, parent: THREE.Object3D): { update(t: number, mood: Mood): void } {
  const { mat, stuff, add, box, cyl, rod, ball } = kit;
  const oak = stuff('wood', '#a9713c', { worn: 0.6, under: '#cf9d62' }), face = stuff('wood', '#bf8649', { worn: 0.8, under: '#dcae74' }), dark = stuff('wood', '#4a2f20', { worn: 0.6 }), black = stuff('iron', '#22201f', { roughness: 0.5, under: '#6f6558', stain: '#22201f', relief: 0.4 });
  const brass = stuff('brass', '#c39a4e', { roughness: 0.35 }), card = stuff('plain', '#efe5c8', { roughness: 0.8 }), rubber = stuff('plain', '#7c2c35', { roughness: 0.6 });
  const { body, beat } = buildChassis(kit, parent);

  // The cabinet, a little proud at the top and bottom like a proper piece of furniture
  const wide = COLUMNS * W + 0.05, tall = ROWS * H + 0.04, low = 0.6;
  box(body, wide, tall, 0.4, oak, 0, low + tall / 2, 0);
  box(body, wide + 0.06, 0.045, 0.47, dark, 0, low, 0.01); box(body, wide + 0.06, 0.045, 0.47, dark, 0, low + tall, 0.01);
  const drawers = Array.from({ length: COLUMNS * ROWS }, (_, i) => {
    const g = new THREE.Group();
    g.position.set((i % COLUMNS - 1) * W, low + 0.02 + (ROWS - 0.5 - Math.floor(i / COLUMNS)) * H, FRONT); body.add(g);
    box(g, W - 0.02, H - 0.02, 0.03, face, 0, 0, 0);
    box(g, 0.1, 0.042, 0.012, brass, 0, 0.022, 0.018); box(g, 0.082, 0.028, 0.014, card, 0, 0.022, 0.02);
    ball(g, 0.014, brass, 0, -0.034, 0.028);
    return g;
  });
  const busy = drawers[4]!;                                      // the one that slides while it talks
  box(busy, W - 0.05, H - 0.05, 0.3, oak, 0, -0.01, -0.16);
  for (let i = 0; i < 9; i++) box(busy, W - 0.075, 0.06, 0.006, card, 0, 0.04 + (i % 3) * 0.006, -0.04 - i * 0.028).rotation.x = -0.12;
  // Ink pads on top
  for (const [x, m] of [[-0.2, rubber], [0.2, mat('#2c4a72')]] as const) { box(body, 0.16, 0.03, 0.13, black, x, low + tall + 0.035, 0.06); box(body, 0.13, 0.012, 0.1, m, x, low + tall + 0.052, 0.06); }

  // The head: a label frame, a card, and the eyes reading along it
  const top = low + tall;
  rod(body, [0, top, -0.06], [0, top + 0.2, -0.02], 0.026, brass);
  const head = new THREE.Group(); head.position.set(0, top + 0.37, 0); body.add(head);
  box(head, 0.62, 0.32, 0.07, brass, 0, 0, 0); box(head, 0.54, 0.24, 0.02, card, 0, 0, 0.032);
  for (const x of [-0.27, 0.27]) for (const y of [-0.12, 0.12]) ball(head, 0.02, brass, x * 1.07, y * 1.12, 0.036);
  for (const y of [-0.075, 0.075]) box(head, 0.5, 0.006, 0.006, mat('#9db0b4'), 0, y, 0.044);   // ruled lines
  box(head, 0.2, 0.05, 0.07, brass, 0, -0.19, 0.03); box(head, 0.15, 0.03, 0.04, dark, 0, -0.205, 0.045);          // the pull, for a chin
  const eyes = new THREE.Group(); eyes.position.z = 0.04; head.add(eyes);
  const iris = kit.glow({ color: '#234f86', emissive: '#2f74b8', emissiveIntensity: 0.5, roughness: 0.3 });
  const lids: THREE.Object3D[] = [];
  for (const x of [-0.085, 0.085]) {
    const eye = new THREE.Group(); eye.position.x = x; eyes.add(eye); lids.push(eye);
    ball(eye, 0.064, mat('#fbf5e2', { roughness: 0.3 }), 0, 0, 0);
    ball(eye, 0.042, iris, 0.006, -0.004, 0.032).castShadow = false; ball(eye, 0.025, black, 0.008, -0.005, 0.054).castShadow = false;
    ball(eye, 0.008, kit.glint({ color: '#fff6dc' }), 0.018, 0.014, 0.074);
  }

  // Two stamps, one round and one square
  const arm = (side: number) => {
    const g = new THREE.Group(); g.position.set(side * (wide / 2 + 0.01), low + tall * 0.72, 0.05); body.add(g);
    ball(g, 0.045, brass, 0, 0, 0);
    rod(g, [0, 0, 0], [side * 0.17, -0.12, 0.1], 0.021, black); ball(g, 0.034, brass, side * 0.17, -0.12, 0.1);
    rod(g, [side * 0.17, -0.12, 0.1], [side * 0.17, 0.02, 0.32], 0.019, black);
    const hand = new THREE.Group(); hand.position.set(side * 0.17, 0.03, 0.34); g.add(hand);
    cyl(hand, 0.028, 0.022, 0.13, dark, 0, 0.05, 0, 16); ball(hand, 0.04, dark, 0, 0.13, 0);
    if (side < 0) { cyl(hand, 0.07, 0.075, 0.045, brass, 0, -0.035, 0); cyl(hand, 0.07, 0.07, 0.02, rubber, 0, -0.065, 0); }
    else { box(hand, 0.13, 0.045, 0.13, brass, 0, -0.035, 0); box(hand, 0.12, 0.02, 0.12, rubber, 0, -0.065, 0); }
    return g;
  };
  const left = arm(-1), right = arm(1);

  return {
    update(t, { calm, talking }) {
      const k = calm ? 0 : 1, sway = beat(t * 0.7, calm);
      const line = (t * (talking ? 0.55 : 0.28)) % 1;              // reads across, then flies back for the next line
      const across = line < 0.88 ? line / 0.88 : 1 - (line - 0.88) / 0.12;
      eyes.position.x = (across - 0.5) * 0.2 * k;
      for (const eye of lids) eye.scale.y = k && t % 5.3 < 0.12 ? 0.12 : 1;
      head.rotation.set(-0.05 + (talking ? Math.sin(t * 5) * 0.025 * k : 0), (across - 0.5) * 0.16 * k, sway * 0.012);
      iris.emissiveIntensity = talking ? 0.95 : 0.5;
      busy.position.z = FRONT + (talking ? (0.5 - 0.5 * Math.cos(t * 2.4)) * 0.2 * k : 0);
      const press = (phase: number) => Math.max(0, Math.sin(t * 3.2 + phase)) ** 6 * k;
      left.rotation.x = (talking ? press(0) * 0.5 : Math.sin(t * 0.8) * 0.03 * k);
      right.rotation.x = (talking ? press(Math.PI) * 0.5 : Math.sin(t * 0.8 + 1) * 0.03 * k);
    },
  };
}
