// The low cabinet that stands under a featured wall: bays full of boxes, tapes or folders, each with a rail to keep them in.
import * as THREE from 'three';
import { grained } from './surface.ts';
import type { Kit } from './kit.ts';

export interface CaseSpec { long: number; tall: number; rows: number; /** how thick the things on it are, thinnest and thickest */ thick: readonly [number, number]; colors: readonly string[]; wood: THREE.Material; back: THREE.Material; lip: THREE.Material }
const BAYS = 3, MOST = 240;

/** Stands on the parent's floor with its back to −z. */
export function buildCase({ mat, box, rnd, pick }: Kit, g: THREE.Object3D, { long, tall, rows, thick: [thin, wide], colors, wood, back, lip }: CaseSpec): void {
  box(g, long, 0.05, 0.46, wood, 0, tall, 0); box(g, long, 0.06, 0.46, back, 0, 0.05, 0); box(g, long, tall, 0.03, back, 0, tall / 2, -0.21);
  for (let i = 0; i <= BAYS; i++) box(g, 0.04, tall, 0.44, wood, (i / BAYS - 0.5) * (long - 0.04), tall / 2, 0);
  const step = (tall - 0.1) / rows, high = step - 0.08;
  const all = new THREE.InstancedMesh(grained(new THREE.BoxGeometry(1, 1, 0.34), 'y'), mat('#ffffff'), MOST), m4 = new THREE.Matrix4(), size = new THREE.Vector3(), at = new THREE.Vector3(), still = new THREE.Quaternion();
  let n = 0;
  for (let r = 0; r < rows; r++) {
    const y = 0.08 + r * step; if (r) box(g, long, 0.025, 0.42, wood, 0, y - 0.0125, 0); box(g, long, 0.03, 0.02, lip, 0, y + 0.05, 0.22);
    for (let b = 0; b < BAYS; b++) {
      const from = (b / BAYS - 0.5) * long + 0.05, to = from + long / BAYS - 0.09;
      for (let x = from; n < MOST;) {
        const w = thin + rnd() * (wide - thin), h = high * (0.92 + rnd() * 0.08); if (x + w > to) break;
        all.setMatrixAt(n, m4.compose(at.set(x + w / 2, y + h / 2, 0), still, size.set(w - 0.006, h, 1))); all.setColorAt(n++, new THREE.Color(pick(colors))); x += w;
      }
    }
  }
  all.count = n; all.receiveShadow = true; g.add(all);
}
