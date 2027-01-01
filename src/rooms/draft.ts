// Draft: a small drawing board on three legs, under a lamp with a square shade. One hand draws, the other takes it back.
import * as THREE from 'three';
import { buildChassis } from './chassis.ts';
import type { Kit, P3 } from './kit.ts';
import type { Mood } from './types.ts';

export function buildDraft(kit: Kit, parent: THREE.Object3D): { update(t: number, mood: Mood): void } {
  const { mat, stuff, add, box, cyl, rod, ball, texture } = kit;
  const steel = stuff('iron', '#5b81a0', { under: '#a5a9a6', stain: '#4a4038', worn: 0.45, metalness: 0.2 }), wood = stuff('wood', '#cdb48c', { under: '#8f8474', worn: 0.75 }), black = mat('#22201f', { roughness: 0.5 }), brass = stuff('brass', '#c39a4e', { worn: 0.6 });
  const enamel = { under: '#c9bfae', stain: '#6b3f24', worn: 0.4, metalness: 0.1, relief: 0.5 }, orange = stuff('iron', '#dd7a2f', enamel), graphite = stuff('iron', '#3a3d42'), pink = stuff('cloth', '#d99a95', { under: '#5f5a5c', worn: 0.6 });      // an eraser is as grey as what it has taken off
  const { body, beat } = buildChassis(kit, parent);

  // The board: always the same sheet, drawn on so often that it has gone grey
  const board = new THREE.Group(); board.position.set(0, 0.94, 0.02); board.rotation.x = -0.12; body.add(board);
  box(board, 0.66, 0.64, 0.05, wood, 0, 0, 0); box(board, 0.7, 0.045, 0.09, steel, 0, -0.33, 0.03);
  const page = add(board, new THREE.PlaneGeometry(0.56, 0.54), kit.print({ color: '#c9ccc6', map: texture(256, 256, (g, w, h) => {
    g.fillStyle = '#e9e5d6'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#a9adaa'; g.lineWidth = 9; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(30, 40 + i * 22); g.lineTo(226, 34 + i * 24); g.stroke(); }
    g.strokeStyle = '#4a5560'; g.lineWidth = 4; g.beginPath(); g.arc(104, 100, 44, 0, 6.3); g.stroke(); g.beginPath(); g.arc(104, 100, 14, 0, 6.3); g.stroke();
    g.beginPath(); g.moveTo(134, 134); g.lineTo(206, 212); g.stroke();
  }) }), 0, 0.015, 0.027);
  page.castShadow = false;
  for (const x of [-0.17, 0.17]) { box(board, 0.09, 0.05, 0.02, brass, x, 0.285, 0.035); box(board, 0.03, 0.07, 0.03, black, x, 0.32, 0.03); }
  box(body, 0.14, 0.12, 0.14, steel, 0, 0.6, 0);

  // The lamp: a jointed neck behind the board, and a square shade that opens towards whoever is there
  const top: P3 = [0, 1.52, -0.12];
  rod(body, [0, 0.66, -0.06], [0, 1.24, -0.22], 0.022, steel); ball(body, 0.036, brass, 0, 1.24, -0.22);
  rod(body, [-0.02, 1.24, -0.22], [-0.02, 1.52, -0.12], 0.012, steel); rod(body, [0.02, 1.24, -0.22], [0.02, 1.52, -0.12], 0.012, steel);
  const head = new THREE.Group(); head.position.set(...top); body.add(head);
  ball(head, 0.04, brass, 0, 0, 0);
  const shade = new THREE.CylinderGeometry(0.15, 0.36, 0.26, 4, 1, true); shade.rotateY(Math.PI / 4); shade.rotateX(-Math.PI / 2);   // wide end forward
  add(head, shade, stuff('iron', '#dd7a2f', { ...enamel, side: THREE.DoubleSide }), 0, 0.07, 0.13);
  box(head, 0.215, 0.215, 0.03, orange, 0, 0.07, 0.005); box(head, 0.09, 0.05, 0.06, black, 0, 0.2, 0);
  for (const s of [-1, 1]) { box(head, 0.53, 0.018, 0.018, brass, 0, 0.07 + s * 0.256, 0.262); box(head, 0.018, 0.53, 0.018, brass, s * 0.256, 0.07, 0.262); }
  const glow = kit.glow({ color: '#c98f4a', emissive: '#ffd27a', emissiveIntensity: 0.25, roughness: 0.6 });
  box(head, 0.3, 0.3, 0.012, glow, 0, 0.07, 0.06).castShadow = false;
  const lids: THREE.Object3D[] = [], iris = kit.glow({ color: '#2d5e86', emissive: '#3f86bd', emissiveIntensity: 0.4, roughness: 0.3 });
  for (const s of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(s * 0.105, 0.07, 0.19); head.add(eye); lids.push(eye);
    ball(eye, 0.094, mat('#fbf7ea', { roughness: 0.3 }), 0, 0, 0);
    ball(eye, 0.06, iris, -s * 0.008, 0, 0.05).castShadow = false; ball(eye, 0.036, black, -s * 0.01, 0, 0.082).castShadow = false;
    ball(eye, 0.009, kit.glint({ color: '#fff6dc' }), 0.014, 0.026, 0.11);
  }

  // A drafting arm of paired rods with a pencil, and a plain one with an eraser
  const arm = (side: number, hand: P3) => {
    const g = new THREE.Group(); g.position.set(side * 0.36, 1.12, 0.02); body.add(g);
    const elbow: P3 = [side * 0.16, -0.2, 0.16];
    ball(g, 0.044, brass, 0, 0, 0); ball(g, 0.036, brass, ...elbow);
    for (const off of side < 0 ? [-0.024, 0.024] : [0]) {          // two rods side by side keep whatever they hold upright
      rod(g, [0, off, 0], [elbow[0], elbow[1] + off, elbow[2]], off ? 0.012 : 0.02, steel);
      rod(g, [elbow[0], elbow[1] + off, elbow[2]], [hand[0], hand[1] + off, hand[2]], off ? 0.012 : 0.018, steel);
    }
    const grip = new THREE.Group(); grip.position.set(...hand); g.add(grip); box(grip, 0.06, 0.08, 0.035, black, 0, 0, 0);
    return { g, grip };
  };
  const right = arm(-1, [0.17, -0.12, 0.2]), left = arm(1, [-0.12, -0.27, 0.17]);
  rod(right.grip, [-0.06, 0.13, 0.05], [0.035, -0.05, -0.05], 0.016, orange); rod(right.grip, [0.035, -0.05, -0.05], [0.055, -0.088, -0.071], 0.015, wood, 0.003); ball(right.grip, 0.017, pink, -0.063, 0.136, 0.053);
  box(left.grip, 0.11, 0.07, 0.05, pink, -0.05, -0.02, -0.035, 0.1); box(left.grip, 0.05, 0.074, 0.054, steel, -0.01, -0.02, -0.03, 0.1);
  cyl(body, 0.03, 0.026, 0.1, graphite, 0.3, 0.7, 0.1, 14); for (const [x, r] of [[0.29, 0.15], [0.31, -0.2]] as const) rod(body, [x, 0.7, 0.1], [x + r * 0.2, 0.84, 0.1], 0.008, orange);

  return {
    update(t, { calm, talking }) {
      const k = calm ? 0 : 1, sway = beat(t * 0.6, calm);
      // Draws for a while, then rubs out half of it. Company makes it look up and hold the pencil in the air.
      const turn = (t * 0.22) % 1, drawing = turn < 0.6;
      const up = talking ? 1 : 0;
      head.rotation.set((talking ? 0.02 + Math.sin(t * 4.2) * 0.03 * k : 0.34), Math.sin(t * 0.5) * 0.12 * k, sway * 0.014);
      right.g.rotation.set(-0.22 * up, 0, !talking && drawing && !calm ? Math.sin(t * 3.1) * 0.1 : 0.02);
      left.g.rotation.set(talking ? -0.05 : 0, 0, !talking && !drawing ? Math.sin(t * 9) * 0.05 * k : talking ? Math.sin(t * 2.1) * 0.04 * k : 0);
      for (const eye of lids) eye.scale.y = k && t % 4.7 < 0.12 ? 0.12 : 1;
      glow.emissiveIntensity = talking ? 0.55 : 0.25;
    },
  };
}
