// How you leave a room: across the floor to a door, down through a hatch, up a ladder or a flight of stairs.
import type { Pose } from './camera.ts';

type Vec = [number, number, number];
/** What a hotspot says about itself when it leads somewhere: `userData.way`. */
export interface Way {
  kind: 'door' | 'hatch' | 'ladder' | 'stairs';
  /** Moves whatever has to move out of the way, 0…1. */
  open?(k: number): void;
  /** How high the ceiling is that the ladder goes through; how far up (or down, below 0) the stairs go. */
  rise?: number;
}
export interface Step extends Pose { pitch: number; /** how much of the light has gone, 0…1 */ dim: number; open: number }

export const WAY_MS: Record<Way['kind'], number> = { door: 1000, hatch: 3000, ladder: 2100, stairs: 3400 };
/** How far above or below the floor you come out at the other end. */
export const landing = ({ kind, rise = 0 }: Way): number => (kind === 'hatch' ? 0.95 : kind === 'ladder' ? -1.25 : kind === 'stairs' ? -Math.sign(rise) * 0.55 : 0);

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (a: number, b: number, k: number) => { const s = clamp((k - a) / (b - a)); return s * s * (3 - 2 * s); };
const mix = (a: number, b: number, s: number) => a + (b - a) * s;
const TAU = Math.PI * 2;

/** The way through something standing at `at` and facing along `yaw`, for somebody who is at `from`. Goes from k = 0 to 1. */
export function walk(way: Way, at: Vec, yaw: number, from: Pose): (k: number) => Step {
  const [ex, ey, ez] = from.eye, [x, y, z] = at, nx = Math.sin(yaw), nz = Math.cos(yaw);
  /** Turns to `to` the short way round. */
  const face = (to: number, s: number) => { let d = (to - from.yaw) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return from.yaw + d * s; };
  const towards = Math.atan2(ex - x, ez - z), far = Math.hypot(ex - x, ez - z);
  if (way.kind === 'door') {
    const go = far > 5 ? 0.5 : Math.max(0, far - 0.8) / Math.max(far, 0.01);
    return (k) => { const s = ease(0, 1, k); return { eye: [mix(ex, mix(ex, x, go), s), ey, mix(ez, mix(ez, z, go), s)], yaw: face(towards, ease(0, 0.6, k)), pitch: 0, dim: ease(0.5, 0.95, k), open: ease(0.12, 0.75, k) }; };
  }
  if (way.kind === 'hatch') {
    const near: Vec = [x + nx * 0.98, ey - 0.12, z + nz * 0.98], down = (e: Vec) => Math.atan2(e[1] - y, Math.max(0.05, Math.hypot(e[0] - x, e[2] - z)));
    return (k) => {
      const come = ease(0, 0.3, k), over = ease(0.46, 0.66, k), sink = ease(0.6, 1, k), rung = Math.sin(sink * Math.PI * 7) * 0.022 * (sink > 0 && sink < 1 ? 1 : 0);
      const eye: Vec = [0, 2].reduce<Vec>((e, i) => { e[i as 0 | 2] = mix(mix(from.eye[i]!, near[i]!, come), at[i]! + (i ? nz : nx) * 0.2, over); return e; }, [0, mix(mix(ey, near[1], come), -0.75, sink) + rung, 0]);
      return { eye, yaw: face(yaw, come), pitch: mix(-down(near) * come, -0.42, sink) - over * (1 - sink) * 0.35, dim: ease(0.84, 1, k), open: ease(0.16, 0.5, k) };
    };
  }
  if (way.kind === 'ladder') {
    const top = (way.rise ?? 2.6) - 0.12;
    return (k) => {
      const come = ease(0, 0.34, k), climb = ease(0.3, 1, k), rung = Math.sin(climb * Math.PI * 7) * 0.02;
      return { eye: [mix(ex, x + nx * 0.62, come), mix(ey, top, climb) + rung, mix(ez, z + nz * 0.62, come)], yaw: face(yaw, come), pitch: come * 0.75 * (1 - climb * 0.35), dim: ease(0.7, 1, k), open: climb };
    };
  }
  const rise = way.rise ?? 1.4, run = Math.abs(rise) * 1.45, stand = 1.25;
  return (k) => {
    const come = ease(0, 0.42, k), go = clamp((k - 0.38) / 0.62), on = go * go * (1.6 - 0.6 * go), out = mix(stand, -run, on), climb = clamp((stand - 0.45 - out) / (stand - 0.45 + run));
    return { eye: [mix(ex, x + nx * out, come), ey + rise * climb + Math.abs(Math.sin(climb * Math.PI * 6)) * 0.03, mix(ez, z + nz * out, come)], yaw: face(yaw, come), pitch: (rise > 0 ? 0.16 : -0.4) * ease(0.1, 0.45, k), dim: ease(0.8, 1, k), open: ease(0.08, 0.42, k) };
  };
}
