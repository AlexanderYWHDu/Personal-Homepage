// An old computer with a deep square screen: a few icons, one window, and a wave that only moves while something is on.
import * as THREE from 'three';
import type { Kit } from './kit.ts';

const BARS = 26, W = 0.66, H = 0.5;

/** Stands on y = 0, its screen towards +z, with the box beside it. */
export function buildComputer(kit: Kit, parent: THREE.Object3D): { update(t: number, playing: boolean, calm: boolean): void } {
  const { mat, add, box, cyl, rod, texture } = kit;
  const plastic = mat('#b3aaa6', { roughness: 0.7 }), older = mat('#9a918f', { roughness: 0.75 }), dark = mat('#2b2831', { roughness: 0.5 }), dust = mat('#c9c0c6', { roughness: 1 });
  const g = new THREE.Group(); parent.add(g); const MID = 0.44;
  cyl(g, 0.17, 0.21, 0.05, older, 0, 0.025, -0.1, 36); cyl(g, 0.1, 0.12, 0.05, older, 0, 0.07, -0.1, 30);
  // The case narrows towards the back, as they did when there was a tube in there
  const tube = add(g, new THREE.CylinderGeometry(0.3, 0.52, 0.36, 4, 1), older, 0, MID, -0.24); tube.geometry.rotateY(Math.PI / 4); tube.rotation.x = -Math.PI / 2; tube.scale.z = 0.8;
  box(g, 0.86, 0.7, 0.13, plastic, 0, MID, 0); box(g, W + 0.05, H + 0.05, 0.02, dark, 0, MID + 0.03, 0.062); box(g, 0.84, 0.012, 0.12, dust, 0, MID + 0.355, 0);
  cyl(g, 0.018, 0.018, 0.02, older, 0.36, MID - 0.3, 0.068, 18).rotation.x = Math.PI / 2; const led = new THREE.MeshStandardMaterial({ color: '#b9f0b0', emissive: '#7fe08a', emissiveIntensity: 1.4 }); add(g, new THREE.SphereGeometry(0.009, 10, 8), led, 0.3, MID - 0.3, 0.068).castShadow = false;
  for (const x of [-0.3, -0.24, -0.18]) box(g, 0.035, 0.014, 0.01, older, x, MID - 0.3, 0.068);

  const desktop = texture(528, 400, (c, w, h) => {
    const sky = c.createLinearGradient?.(0, 0, 0, h); if (sky) { sky.addColorStop(0, '#5a4f86'); sky.addColorStop(1, '#8f7fa8'); } c.fillStyle = sky ?? '#6d5f94'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { c.fillStyle = '#e9e3f2'; c.fillRect(24 + Math.floor(i / 4) * 62, 26 + (i % 4) * 78, 34, 38); c.fillStyle = '#5a4f86'; c.fillRect(34 + Math.floor(i / 4) * 62, 36 + (i % 4) * 78, 14, 18); c.fillStyle = '#e9e3f2'; c.fillRect(20 + Math.floor(i / 4) * 62, 70 + (i % 4) * 78, 42, 6); }
    c.fillStyle = '#d9d4e0'; c.fillRect(150, 74, 352, 250); c.fillStyle = '#3c3155'; c.fillRect(156, 80, 340, 28); c.fillStyle = '#1b1726'; c.fillRect(162, 116, 328, 200); c.fillStyle = '#cfc6dd'; for (const x of [440, 460, 480]) c.fillRect(x, 88, 12, 12);
    c.fillStyle = '#cfc6dd'; c.fillRect(0, h - 26, w, 26); c.fillStyle = '#5a4f86'; c.fillRect(6, h - 21, 58, 16);
  });
  const glass = add(g, new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: desktop, color: '#c9c4d4' }), 0, MID + 0.03, 0.074); glass.castShadow = false; glass.userData.part = 'screen';
  const line = new THREE.MeshBasicMaterial({ color: '#ffc46e' }), wave = Array.from({ length: BARS }, (_, i) => {
    const bar = add(g, new THREE.PlaneGeometry(0.0088, 0.21), line, W * (-0.5 + (176 + i * 12) / 528), MID + 0.03 + H * (0.5 - 216 / 400), 0.077); bar.castShadow = false; bar.userData.part = 'wave'; return bar;
  });

  // The box, and a cable that goes over the back of the desk
  box(g, 0.24, 0.52, 0.5, plastic, 0.68, 0.26, -0.12); box(g, 0.2, 0.05, 0.012, older, 0.68, 0.45, 0.134); box(g, 0.2, 0.035, 0.012, older, 0.68, 0.38, 0.134); cyl(g, 0.02, 0.02, 0.014, dark, 0.68, 0.27, 0.134, 18).rotation.x = Math.PI / 2; add(g, new THREE.SphereGeometry(0.008, 10, 8), led, 0.73, 0.27, 0.134).castShadow = false;
  for (let i = 0; i < 5; i++) box(g, 0.16, 0.008, 0.008, dark, 0.68, 0.16 - i * 0.022, 0.132); box(g, 0.235, 0.008, 0.49, dust, 0.68, 0.524, -0.12); rod(g, [0.5, 0.02, -0.3], [0.2, 0.02, -0.34], 0.012, dark);

  const update = (t: number, playing: boolean, calm: boolean) => wave.forEach((bar, i) => {
    const k = i / (BARS - 1), swell = Math.sin(k * Math.PI) ** 0.6, s = calm ? 0 : t;
    bar.scale.y = playing ? 0.12 + swell * Math.abs(Math.sin(k * 9 + s * 3.1) * 0.5 + Math.sin(k * 23 - s * 5.3) * 0.38) : 0.03;
  });
  update(0, false, true);
  return { update };
}
