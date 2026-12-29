// The iron stairs between the corridor and the captain's room.
import * as THREE from 'three';
import type { Kit, P3 } from './kit.ts';

export const RISE = 0.17, TREAD = 0.27;
const HALF = 0.56;

/** A stairwell of `steps` steps going on up from `at` in the direction you face when your yaw is `yaw`, with a light at the top of it.
 *  Give a negative number and it goes down, to a shut door with the light under it. `open` is how much of it lies inside the room you start from: no walls and no ceiling there. Nothing in it can be clicked. */
export function buildStairs(kit: Kit, at: P3, yaw: number, steps: number, light: string, open = 0): THREE.Group {
  const { mat, add, box, rod, ball, scene } = kit, g = new THREE.Group(); g.position.set(...at); g.rotation.y = yaw; scene.add(g);
  const iron = mat('#5d6a72', { roughness: 0.55, metalness: 0.3 }), nose = mat('#a99260', { roughness: 0.4, metalness: 0.5 }), wall = mat('#46535b', { roughness: 0.8, side: THREE.DoubleSide }), brass = mat('#b58a45', { roughness: 0.4, metalness: 0.5 });
  const n = Math.abs(steps), dir = Math.sign(steps), long = n * TREAD, high = n * RISE, tall = 2.0;
  for (let i = 0; i < n; i++) {
    const y = dir > 0 ? RISE * (i + 1) : -RISE * (i + 1), z = -TREAD * (i + 0.5);
    box(g, HALF * 2, 0.05, TREAD + 0.03, iron, 0, y - 0.025, z); box(g, HALF * 2, RISE, 0.02, iron, 0, dir > 0 ? y - RISE / 2 : y + RISE / 2, dir > 0 ? z + TREAD / 2 : z + TREAD / 2); box(g, HALF * 2, 0.018, 0.035, nose, 0, y + 0.004, z + TREAD / 2);
  }
  // The two sides and the slope overhead, in one piece each
  const top = dir * high, end = -long - 0.9, low = Math.min(0, top) - 0.3;
  const flank = new THREE.Shape([[0, low], ...(open ? [[0, 0], [-open, 0]] : []), [-open, tall], [-open - long * 0.12, tall], [-long, top + tall + 0.1], [end, top + tall + 0.1], [end, low]].map(([a, b]) => new THREE.Vector2(a!, b!)));
  for (const s of [-1, 1]) { const m = add(g, new THREE.ShapeGeometry(flank), wall, s * HALF, 0, 0); m.rotation.y = -Math.PI / 2; m.castShadow = false; }
  const roof = (z0: number, y0: number, z1: number, y1: number) => { const len = Math.hypot(z1 - z0, y1 - y0), m = box(g, HALF * 2, 0.02, len, wall, 0, (y0 + y1) / 2, (z0 + z1) / 2); m.rotation.x = Math.atan2(y1 - y0, z0 - z1); m.castShadow = false; };
  roof(-open, tall, -open - long * 0.12, tall); roof(-open - long * 0.12, tall, -long, top + tall + 0.1); roof(-long, top + tall + 0.1, end, top + tall + 0.1);
  box(g, HALF * 2, 0.04, 0.9, iron, 0, top - 0.02, -long - 0.45);
  const glow = new THREE.MeshStandardMaterial({ color: '#0c1118', emissive: light, emissiveIntensity: dir > 0 ? 0.85 : 0.5 });
  if (dir > 0) add(g, new THREE.PlaneGeometry(HALF * 2, tall + 0.1), glow, 0, top + tall / 2 + 0.05, end + 0.01).castShadow = false;
  else {
    box(g, HALF * 2, tall + 0.1, 0.06, mat('#4a5a63', { roughness: 0.5, metalness: 0.3 }), 0, top + tall / 2 + 0.05, end + 0.03); box(g, HALF * 2 - 0.1, 0.03, 0.02, glow, 0, top + 0.03, end + 0.08).castShadow = false;
    add(g, new THREE.TorusGeometry(0.24, 0.028, 10, 36), brass, 0, top + 1.0, end + 0.14);
  }
  for (const s of [-1, 1]) { rod(g, [s * (HALF - 0.07), 0.92, -0.02], [s * (HALF - 0.07), top + 0.92, -long], 0.02, brass); for (const k of [0.12, 0.5, 0.88]) { rod(g, [s * HALF, top * k + 0.9, -long * k], [s * (HALF - 0.07), top * k + 0.91, -long * k], 0.011, brass); ball(g, 0.026, brass, s * (HALF - 0.005), top * k + 0.9, -long * k); } }
  const lamp = new THREE.PointLight(light, dir > 0 ? 3.2 : 1.6, dir > 0 ? 3 : 2.4, 1.4); lamp.position.set(0, top + (dir > 0 ? 1.5 : 0.8), -long - 0.3); g.add(lamp);
  return g;
}
