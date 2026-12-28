// Where you wake: a flat shelf of rock, evening water, and four lamps along the island.
import * as THREE from 'three';
import { makeKit, type P3 } from './kit.ts';
import type { Room } from './types.ts';

/** Which place each distant lamp belongs to, left to right. */
export const LAMPS = ['record-shop', 'bookshop', 'screening-room', 'workshop'];

export function buildShore(lit: string[]): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c1a20');
  const kit = makeKit(scene, 23);
  const { mat, add, box, cyl, ball, hotspot, texture, strokes, rnd, pick } = kit;

  const sea = kit.sea(72, 36, [0, 1.6, -16], 0, true);
  const water = hotspot('shore:sea', 0, [0, -7.4, -15.9]);
  water.add(new THREE.Mesh(new THREE.PlaneGeometry(72, 18), new THREE.MeshBasicMaterial({ visible: false })));

  // The shelf: big slabs with a dead straight edge towards the water
  const rocks = hotspot('shore:rocks', 0, [0, 0, 0]);
  const stone = ['#5d6a68', '#4d5b5c', '#6d7369', '#465457'].map((c, i) =>
    mat('#ffffff', { map: texture(512, 512, strokes(c, ['#7d8478', '#39484b', '#8c8a76', '#2f3e43'], 260, 170), [1 + i * 0.2, 1]) }));
  const EDGE = -2.6;
  for (let row = 0; row < 4; row++) {
    for (let x = -9 - row * 0.7; x < 9;) {
      const w = 1.6 + rnd() * 1.9, d = 1.75;
      box(rocks, w - 0.035, 0.5, d - 0.035, pick(stone), x + w / 2, -0.26 + rnd() * 0.05, EDGE + d * (row + 0.5));
      x += w;
    }
  }
  box(rocks, 20, 3, 0.4, stone[3]!, 0, -1.72, EDGE + 0.25);
  for (let i = 0; i < 16; i++) {                                 // loose stones the water left behind
    const s = ball(rocks, 0.05 + rnd() * 0.1, pick(stone), (rnd() - 0.5) * 7, 0.03, EDGE + 0.3 + rnd() * 2.4);
    s.scale.set(1.3, 0.6, 1); s.rotation.y = rnd() * 3;
  }

  // The island running away to the left, with a lamp by each door
  const far = hotspot('shore:lamps', 0, [0, 0, 0]);
  const land = mat('#3f6a62'), wall = mat('#6d7f78'), roof = mat('#4a3a3a'), post = mat('#1a2529'), glass = mat('#a9bcb4', { roughness: 0.4 });
  const hump = (r: P3, p: P3) => { add(far, new THREE.SphereGeometry(1, 32, 16), land, ...p).scale.set(...r); };
  hump([5.6, 0.75, 1.6], [4.6, 0.5, -9.5]); hump([4.8, 0.62, 1.5], [0.4, 0.5, -11.5]); hump([4.2, 0.5, 1.4], [-3.6, 0.55, -13.2]);
  const spots: P3[] = [[-5, 1.02, -13], [-1.9, 1.08, -11.9], [1.4, 1.14, -10.7], [4.6, 1.22, -9.2]];
  spots.forEach(([x, y, z], i) => {
    const w = 0.85 + (i % 2) * 0.25, on = lit.includes(LAMPS[i]!);
    box(far, w, 0.62, 0.7, wall, x + 0.75, y + 0.26, z);
    const top = add(far, new THREE.CylinderGeometry(0.01, w * 0.74, 0.36, 4), roof, x + 0.75, y + 0.74, z, Math.PI / 4);
    top.scale.z = 0.9;
    cyl(far, 0.025, 0.035, 0.6, post, x, y + 0.12, z + 0.5, 8);
    const lamp = ball(far, 0.15, on ? new THREE.MeshStandardMaterial({ color: '#ffbf6b', emissive: '#ffa034', emissiveIntensity: 3 }) : glass, x, y + 0.42, z + 0.5);   // below the horizon, so a lit one stands out against the water
    lamp.castShadow = false;
    if (!on) return;
    lamp.userData.glow = LAMPS[i];
    const light = new THREE.PointLight('#ffb25e', 7, 4.5, 1.5); light.position.set(x, y + 0.6, z + 1); far.add(light);
  });

  scene.add(new THREE.HemisphereLight('#8fb0bd', '#2c2a2c', 1.5));
  const sun = new THREE.DirectionalLight('#ff9f63', 3.2);         // low behind the island
  sun.position.set(-7, 3.2, -9); sun.target.position.set(1, 0, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.002;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 6, bottom: -6, near: 1, far: 30 });
  scene.add(sun, sun.target);

  return {
    scene, views: [{ name: 'shore', yaw: 0, eye: [0, 1.6, 3.2] }], hotspots: kit.hotspots,
    update(t, { calm }) { sea(calm ? 0 : t); },
    dispose: kit.dispose,
  };
}
