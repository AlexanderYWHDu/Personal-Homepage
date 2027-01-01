// Cel: a light box stood on end, with a clear sheet clipped to the front of it. The face is on the sheet, and there are plenty of sheets.
import * as THREE from 'three';
import { buildChassis } from './chassis.ts';
import type { Draw, Kit, P3 } from './kit.ts';
import type { Mood } from './types.ts';

/** How a face is put together: eyelid 0…1, pupil offset, brow angle and height, mouth, and whether it is crying. */
interface Look { lid: number; at: number; brow: number; up: number; mouth: 'line' | 'o' | 'grin' | 'cat'; tear?: true; closed?: true }
const FACES: Look[] = [
  { lid: 0, at: 0, brow: 0, up: 0, mouth: 'line' }, { lid: -0.2, at: 0, brow: -0.2, up: 14, mouth: 'o' }, { lid: 0.1, at: 0, brow: -0.1, up: 6, mouth: 'grin' },
  { lid: 0.25, at: 10, brow: 0.35, up: -4, mouth: 'cat' }, { lid: 0, at: 0, brow: -0.35, up: 4, mouth: 'grin', closed: true, tear: true },
];

const drawFace = ({ lid, at, brow, up, mouth, tear, closed }: Look): Draw => (g, w, h) => {
  g.fillStyle = '#fff3d6'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
  g.fillStyle = '#ffd9b0'; g.beginPath(); g.ellipse(128, 118, 92, 86, 0, 0, 6.3); g.fill();
  g.fillStyle = '#3d6fb0'; g.beginPath(); g.moveTo(26, 126); g.bezierCurveTo(20, 10, 236, 10, 230, 126); g.lineTo(196, 74); g.lineTo(176, 92); g.lineTo(150, 58); g.lineTo(122, 90); g.lineTo(98, 60); g.lineTo(66, 98); g.closePath(); g.fill(); g.strokeStyle = '#1c2540'; g.lineWidth = 6; g.stroke();
  for (const s of [-1, 1]) {
    const x = 128 + s * 42; g.lineWidth = 8; g.beginPath();
    if (closed) { g.arc(x, 138, 21, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } else {
      g.fillStyle = '#fffdf4'; g.beginPath(); g.ellipse(x, 130, 24, 31, 0, 0, 6.3); g.fill(); g.lineWidth = 5; g.stroke();
      g.fillStyle = '#d2622c'; g.beginPath(); g.ellipse(x + at, 134, 16, 23, 0, 0, 6.3); g.fill(); g.fillStyle = '#2a1512'; g.beginPath(); g.ellipse(x + at, 136, 8, 13, 0, 0, 6.3); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + at - 6, 123, 7, 0, 6.3); g.fill();
      if (lid > 0) { g.fillStyle = '#ffd9b0'; g.fillRect(x - 30, 94, 60, 5 + lid * 62); } g.lineWidth = 9; g.beginPath(); g.moveTo(x - 27, 106 + Math.max(0, lid) * 50); g.quadraticCurveTo(x, 92 + Math.max(0, lid) * 62, x + 27, 106 + Math.max(0, lid) * 50); g.stroke();
    }
    g.save(); g.translate(x, 82 - up); g.rotate(s * brow); g.lineWidth = 7; g.beginPath(); g.moveTo(-18, 0); g.lineTo(18, 0); g.stroke(); g.restore();
    if (tear) { g.fillStyle = '#7fc4ec'; g.beginPath(); g.ellipse(x + s * 6, 172, 9, 20, 0, 0, 6.3); g.fill(); }
  }
  g.fillStyle = '#b9352f'; g.lineWidth = 6; g.beginPath();
  if (mouth === 'line') { g.arc(128, 172, 16, 0.3, Math.PI - 0.3); g.stroke(); } else if (mouth === 'o') { g.ellipse(128, 184, 11, 16, 0, 0, 6.3); g.fill(); g.stroke(); }
  else if (mouth === 'grin') { g.arc(128, 170, 24, 0, Math.PI); g.closePath(); g.fill(); g.stroke(); } else { g.arc(118, 174, 10, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(138, 174, 10, 0, Math.PI); g.stroke(); }
  g.fillStyle = '#1c2540'; g.font = '700 17px Consolas, monospace'; g.fillText('CUT 07', 14, 244); for (const x of [96, 128, 160]) g.fillRect(x - 5, 5, 10, 7);
};

export function buildCel(kit: Kit, parent: THREE.Object3D): { update(t: number, mood: Mood): void } {
  const { mat, stuff, add, box, cyl, rod, ball, texture } = kit;
  const shell = stuff('painted', '#cf5f30', { roughness: 0.45, under: '#d8b48a', stain: '#5a2412', worn: 0.4, relief: 0.4 }), cream = stuff('painted', '#e2d3ae', { roughness: 0.55, under: '#8f7a58', worn: 0.4, relief: 0.4 }), black = stuff('iron', '#22201f', { roughness: 0.5, under: '#6f6558', stain: '#22201f', worn: 0.35, relief: 0.4 });
  const brass = stuff('brass', '#c39a4e'), steel = stuff('iron', '#a3a7a4', { roughness: 0.35, metalness: 0.45, under: '#6b655c', worn: 0.2, relief: 0.4 });
  const { body, beat } = buildChassis(kit, parent);
  const Y = 1.12;
  box(body, 0.78, 0.8, 0.17, shell, 0, Y, -0.03); box(body, 0.82, 0.06, 0.2, cream, 0, Y - 0.41, -0.03); box(body, 0.82, 0.05, 0.2, cream, 0, Y + 0.41, -0.03); box(body, 0.16, 0.14, 0.14, black, 0, 0.66, -0.03);
  const glow = kit.glow({ color: '#fff0c8', emissive: '#ffe2a0', emissiveIntensity: 0.7 });
  box(body, 0.7, 0.71, 0.02, glow, 0, Y, 0.06).castShadow = false;
  for (const x of [-0.3, 0.3]) { cyl(body, 0.035, 0.035, 0.04, x < 0 ? brass : black, x, Y - 0.41, 0.08, 18).rotation.x = Math.PI / 2; for (const y of [-0.3, 0, 0.3]) box(body, 0.012, 0.09, 0.012, black, Math.sign(x) * 0.395, Y + y, -0.03); }
  // Spare faces in a rack behind, sticking up over the top
  const spare = [mat('#f6e6bf', { roughness: 0.4 }), mat('#d9e3dc', { roughness: 0.4 }), mat('#f0d3b4', { roughness: 0.4 })];
  [[-0.17, 0.16], [0.02, -0.05], [0.2, -0.2]].forEach(([x, turn], i) => { const s = box(body, 0.42, 0.42, 0.008, spare[i]!, x!, Y + 0.34, -0.14 - i * 0.02); s.rotation.z = turn!; });
  box(body, 0.72, 0.05, 0.1, brass, 0, Y + 0.2, -0.17);

  const sheets = FACES.map((look) => {
    // alpha .5 with NoBlending = "keep this sharp" for the paint filter
    const s = add(body, new THREE.PlaneGeometry(0.62, 0.62), kit.glint({ transparent: true, opacity: 0.5, blending: THREE.NoBlending, map: texture(256, 256, drawFace(look)) }), 0, Y, 0.078);
    s.castShadow = false; return s;
  });
  for (const x of [-0.2, 0.2]) { box(body, 0.1, 0.06, 0.04, black, x, Y + 0.325, 0.09); for (const s of [-1, 1]) rod(body, [x + s * 0.03, Y + 0.35, 0.09], [x + s * 0.012, Y + 0.41, 0.1], 0.006, steel); }

  /** An arm that ends in a bulldog clip. */
  const arm = (side: number, hand: P3) => {
    const g = new THREE.Group(); g.position.set(side * 0.41, Y + 0.02, 0); body.add(g); const elbow: P3 = [side * 0.17, -0.17, 0.1];
    ball(g, 0.05, brass, 0, 0, 0); rod(g, [0, 0, 0], elbow, 0.024, steel); ball(g, 0.038, brass, ...elbow); rod(g, elbow, hand, 0.02, steel);
    const clip = new THREE.Group(); clip.position.set(...hand); g.add(clip); box(clip, 0.13, 0.075, 0.06, black, 0, 0.02, 0); box(clip, 0.13, 0.025, 0.02, black, 0, 0.065, 0.03).rotation.x = 0.4;
    for (const s of [-1, 1]) add(clip, new THREE.TorusGeometry(0.026, 0.006, 6, 20), steel, 0, -0.03, s * 0.03).rotation.y = Math.PI / 2;
    return { g, clip };
  };
  const right = arm(-1, [0.06, 0.05, 0.27]), left = arm(1, [0.02, 0.08, 0.26]);
  const next = add(left.clip, new THREE.PlaneGeometry(0.3, 0.3), mat('#f4e6c6', { roughness: 0.35, side: THREE.DoubleSide }), 0, 0.22, 0.01); next.rotation.z = 0.12; next.castShadow = false;

  return {
    update(t, { calm, talking }) {
      const k = calm ? 0 : 1, sway = beat(t * 0.9, calm), turn = t * 0.75;
      // A new face every line or so; at rest it keeps the calm one on. The old sheet is whipped up and out.
      const now = talking && k ? 1 + Math.floor(turn) % (FACES.length - 1) : talking ? 2 : 0, gone = talking && k ? turn % 1 : 1;
      sheets.forEach((s, i) => { s.visible = i === now; s.position.y = Y + (gone < 0.12 ? (1 - gone / 0.12) * 0.16 : 0); });
      right.g.rotation.x = -(talking && gone < 0.25 ? 0.5 : 0.05) * k; right.g.rotation.z = Math.sin(t * 1.7) * 0.06 * k; left.g.rotation.x = (talking ? Math.sin(t * 5) * 0.12 - 0.1 : Math.sin(t * 1.1) * 0.05) * k; left.clip.rotation.z = sway * 0.05;
      glow.emissiveIntensity = 0.7 + (talking ? 0.25 : 0);
    },
  };
}
