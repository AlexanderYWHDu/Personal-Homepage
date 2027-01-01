// A picture house too small for its own front, with a tin-roofed hall hiding behind it. The board has nothing on it.
import * as THREE from 'three';
import { blot, cos, PI, sin, type House, type Pt, type Yard } from './parts.ts';

const F = -1.1, S1 = 2.1, S2 = 2.45, S3 = 2.8;

export function screeningRoom(y: Yard): House {
  const { kit, R, heap: g, add, box, cyl, ball, rod, plate, bent, spot, wood, metal, stone, glow } = y, front = y.of('plaster', { under: '#9a7570', stain: '#2e1c1e', worn: 0.45, foot: 0.7 }), tin = y.of('iron', { under: '#6d4a38', stain: '#242e32', worn: 0.4, relief: 0.6 });
  const face = front('#84535a'), wine = front('#5f3a42'), cream = front('#cfc3a6'), dark = wood('#33302c'), black = wood('#14191a'), red = wood('#8a2434'), roof = tin('#465962');
  // The hall behind
  box(g, 2.9, 2.2, 2.0, roof, 0, 0.7, 0.2); const vault = add(g, new THREE.CylinderGeometry(1.5, 1.5, 2.15, 24, 1, false, PI / 2, PI), roof, 0, 1.8, 0.25); vault.rotation.x = PI / 2; vault.scale.z = 0.36;
  box(g, 0.75, 0.72, 0.7, roof, -0.95, 2.4, 0.1); box(g, 0.87, 0.07, 0.84, tin('#3a474a'), -0.95, 2.79, 0.1); box(g, 0.24, 0.24, 0.04, y.glass, -1.02, 2.62, -0.26); box(g, 0.34, 0.05, 0.08, cream, -1.02, 2.76, -0.27);
  // The front: steps, a bite out of one shoulder, two places where the plaster has let go
  const falls = [blot(-0.98, 1.96, 0.32, 0.25, R), blot(1.3, 1.74, 0.2, 0.2, R)], outline: Pt[] = [[-1.6, -0.45], [-0.6, -0.45], [-0.6, 1.68], [0.6, 1.68], [0.6, -0.45], [1.6, -0.45], [1.6, S1], [1.15, S1], [1.15, S2], [0.7, S2], [0.7, S3], [-0.7, S3], [-0.7, S2], [-1.15, S2], [-1.15, S1], [-1.42, S1], [-1.45, S1 - 0.1], [-1.53, S1 - 0.13], [-1.55, S1 - 0.24], [-1.6, S1 - 0.27]];
  plate(g, face, outline, falls, 0.3, 0, 0, F);
  for (const [x, h, w, t] of [[-0.98, 1.96, 0.74, 0.62], [1.3, 1.74, 0.46, 0.5]] as const) for (let r = 0; r * 0.09 < t; r++) for (let k = 0; k * 0.2 < w; k++) box(g, 0.185, 0.075, 0.1, stone(['#96604a', '#7d4a3a', '#a8705a'][Math.floor(R() * 3)]!, 0.85 + R() * 0.4), Math.max(-1.48, Math.min(1.48, x - w / 2 + 0.1 + k * 0.2 + (r % 2) * 0.1)), h - t / 2 + r * 0.09, F + 0.1 + R() * 0.02);
  for (const s of [-1, 1]) box(g, 0.94, 2.0, 0.08, dark, s * 1.09, 1.05, F + 0.22); box(g, 1.3, 0.8, 0.08, dark, 0, 2.3, F + 0.22);
  for (const [x, w, h] of [[1.4, 0.5, S1], [0.95, 0.52, S2], [-0.03, 1.46, S3], [-0.95, 0.52, S2], [-1.27, 0.24, S1]] as const) { box(g, w, 0.09, 0.44, cream, x, h + 0.03, F + 0.13); box(g, w - 0.04, 0.05, 0.4, cream, x, h - 0.07, F + 0.13); }
  for (const s of [-1, 1]) { const x = s * 1.12; box(g, 1.02, 0.98, 0.1, wine, x, -0.01, F - 0.03); for (const h of [0.55, 0.7]) box(g, 1.0, 0.09, 0.08, cream, x, h, F - 0.02); box(g, 1.04, 0.09, 0.15, cream, x, 0.86, F - 0.05); }
  // The fin, off the middle
  const FX = 0.72, fin: Pt[] = [[-0.22, 0], [0.22, 0], ...Array.from({ length: 13 }, (_, i): Pt => [cos(i / 12 * PI) * 0.22, 1.62 + sin(i / 12 * PI) * 0.22])]; plate(g, face, fin, [], 0.44, FX, 1.78, F - 0.14, 0.02);
  for (const x of [-0.13, 0, 0.13]) { const top = x ? 1.5 : 1.68; box(g, 0.08, top - 0.1, 0.12, cream, FX + x, 1.78 + top / 2 + 0.02, F - 0.2); cyl(g, 0.04, 0.04, 0.12, cream, FX + x, 1.78 + top - 0.03, F - 0.2, 12).rotation.x = PI / 2; }
  { let x = 0.42, h = 1.7; for (const [a, b] of [[-0.1, 0.16], [0.0, 0.14], [-0.16, 0.05], [-0.04, 0.2], [-0.14, 0.04], [-0.02, 0.2], [-0.12, 0.08]] as const) { box(g, 0.03, Math.hypot(a, b) + 0.02, 0.012, black, x + a / 2, h + b / 2, F - 0.004).rotation.z = -Math.atan2(a, b); x += a; h += b; } }
  for (const x of [-1.32, 1.32]) { const h = x > 0 ? 1.27 : 1.29; box(g, 0.45, 0.7, 0.05, dark, x, h, F - 0.02); box(g, 0.34, 0.58, 0.03, front(x > 0 ? '#c9bca2' : '#b8a68c'), x, h, F - 0.04); }       // two frames, nothing in them
  // The mouth: a recess, the door, one edge of the curtain
  box(g, 1.24, 2.2, 0.08, black, 0, 0.66, F + 0.42); box(g, 1.2, 0.05, 0.5, dark, 0, 1.66, F + 0.2); for (const s of [-1, 1]) box(g, 0.05, 2.1, 0.44, wine, s * 0.6, 0.62, F + 0.2);
  y.door(g, 0, 0.12, F + 0.33, '#3f5a52'); y.step(g, 0, F - 0.05, 0.1, 1.2); for (let i = 0; i < 4; i++) cyl(g, 0.036, 0.052, 1.5, red, 0.555 - i * 0.055, 0.88, F + 0.13 + (i % 2) * 0.03, 8); for (let i = 0; i < 2; i++) cyl(g, 0.032, 0.047, 1.5, red, -0.555 + i * 0.05, 0.88, F + 0.14, 8);
  // The canopy, sagging a little at one side
  const C = spot(g, 0, 1.77, F); C.rotation.z = 0.016;
  const lid = (w: number, d: number, r: number, t: number, k: ReturnType<typeof wood>, h: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, d - r); s.absarc(w / 2 - r, d - r, r, 0, PI / 2, false); s.lineTo(-w / 2 + r, d); s.absarc(-w / 2 + r, d - r, r, PI / 2, PI, false); const o = add(C, new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 8 }), k, 0, h, 0.02); o.rotation.x = -PI / 2; return o; };
  lid(2.16, 0.66, 0.26, 0.12, tin('#a3adae'), -0.06); lid(2.22, 0.69, 0.28, 0.035, dark, 0.06); lid(2.22, 0.69, 0.28, 0.035, dark, -0.085); lid(1.9, 0.52, 0.2, 0.01, glow({ dark: '#0d0b0a', sheen: '#0d0b0a', cold: 0, body: '#6a3c18', warm: '#ff9a48', bright: 0.7 }), -0.097);
  // The board: a frame, three rails for letters, and no letters
  const B = spot(C, 0, 0.33, -0.56), blank = glow({ dark: '#c9bfa0', sheen: '#c9bfa0', cold: 0, body: '#d6a862', warm: '#ffb04e', bright: 0.6 }); B.rotation.x = 0.05; box(B, 1.94, 0.46, 0.1, blank, 0, 0, 0); for (const h of [-0.24, 0.24]) box(B, 2.06, 0.08, 0.17, dark, 0, h, 0); for (const x of [-1, 1]) box(B, 0.08, 0.54, 0.17, dark, x, 0, 0); for (const h of [-0.145, -0.03, 0.085]) box(B, 1.9, 0.024, 0.03, dark, 0, h, -0.055);
  for (const x of [-0.92, 0.95]) rod(g, [x, 1.85, F - 0.5], [x * 0.98, 2.36, F + 0.02], 0.022, tin('#5a6668'));
  // Seventeen bulbs round the edge, three of them dead
  const all = Array.from({ length: 17 }, (_, i) => { const u = i / 8 - 1, a = Math.max(0, Math.abs(u) - 0.7) / 0.3; return new THREE.Vector3(Math.sign(u) * (Math.min(Math.abs(u), 0.7) / 0.7 * 0.82 + sin(a * PI / 2) * 0.27), 0, -0.665 + (1 - cos(a * PI / 2)) * 0.27); }), gone = [3, 9, 10];
  C.updateWorldMatrix(true, false); const row = (at: THREE.Vector3[], m: THREE.Material, part: string, r: number) => { const o = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 10, 8), m, at.length), to = new THREE.Matrix4(); at.forEach((p, i) => o.setMatrixAt(i, to.makeTranslation(...p.clone().applyMatrix4(C.matrixWorld).toArray()))); o.userData.part = part; o.castShadow = false; kit.add(y.group, o.geometry, m, 0, 0, 0).removeFromParent(); y.group.add(o); };
  row(all.filter((_, i) => !gone.includes(i)), glow({ dark: '#8d8c82', sheen: '#8d8c82', cold: 0, body: '#ffcf86', warm: '#ffa640', bright: 1.3 }).m, 'bulb', 0.045); row(gone.map((i) => all[i]!), kit.stuff('plain', '#2c2b29'), 'bulb-dead', 0.036);
  for (const x of [-0.98, -1.5]) { const h = y.low(x, F - 0.8); cyl(g, 0.1, 0.12, 0.06, metal('#b8924a'), x, h + 0.02, F - 0.8, 12); rod(g, [x, h, F - 0.8], [x, h + 0.68, F - 0.8], 0.03, metal('#b8924a')); ball(g, 0.055, metal('#b8924a'), x, h + 0.7, F - 0.8); }
  { const a = y.low(-0.98, F - 0.8) + 0.62, b = y.low(-1.5, F - 0.8) + 0.62; bent(g, [[-0.98, a, F - 0.8], [-1.12, a - 0.2, F - 0.8], [-1.24, a - 0.25, F - 0.8], [-1.37, b - 0.19, F - 0.8], [-1.5, b, F - 0.8]], 0.028, red, 12, 6); }
  y.skirt(g, [[-1.72, 0.8], [-1.7, F - 0.14], [-0.7, F - 0.2]]); y.skirt(g, [[0.75, F - 0.2], [1.7, F - 0.14], [1.74, 0.8]]);
  return y.finish();
}
