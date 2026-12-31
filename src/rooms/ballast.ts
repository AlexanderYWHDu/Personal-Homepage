// Ballast: a small boiler with a pressure gauge for a face and valve wheels for hands. It moves slowly and exactly.
import * as THREE from 'three';
import { buildChassis } from './chassis.ts';
import type { Kit, P3 } from './kit.ts';
import type { Mood } from './types.ts';

const MID = 0.98, R = 0.34, FACE = 1.12;

export function buildBallast(kit: Kit, parent: THREE.Object3D): { update(t: number, mood: Mood): void } {
  const { mat, stuff, add, box, cyl, rod, ball, texture } = kit;
  const iron = stuff('iron', '#42706a', { under: '#4f4a42', stain: '#33241e', worn: 0.4, relief: 0.8, metalness: 0.2 }), band = stuff('iron', '#3a2a25', { under: '#8a5a3c', worn: 0.6 }), brass = stuff('brass', '#b98f48', { worn: 0.5 }), dark = mat('#241c1a');
  const { body, beat } = buildChassis(kit, parent);

  cyl(body, R, R, 0.72, iron, 0, MID, 0, 40);
  for (const s of [-1, 1]) { const cap = add(body, new THREE.SphereGeometry(R, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2), iron, 0, MID + s * 0.36, 0); cap.scale.y = 0.42; if (s < 0) cap.rotation.x = Math.PI; }
  for (const y of [-0.27, 0.27]) { cyl(body, R + 0.014, R + 0.014, 0.05, band, 0, MID + y, 0, 40); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; ball(body, 0.016, brass, Math.cos(a) * (R + 0.018), MID + y, Math.sin(a) * (R + 0.018)); } }

  // The gauge: a scale round the rim, two lights for eyes, and the needle turning about where a nose would be
  const face = new THREE.Group(); face.position.set(0, FACE, R - 0.03); body.add(face);
  const flat = (r: number, d: number, m: THREE.Material, z: number) => { const o = cyl(face, r, r, d, m, 0, 0, z, 44); o.rotation.x = Math.PI / 2; return o; };
  flat(0.255, 0.1, dark, 0.02); add(face, new THREE.TorusGeometry(0.25, 0.026, 12, 52), brass, 0, 0, 0.075);
  const dial = texture(256, 256, (g, w) => {
    g.fillStyle = '#e9dfc6'; g.fillRect(0, 0, w, w); g.translate(128, 128); g.lineCap = 'round';
    g.strokeStyle = '#b8402a'; g.lineWidth = 13; g.beginPath(); g.arc(0, 0, 96, -0.35, 0.62); g.stroke();
    g.strokeStyle = g.fillStyle = '#2a211c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 21px serif';
    for (let i = 0; i <= 10; i++) { const a = 2.52 + i / 10 * 4.38, x = Math.cos(a), y = Math.sin(a); g.lineWidth = i % 2 ? 3 : 6; g.beginPath(); g.moveTo(x * 108, y * 108); g.lineTo(x * 92, y * 92); g.stroke(); if (i % 2 === 0) g.fillText(String(i), x * 74, y * 74); }
  });
  add(face, new THREE.CircleGeometry(0.235, 44), mat('#ffffff', { map: dial, transparent: true, opacity: 0.6, blending: THREE.NoBlending }), 0, 0, 0.076).castShadow = false;
  const glow = kit.glow({ color: '#ffe3b0', emissive: '#ff9a3d', emissiveIntensity: 1.7 });
  const eyes = [-1, 1].map((s) => { cyl(face, 0.052, 0.052, 0.012, dark, s * 0.09, 0.05, 0.08, 24).rotation.x = Math.PI / 2; const e = ball(face, 0.037, glow, s * 0.09, 0.05, 0.088); e.castShadow = false; return e; });
  const needle = new THREE.Group(); needle.position.set(0, -0.035, 0.092); face.add(needle);
  rod(needle, [0, -0.045, 0], [0, 0.17, 0], 0.011, stuff('iron', '#8e2a1c', { worn: 0.2, metalness: 0.1 }), 0.004); cyl(needle, 0.028, 0.028, 0.03, brass, 0, 0, 0, 20).rotation.x = Math.PI / 2;

  // The safety valve, and what comes out of it
  cyl(body, 0.05, 0.07, 0.12, brass, 0.1, MID + 0.55, -0.02, 20); rod(body, [0.1, MID + 0.6, -0.02], [0.1, MID + 0.74, -0.02], 0.022, band); cyl(body, 0.045, 0.03, 0.035, brass, 0.1, MID + 0.75, -0.02, 18);
  const steam = mat('#efe6da', { transparent: true, opacity: 0.34, roughness: 1, depthWrite: false });
  const puffs = [0, 1, 2].map(() => { const p = ball(body, 0.05, steam, 0.1, MID + 0.8, -0.02); p.castShadow = p.receiveShadow = false; return p; });

  const wheels = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * (R + 0.02), MID + 0.12, 0.02); body.add(g);
    const elbow: P3 = [s * 0.1, -0.2, 0.06], hand: P3 = [s * 0.06, -0.13, 0.28]; ball(g, 0.052, brass, 0, 0, 0); rod(g, [0, 0, 0], elbow, 0.026, band); ball(g, 0.04, brass, ...elbow); rod(g, elbow, hand, 0.024, band);
    const w = new THREE.Group(); w.position.set(...hand); g.add(w); const paint = stuff('iron', s < 0 ? '#a83a26' : '#2b2523', { roughness: 0.4, under: '#b9b1a4', worn: 0.85, relief: 0.5 });
    add(w, new THREE.TorusGeometry(0.088, 0.018, 10, 32), paint, 0, 0, 0.03); cyl(w, 0.026, 0.026, 0.07, brass, 0, 0, 0.02, 18).rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; rod(w, [0, 0, 0.03], [Math.cos(a) * 0.088, Math.sin(a) * 0.088, 0.03], 0.011, paint); }
    return w;
  });
  box(body, 0.2, 0.09, 0.012, stuff('brass', '#cfa455', { worn: 0.95, roughness: 0.3 }), 0, 0.77, R + 0.006).castShadow = false;                                              // maker's plate, rubbed smooth

  return {
    update(t, { calm, talking }) {
      const k = calm ? 0 : 1; beat(t * 0.45, calm);
      needle.rotation.z = -0.55 + (Math.sin(t * 7.1) * 0.02 + Math.sin(t * 0.9) * 0.05 + (talking ? Math.sin(t * 5.2) * 0.22 : 0)) * k;
      eyes.forEach((e) => { e.scale.y = !calm && t % 6.7 < 0.14 ? 0.15 : 1; });
      wheels.forEach((w, i) => { w.rotation.z = (talking ? t * 0.9 : Math.sin(t * 0.35 + i) * 0.5) * (i ? -1 : 1) * k; });
      puffs.forEach((p, i) => { const a = calm ? 0.3 + i * 0.2 : (t * 0.4 + i / 3) % 1; p.visible = calm || talking || t % 9 < 3; p.position.set(0.1 + Math.sin(a * 5 + i) * 0.035, MID + 0.79 + a * 0.36, -0.02); p.scale.setScalar(0.5 + a * 1.5); });
    },
  };
}
