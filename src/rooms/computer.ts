// An old computer with a deep square screen: a few icons, one window, and a wave that only moves while something is on.
import * as THREE from 'three';
import { mergeInto } from './dressing.ts';
import type { Kit } from './kit.ts';

const BARS = 26, W = 0.66, H = 0.5;

/** Stands on y = 0, its screen towards +z, with the box beside it. */
export function buildComputer(kit: Kit, parent: THREE.Object3D): { update(t: number, playing: boolean, calm: boolean): void } {
  const { stuff, add, box, cyl, rod, ball, texture } = kit, g = new THREE.Group(), MID = 0.44; parent.add(g);
  // Two plastics that were one colour when they were new, gone grey on top
  const plastic = stuff('painted', '#a49a92', { worn: 0.25, relief: 0.35, under: '#b5a583', stain: '#5d5250', dust: 0.7 }), older = stuff('painted', '#857a78', { worn: 0.3, relief: 0.35, under: '#a3916f', stain: '#4a4144', dust: 0.7 }), dark = stuff('plain', '#1b1820'), clean = stuff('brass', '#cfc6b8', { metalness: 0.2, worn: 0.8 });
  const led = kit.glow({ color: '#b9f0b0', emissive: '#7fe08a', emissiveIntensity: 1.4 }), still = new THREE.Group(), front = (r: number, deep: number, m: THREE.Material, x: number, y: number, z: number, seg = 18) => { cyl(still, r, r, deep, m, x, y, z, seg).rotation.x = Math.PI / 2; };
  cyl(still, 0.19, 0.23, 0.035, older, 0, 0.018, -0.1, 36); cyl(still, 0.1, 0.14, 0.05, older, 0, 0.06, -0.1, 30);
  // The case narrows towards the back, as they did when there was a tube in there
  const tube = new THREE.CylinderGeometry(0.3, 0.52, 0.36, 4, 1); tube.rotateY(Math.PI / 4); const back = add(still, tube, older, 0, MID, -0.24); back.rotation.x = -Math.PI / 2; back.scale.z = 0.8;
  for (let i = 0; i < 5; i++) box(still, 0.5, 0.012, 0.012, dark, 0, MID + 0.316 - i * 0.02, -0.12 - i * 0.045);
  // A front in three steps: the shell, a frame standing out from it, and a dark lip down to the glass
  box(still, 0.86, 0.7, 0.13, plastic, 0, MID, 0); box(still, W + 0.05, H + 0.05, 0.02, dark, 0, MID + 0.03, 0.06);
  for (const s of [-1, 1]) { box(still, 0.05, H + 0.13, 0.04, plastic, s * (W / 2 + 0.045), MID + 0.03, 0.078); box(still, W + 0.14, 0.045, 0.04, s > 0 ? older : plastic, 0, MID + 0.03 + s * (H / 2 + 0.042), 0.078); }
  box(still, 0.86, 0.008, 0.134, dark, 0, MID - 0.262, 0.001);
  for (let i = 0; i < 9; i++) box(still, 0.008, 0.034, 0.008, dark, -0.34 + i * 0.018, MID - 0.305, 0.066);
  for (const x of [0.1, 0.16]) { front(0.016, 0.02, older, x, MID - 0.305, 0.07); box(still, 0.003, 0.014, 0.004, dark, x, MID - 0.3, 0.081); }
  front(0.026, 0.014, dark, 0.34, MID - 0.305, 0.068); front(0.019, 0.026, clean, 0.34, MID - 0.305, 0.074);                      // the one place with no dust on it

  const desktop = texture(528, 400, (c, w, h) => {
    const sky = c.createLinearGradient?.(0, 0, 0, h); if (sky) { sky.addColorStop(0, '#5a4f86'); sky.addColorStop(1, '#8f7fa8'); } c.fillStyle = sky ?? '#6d5f94'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { c.fillStyle = '#e9e3f2'; c.fillRect(24 + Math.floor(i / 4) * 62, 26 + (i % 4) * 78, 34, 38); c.fillStyle = '#5a4f86'; c.fillRect(34 + Math.floor(i / 4) * 62, 36 + (i % 4) * 78, 14, 18); c.fillStyle = '#e9e3f2'; c.fillRect(20 + Math.floor(i / 4) * 62, 70 + (i % 4) * 78, 42, 6); }
    c.fillStyle = '#d9d4e0'; c.fillRect(150, 74, 352, 250); c.fillStyle = '#3c3155'; c.fillRect(156, 80, 340, 28); c.fillStyle = '#1b1726'; c.fillRect(162, 116, 328, 200); c.fillStyle = '#cfc6dd'; for (const x of [440, 460, 480]) c.fillRect(x, 88, 12, 12);
    c.fillStyle = '#cfc6dd'; c.fillRect(0, h - 26, w, 26); c.fillStyle = '#5a4f86'; c.fillRect(6, h - 21, 58, 16);
  });
  const glass = add(g, new THREE.PlaneGeometry(W, H), kit.glint({ map: desktop, color: '#c9c4d4', transparent: true, opacity: 0.5, blending: THREE.NoBlending }), 0, MID + 0.03, 0.074); glass.castShadow = false; glass.userData.part = 'screen';
  const line = kit.glint({ color: '#ffc46e' }), wave = Array.from({ length: BARS }, (_, i) => {
    const bar = add(g, new THREE.PlaneGeometry(0.0088, 0.21), line, W * (-0.5 + (176 + i * 12) / 528), MID + 0.03 + H * (0.5 - 216 / 400), 0.077); bar.castShadow = false; bar.userData.part = 'wave'; return bar;
  });

  // The box beside it: bays, a slot for a disk, a button that still gets pressed, and a cable that goes over the back of the desk
  const X = 0.68, F = 0.13; box(still, 0.24, 0.5, 0.5, plastic, X, 0.27, -0.12); for (const x of [-0.09, 0.09]) for (const z of [-0.32, 0.08]) box(still, 0.04, 0.03, 0.05, dark, X + x, 0.012, z);
  for (const [y, h] of [[0.462, 0.062], [0.39, 0.062], [0.327, 0.044]] as const) { box(still, 0.206, h + 0.008, 0.006, dark, X, y, F); box(still, 0.2, h, 0.014, older, X, y, F + 0.005); }
  box(still, 0.12, 0.008, 0.006, dark, X, 0.327, F + 0.013); box(still, 0.022, 0.014, 0.012, older, X + 0.055, 0.313, F + 0.012); box(still, 0.17, 0.004, 0.006, dark, X, 0.452, F + 0.012);
  front(0.03, 0.01, dark, X, 0.245, F + 0.002, 24); front(0.023, 0.022, clean, X, 0.245, F + 0.008, 24);
  for (let i = 0; i < 6; i++) box(still, 0.17, 0.009, 0.008, dark, X, 0.17 - i * 0.022, F);
  for (const [x, y, z] of [[0.28, MID - 0.305, 0.068], [X + 0.075, 0.245, F + 0.002]] as const) ball(still, 0.009, led, x, y, z);
  add(still, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.12, 0.2, -0.4], [0.2, 0.05, -0.36], [0.34, 0.015, -0.34], [0.5, 0.05, -0.39], [0.62, 0.2, -0.375]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 24, 0.011, 6), dark, 0, 0, 0); rod(still, [X, 0.2, -0.36], [X, 0.2, -0.39], 0.02, dark);
  mergeInto(g, still); for (const o of g.children) o.castShadow = false;                                                          // what the screen gives comes from behind the glass, and has to get out

  const update = (t: number, playing: boolean, calm: boolean) => wave.forEach((bar, i) => {
    const k = i / (BARS - 1), swell = Math.sin(k * Math.PI) ** 0.6, s = calm ? 0 : t;
    bar.scale.y = playing ? 0.12 + swell * Math.abs(Math.sin(k * 9 + s * 3.1) * 0.5 + Math.sin(k * 23 - s * 5.3) * 0.38) : 0.03;
  });
  update(0, false, true);
  return { update };
}
