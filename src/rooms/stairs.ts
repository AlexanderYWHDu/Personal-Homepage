// The iron stairs between the corridor and the captain's room.
import * as THREE from 'three';
import { mergeInto } from './dressing.ts';
import type { Kit, P3 } from './kit.ts';
import { cut } from './shapes.ts';

export const RISE = 0.17, TREAD = 0.27;
const HALF = 0.56;

/** A stairwell of `steps` steps going on up from `at` in the direction you face when your yaw is `yaw`, with a light at the top of it.
 *  Give a negative number and it goes down, to a shut door with the light under it. `open` is how much of it lies inside the room you start from: no walls and no ceiling there. Nothing in it can be clicked. */
export function buildStairs(kit: Kit, at: P3, yaw: number, steps: number, light: string, open = 0): THREE.Group {
  const { stuff, add, box, rod, ball, cyl, scene } = kit, whole = new THREE.Group(), g = new THREE.Group(); whole.position.set(...at); whole.rotation.y = yaw; scene.add(whole);
  const iron = stuff('iron', '#56707f', { under: '#7d6558', worn: 0.45, metalness: 0.2 }), trod = stuff('iron', '#8b9da5', { under: '#b9c4c6', worn: 0.7, metalness: 0.35, roughness: 0.42 }), plate = stuff('iron', '#8a8276', { under: '#6b5648', worn: 0.5, metalness: 0.1 }), dark = stuff('iron', '#2f3f49', { worn: 0.4, metalness: 0.15 }), nose = stuff('brass', '#8f7a48', { worn: 0.3 }), bright = stuff('brass', '#cfa455', { worn: 0.95, roughness: 0.3 }), wall = stuff('iron', '#4a6270', { under: '#6b4f45', worn: 0.35, metalness: 0.1, side: THREE.DoubleSide }), brass = stuff('brass', '#b58a45');
  const n = Math.abs(steps), dir = Math.sign(steps), long = n * TREAD, high = n * RISE, tall = 2.0;
  for (let i = 0; i < n; i++) {
    const y = dir > 0 ? RISE * (i + 1) : -RISE * (i + 1), z = -TREAD * (i + 0.5);
    box(g, HALF * 2, 0.05, TREAD + 0.03, iron, 0, y - 0.025, z); box(g, HALF * 2, RISE, 0.02, dark, 0, dir > 0 ? y - RISE / 2 : y + RISE / 2, z + TREAD / 2); box(g, HALF * 2, 0.018, 0.035, nose, 0, y + 0.004, z + TREAD / 2);
    // Worn bright in the middle, where every foot has gone, and ridged on either side of that
    box(g, 0.5, 0.0185, 0.0355, bright, 0, y + 0.0045, z + TREAD / 2); box(g, 0.44, 0.003, TREAD - 0.05, trod, 0, y + 0.001, z); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) box(g, 0.27, 0.007, 0.018, iron, s * 0.375, y + 0.002, z - 0.07 + k * 0.06);
  }
  // The two sides and the slope overhead, in one piece each
  const top = dir * high, end = -long - 0.9, low = Math.min(0, top) - 0.3;
  const flank = new THREE.Shape([[0, low], ...(open ? [[0, 0], [-open, 0]] : []), [-open, tall], [-open - long * 0.12, tall], [-long, top + tall + 0.1], [end, top + tall + 0.1], [end, low]].map(([a, b]) => new THREE.Vector2(a!, b!)));
  for (const s of [-1, 1]) { const m = add(g, new THREE.ShapeGeometry(flank), wall, s * HALF, 0, 0); m.rotation.y = -Math.PI / 2; m.castShadow = false; }
  const roof = (z0: number, y0: number, z1: number, y1: number) => { const len = Math.hypot(z1 - z0, y1 - y0), m = box(g, HALF * 2, 0.02, len, wall, 0, (y0 + y1) / 2, (z0 + z1) / 2); m.rotation.x = Math.atan2(y1 - y0, z0 - z1); m.castShadow = false; };
  roof(-open, tall, -open - long * 0.12, tall); roof(-open - long * 0.12, tall, -long, top + tall + 0.1); roof(-long, top + tall + 0.1, end, top + tall + 0.1);
  // A cheek of plate along the ends of the steps, and a hoop of iron round the well every few of them, where the well has walls
  const slope = Math.atan2(top, long), run = Math.hypot(top, long); for (const s of [-1, 1]) { const m = box(g, 0.03, 0.2, run, iron, s * (HALF - 0.015), top / 2 + 0.04, -long / 2); m.rotation.x = slope; for (let i = 0; i < n; i++) ball(g, 0.014, trod, s * (HALF - 0.032), top * (i + 0.5) / n + 0.08, -long * (i + 0.5) / n); }
  for (const k of [0.3, 0.72].filter((o) => long * o > open)) {
    const from = open + long * 0.12, z = long * k, head = z < from ? tall : tall + (top + 0.1) * (z - from) / (long - from), foot = top * k + 0.1; for (const s of [-1, 1]) box(g, 0.035, head - foot, 0.09, dark, s * (HALF - 0.018), (head + foot) / 2, -z).castShadow = false; box(g, HALF * 2, 0.05, 0.09, dark, 0, head - 0.03, -z).castShadow = false;
  }
  // The landing. Seen from above it is three plates bolted down with a gap between them, ridged but for where people stand to open the door, and a brass edge
  box(g, HALF * 2, 0.04, 0.9, dir > 0 ? iron : dark, 0, top - 0.025, -long - 0.45); if (dir < 0) box(g, HALF * 2, 0.02, 0.05, bright, 0, top, -long - 0.03);
  if (dir < 0) for (const x of [-1, 0, 1]) { box(g, 0.355, 0.012, 0.82, plate, x * 0.372, top - 0.001, -long - 0.475); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) if (x || i < 3) box(g, 0.075, 0.008, 0.022, trod, x * 0.372 + s * 0.08, top + 0.007, -long - 0.13 - i * 0.086, i % 2 ? 0.6 : -0.6); }
  const glow = kit.glow({ color: '#0c1118', emissive: light, emissiveIntensity: dir > 0 ? 0.85 : 0.5 });
  if (dir > 0) add(g, new THREE.PlaneGeometry(HALF * 2, tall + 0.1), glow, 0, top + tall / 2 + 0.05, end + 0.01).castShadow = false;
  else {
    const door = stuff('iron', '#4e6f82', { under: '#6f6058', worn: 0.4, metalness: 0.2 }), mid = end + 0.06; box(g, HALF * 2, tall + 0.1, 0.06, door, 0, top + tall / 2 + 0.05, end + 0.03); box(g, HALF * 2 - 0.1, 0.03, 0.02, glow, 0, top + 0.03, end + 0.08).castShadow = false;
    for (const y of [0.3, 1.0, 1.72]) box(g, HALF * 2 - 0.24, 0.06, 0.025, iron, 0, top + y, mid + 0.01); for (const s of [-1, 1]) { box(g, 0.055, 1.48, 0.027, iron, s * (HALF - 0.14), top + 1.01, mid + 0.011); for (let i = 0; i < 9; i++) ball(g, 0.015, trod, s * (HALF - 0.05), top + 0.2 + i * 0.2, mid); }
    add(g, new THREE.TorusGeometry(0.24, 0.028, 10, 36), brass, 0, top + 1.0, end + 0.14); const hub = cyl(g, 0.05, 0.06, 0.1, brass, 0, top + 1.0, end + 0.11, 18); hub.rotation.x = Math.PI / 2; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3; rod(g, [0, top + 1.0, end + 0.14], [Math.cos(a) * 0.24, top + 1.0 + Math.sin(a) * 0.24, end + 0.14], 0.015, brass); }
  }
  for (const s of [-1, 1]) { rod(g, [s * (HALF - 0.07), 0.92, -0.02], [s * (HALF - 0.07), top + 0.92, -long], 0.02, bright); for (const k of [0.12, 0.5, 0.88]) { rod(g, [s * HALF, top * k + 0.9, -long * k], [s * (HALF - 0.07), top * k + 0.91, -long * k], 0.011, brass); add(g, cut([[-0.045, -0.045], [0.045, -0.045], [0.045, 0.045], [-0.045, 0.045]], 0.012), brass, s * (HALF - 0.006), top * k + 0.9, -long * k); } }
  mergeInto(whole, g);
  const lamp = new THREE.PointLight(light, dir > 0 ? 3.2 : 1.6, dir > 0 ? 3 : 2.4, 1.4); lamp.position.set(0, top + (dir > 0 ? 1.5 : 0.8), -long - 0.3); whole.add(lamp);
  return whole;
}
