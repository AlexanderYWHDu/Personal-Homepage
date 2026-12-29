import type { View } from '../rooms/types.ts';

type Vec = [number, number, number];
export interface Pose { yaw: number; eye: Vec }
export interface Rig { readonly view: number; turn(dir: -1 | 1, now: number): void; at(now: number): Pose }

const TAU = Math.PI * 2;
const ease = (k: number) => k * k * (3 - 2 * k);

/** Fixed viewpoints with an eased turn between them. A turn made mid-turn starts from wherever the camera is. */
export function createRig(views: View[], duration: number, start: { view: number; /** how far above the floor you come in */ drop: number; now: number } = { view: 0, drop: 0, now: -Infinity }): Rig {
  let view = views[start.view] ? start.view : 0, began = start.now;
  let to: Pose = { yaw: views[view]!.yaw, eye: views[view]!.eye }, from: Pose = { yaw: to.yaw, eye: [to.eye[0], to.eye[1] + start.drop, to.eye[2]] };

  const at = (now: number): Pose => {
    const k = duration <= 0 ? 1 : Math.min(1, Math.max(0, (now - began) / duration));
    if (k >= 1) return to;
    const s = ease(k), mix = (a: number, b: number) => a + (b - a) * s;
    return { yaw: mix(from.yaw, to.yaw), eye: from.eye.map((v, i) => mix(v, to.eye[i]!)) as Vec };
  };
  return {
    get view() { return view; },
    at,
    turn(dir, now) {
      if (views.length < 2) return;
      from = at(now);
      view = (view + dir + views.length) % views.length;
      const v = views[view]!;
      // Aim relative to the last target, so quick clicks add up and one click is never a full spin.
      let d = (v.yaw - to.yaw) % TAU;
      if (d > Math.PI) d -= TAU;
      if (d < -Math.PI) d += TAU;
      if (Math.abs(Math.abs(d) - Math.PI) < 1e-6) d = -dir * Math.PI;     // straight behind: go the way that was asked
      to = { yaw: to.yaw + d, eye: v.eye };
      began = now;
    },
  };
}
