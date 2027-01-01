// Whether: a big hourglass in a brass frame. Two lights float in the upper bulb, and when it talks the sand runs upwards.
import * as THREE from 'three';
import { buildChassis } from './chassis.ts';
import type { Kit, P3 } from './kit.ts';
import type { Mood } from './types.ts';

const NECK = 1.17, BULB = 0.45, WAIST = 0.028, FULL = 0.272;
/** How wide the glass is this far above or below the neck. It only ever curves inwards, so a smaller heap of the same shape still fits. */
const wide = (up: number) => { const k = Math.min(1, Math.abs(up) / BULB); return WAIST + (FULL - WAIST) * (k < 0.62 ? Math.sin(k / 0.62 * Math.PI / 2) ** 0.85 : 1 - ((k - 0.62) / 0.38) ** 2 * 0.14); };
const LOW = 0.12, HIGH = 0.9;

export function buildWhether(kit: Kit, parent: THREE.Object3D): { update(t: number, mood: Mood): void; /** how much of the sand is in the upper bulb, 0 to 1 */ sand(): number } {
  const { mat, stuff, add, cyl, rod, ball } = kit;
  const brass = stuff('brass', '#b98f48', { worn: 0.3, relief: 1.5 }), rim = stuff('brass', '#d3aa5a', { worn: 0.95, roughness: 0.3 }), dark = stuff('wood', '#3a2719', { worn: 0.7, under: '#8a5f3c' }), sand = mat('#dba24a', { roughness: 1, relief: 3, emissive: '#7a4d14', emissiveIntensity: 0.35 });
  const { body, beat } = buildChassis(kit, parent);
  const lathe = (points: [number, number][], m: THREE.Material, y: number, p: THREE.Object3D = body) => add(p, new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), 40), m, 0, y, 0);

  // Two plates and four posts
  for (const [y, s] of [[NECK - BULB - 0.035, 1], [NECK + BULB + 0.035, -1]] as const) {
    cyl(body, 0.37, 0.37, 0.05, dark, 0, y, 0, 44); add(body, new THREE.TorusGeometry(0.37, 0.022, 10, 48), rim, 0, y, 0).rotation.x = Math.PI / 2; cyl(body, 0.27, 0.29, 0.02, brass, 0, y + s * 0.03, 0, 40);
  }
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, x = Math.cos(a) * 0.33, z = Math.sin(a) * 0.33; rod(body, [x, NECK - BULB, z], [x, NECK + BULB, z], 0.017, brass); ball(body, 0.032, rim, x, NECK, z); }
  add(body, new THREE.TorusGeometry(WAIST + 0.016, 0.014, 8, 24), brass, 0, NECK, 0).rotation.x = Math.PI / 2;

  // The sand first, then the glass over it
  const upper = lathe([[0, 0], ...Array.from({ length: 9 }, (_, i): [number, number] => { const h = (i + 1) / 9 * 0.29; return [wide(h) * 0.94, h]; }), [0.1, 0.275], [0, 0.265]], sand, NECK);
  const lower = lathe([[wide(BULB) * 0.94, 0], [0.245, 0.04], [0.248, 0.13], [0.14, 0.22], [0.04, 0.275], [0, 0.285]], sand, NECK - BULB);
  const stream = cyl(body, 0.007, 0.007, 1, sand, 0, 0, 0, 8), grains = Array.from({ length: 5 }, () => ball(body, 0.012, sand, 0, 0, 0));
  for (const o of [upper, lower, stream, ...grains]) o.castShadow = false;
  const glass = lathe(Array.from({ length: 33 }, (_, i): [number, number] => { const h = (i / 16 - 1) * BULB; return [wide(h), h]; }), mat('#7fb79b', { transparent: true, opacity: 0.13, roughness: 0.08, depthWrite: false, side: THREE.DoubleSide }), NECK);
  glass.castShadow = glass.receiveShadow = false; glass.renderOrder = 2;

  const glow = kit.glow({ color: '#3a2c14', emissive: '#ffd27a', emissiveIntensity: 1.15 });
  const eyes = [-1, 1].map((s) => { const e = ball(body, 0.036, glow, s * 0.088, NECK + 0.355, 0.15); e.castShadow = false; return e; });

  // The question on top of it all
  const top = new THREE.Group(); top.position.y = NECK + BULB + 0.06; body.add(top); ball(top, 0.034, brass, 0, 0.035, 0);
  const hook = new THREE.CatmullRomCurve3(([[0, 0.1, 0], [0, 0.17, 0], [0.055, 0.23, 0], [0.095, 0.3, 0], [0.065, 0.375, 0], [-0.01, 0.4, 0], [-0.08, 0.36, 0], [-0.1, 0.29, 0]] satisfies P3[]).map((p) => new THREE.Vector3(...p)));
  add(top, new THREE.TubeGeometry(hook, 40, 0.024, 10), brass, 0, 0, 0); ball(top, 0.024, brass, 0, 0.1, 0); ball(top, 0.03, brass, -0.1, 0.285, 0);

  /** An arm that ends in an open hand: the gesture that goes with “isn’t it?” */
  const arms = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * 0.37, NECK + 0.14, 0.04); body.add(g);
    const elbow: P3 = [s * 0.13, -0.24, 0.03]; ball(g, 0.046, brass, 0, 0, 0); rod(g, [0, 0, 0], elbow, 0.022, dark); ball(g, 0.036, brass, ...elbow);
    const fore = new THREE.Group(); fore.position.set(...elbow); g.add(fore); rod(fore, [0, 0, 0], [s * 0.05, 0.08, 0.2], 0.019, dark, 0.016);
    cyl(fore, 0.052, 0.036, 0.016, brass, s * 0.053, 0.09, 0.225, 20); for (const a of [-0.7, 0, 0.7]) rod(fore, [s * 0.053 + Math.sin(a) * 0.04, 0.095, 0.225 + Math.cos(a) * 0.04], [s * 0.053 + Math.sin(a) * 0.085, 0.125, 0.225 + Math.cos(a) * 0.085], 0.01, brass);
    return fore;
  });

  let level = 0.5, last: number | undefined;
  const pour = (dir: number, t: number) => {
    upper.scale.setScalar(Math.cbrt(level)); lower.scale.y = 0.25 + 0.75 * (1 - level);
    const from = NECK - BULB + 0.285 * lower.scale.y, long = NECK - from;
    stream.visible = dir !== 0; stream.scale.y = long; stream.position.y = from + long / 2;
    grains.forEach((g, i) => { const k = (((t * dir * 1.3 + i / 5) % 1) + 1) % 1; g.visible = dir > 0; g.position.set(Math.sin(i * 2.4) * 0.014, from + long * k, Math.cos(i * 2.4) * 0.014); });
  };
  pour(-1, 0);
  return {
    sand: () => level,
    update(t, { calm, talking }) {
      const dt = Math.min(0.1, Math.max(0, t - (last ?? t))); last = t;
      if (calm) { level = 0.5; pour(-1, 0); beat(0, true); return; }
      level = Math.min(HIGH, Math.max(LOW, level + dt * (talking ? 0.17 : -0.035)));
      pour(talking ? (level < HIGH ? 1 : 0) : level > LOW ? -1 : 0, t);
      beat(t * 0.55, false);
      eyes.forEach((e, i) => { e.position.y = NECK + 0.355 + Math.sin(t * 1.1 + i * 0.9) * 0.012; e.scale.y = t % 5.3 < 0.13 ? 0.15 : 1; });
      top.rotation.z = Math.sin(t * 0.8) * 0.05 + (talking ? Math.sin(t * 3.1) * 0.07 : 0);
      arms.forEach((a, i) => { a.rotation.x = talking ? -0.25 - Math.max(0, Math.sin(t * 2.2 + i * 2.4)) * 0.45 : Math.sin(t * 0.7 + i) * 0.04; });
    },
  };
}
