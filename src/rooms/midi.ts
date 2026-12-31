// The MIDI keyboard: two octaves, a few knobs, and a seventh key that something is holding up.
import * as THREE from 'three';
import type { Kit } from './kit.ts';

const OCTAVES = 2, WHITES = OCTAVES * 7 + 1, STUCK = 6, BLACK = [0, 1, 3, 4, 5];   // a black key stands after these whites in every octave

/** One unit long, lying on y = 0 with its keys towards +z. */
export function buildMidi(kit: Kit, parent: THREE.Object3D): { update(t: number, calm: boolean): void; /** whether the seventh key still has something under it */ jam(yes: boolean): void } {
  const { mat, box, cyl, rod } = kit, g = new THREE.Group(); parent.add(g);
  const shell = mat('#35313d', { roughness: 0.55, worn: 0.6, under: '#857e92' }), top = mat('#4a4456', { roughness: 0.6, worn: 0.6, under: '#8f889c', dust: 0.5 }), ivory = mat('#ece6d8', { roughness: 0.45, under: '#b9a888', worn: 0.5 }), ebony = mat('#1c1a20', { roughness: 0.35 }), dust = mat('#a59cab', { roughness: 1 }), red = mat('#a03a34', { roughness: 0.7 }), pad = mat('#8d8498', { roughness: 0.7 });
  box(g, 1, 0.045, 0.31, shell, 0, 0.0225, 0); box(g, 1, 0.03, 0.115, top, 0, 0.058, -0.0975); for (const s of [-1, 1]) box(g, 0.022, 0.032, 0.195, top, s * 0.489, 0.058, 0.0575);
  box(g, 0.954, 0.004, 0.01, red, 0, 0.049, -0.036);
  const W = 0.956 / WHITES, x = (i: number) => (i - (WHITES - 1) / 2) * W, whites = Array.from({ length: WHITES }, (_, i) => {
    const key = box(g, W - 0.0065, 0.024, 0.19, ivory, x(i), 0.058, 0.058); key.userData.part = 'white'; return key;
  });
  for (let i = 0; i < WHITES - 1; i++) if (BLACK.includes(i % 7)) box(g, W * 0.56, 0.026, 0.115, ebony, x(i) + W / 2, 0.079, 0.021).userData.part = 'black';
  // Knobs, pads and the wheel, with the dust on them that nobody has wiped off
  for (let i = 0; i < 4; i++) { cyl(g, 0.016, 0.018, 0.024, ebony, -0.24 + i * 0.062, 0.085, -0.1, 20); cyl(g, 0.0145, 0.0145, 0.002, dust, -0.24 + i * 0.062, 0.098, -0.1, 20); }
  for (let i = 0; i < 8; i++) box(g, 0.036, 0.01, 0.032, pad, 0.09 + (i % 4) * 0.046, 0.078, -0.12 + Math.floor(i / 4) * 0.042);
  for (const s of [0, 1]) { const w = cyl(g, 0.03, 0.03, 0.016, ebony, -0.42 + s * 0.045, 0.068, -0.1, 24); w.rotation.z = Math.PI / 2; }
  box(g, 0.1, 0.003, 0.05, mat('#26333a', { roughness: 0.2 }), 0.38, 0.0745, -0.1); box(g, 0.3, 0.0015, 0.05, dust, -0.1, 0.0738, -0.062);
  rod(g, [0.4, 0.03, -0.15], [0.4, 0.03, -0.185], 0.009, ebony);
  const jam = (yes: boolean) => { const k = whites[STUCK]!; k.position.y = yes ? 0.069 : 0.058; k.rotation.x = yes ? -0.05 : 0; };
  jam(false);
  return { update() {}, jam };
}
