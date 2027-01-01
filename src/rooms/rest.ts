// Rest: a wooden metronome asleep under a dust sheet. Its arm is its face, and the one eye on the weight is shut.
import * as THREE from 'three';
import { buildChassis } from './chassis.ts';
import type { Kit, P3 } from './kit.ts';
import type { Mood } from './types.ts';

const FOOT = 0.66, TALL = 0.98, LOW = 0.36, TOP = 0.15;           // the case: where it starts, how high, half as wide at the foot and at the top

export function buildRest(kit: Kit, parent: THREE.Object3D): { update(t: number, mood: Mood, playing: boolean): void } {
  const { stuff, add, box, cyl, ball, rod } = kit;
  const wood = stuff('wood', '#7f4a30', { worn: 0.55, under: '#b98a62', roughness: 0.5 }), dark = stuff('wood', '#3f2a24', { worn: 0.5, dust: 0.45 }), pale = stuff('painted', '#d6c7a4', { worn: 0.35, under: '#9a805c' }), brass = stuff('brass', '#b98f48', { worn: 0.7 }), black = stuff('iron', '#1d1815', { worn: 0.1 });
  const sheet = stuff('cloth', '#aca2b6', { worn: 0.2, under: '#cfc4c0', stain: '#6e6470', dust: 0.45 });
  const { body } = buildChassis(kit, parent);

  // The case: four sloping sides on a plinth, a lid, and an open front with a scale down the middle
  const shell = add(body, new THREE.CylinderGeometry(TOP * Math.SQRT2, LOW * Math.SQRT2, TALL, 4, 1), wood, 0, FOOT + TALL / 2, 0); shell.geometry.rotateY(Math.PI / 4); shell.scale.z = 0.82;
  box(body, 0.82, 0.08, 0.7, dark, 0, FOOT - 0.02, 0); box(body, 0.34, 0.05, 0.3, dark, 0, FOOT + TALL + 0.02, 0); ball(body, 0.03, brass, 0, FOOT + TALL + 0.06, 0);
  const front = new THREE.Group(); front.position.set(0, FOOT + 0.04, LOW * 0.82); front.rotation.x = -Math.atan((LOW - TOP) * 0.82 / TALL); body.add(front);
  const face = new THREE.Shape([[-0.27, 0.05], [0.27, 0.05], [0.115, 0.86], [-0.115, 0.86]].map(([x, y]) => new THREE.Vector2(x, y))); add(front, new THREE.ShapeGeometry(face), dark, 0, 0, 0.006).castShadow = false;
  box(front, 0.09, 0.72, 0.01, pale, 0, 0.47, 0.012); for (let i = 0; i < 12; i++) box(front, i % 3 ? 0.03 : 0.055, 0.006, 0.004, black, 0, 0.18 + i * 0.053, 0.019);
  cyl(front, 0.03, 0.03, 0.05, brass, 0, 0.1, 0.03, 20).rotation.x = Math.PI / 2;
  const key = rod(body, [LOW * 0.86, FOOT + 0.2, 0], [LOW * 0.86 + 0.12, FOOT + 0.2, 0], 0.014, brass); key.castShadow = false; box(body, 0.012, 0.1, 0.045, brass, LOW * 0.86 + 0.12, FOOT + 0.2, 0);

  const arm = new THREE.Group(); arm.userData.part = 'arm'; arm.position.set(0, 0.1, 0.045); front.add(arm);
  rod(arm, [0, -0.05, 0], [0, 0.86, 0], 0.011, brass);
  const weight = new THREE.Shape([[-0.085, -0.1], [0.085, -0.1], [0.125, 0.1], [-0.125, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)));
  const head = add(arm, new THREE.ExtrudeGeometry(weight, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }), brass, 0, 0.53, -0.01); head.castShadow = false;
  const lid = new THREE.CatmullRomCurve3([[-0.07, 0.02], [-0.035, -0.012], [0, -0.022], [0.035, -0.012], [0.07, 0.02]].map(([x, y]) => new THREE.Vector3(x, y, 0))); add(arm, new THREE.TubeGeometry(lid, 24, 0.0085, 8), black, 0, 0.535, 0.056).castShadow = false;
  for (const x of [-0.042, 0, 0.042]) rod(arm, [x, 0.52 - (0.05 - Math.abs(x)) * 0.12, 0.056], [x * 1.25, 0.488, 0.058], 0.005, black).castShadow = false;

  // The sheet: over the top and down the back like a hood, open in front, longer on one side
  const cloth = new THREE.Group(); cloth.position.y = FOOT; body.add(cloth);
  const KNEE = { x: Math.cos(0.55), z: Math.sin(0.55) }, NU = 96, NV = 28, geo = new THREE.PlaneGeometry(1, 1, NU, NV), at = geo.attributes.position!;
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) + 0.5, v = 0.5 - at.getY(i), gap = 0.95 * Math.max(0, (v - 0.2) / 0.8) ** 0.7, a = gap + u * (Math.PI * 2 - gap * 2);   // 0 is straight ahead
    const hem = -0.13 + Math.sin(a * 0.5 + 0.7) * 0.13 + Math.sin(a * 7) * 0.02, peak = TALL + 0.115, y = v < 0.2 ? peak - (v / 0.2) ** 2 * 0.05 : peak - 0.05 - (v - 0.2) / 0.8 * (peak - 0.05 - hem);
    const side = v < 0.2 ? (v / 0.2) * (TOP + 0.065) : TOP + 0.065 + (LOW - TOP + 0.075) * Math.min(1, (v - 0.2) / 0.62), square = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), round = 0.45 + 0.55 * square;
    const fold = 1 + (Math.sin(a * 11 + v * 2.2) * 0.05 + Math.sin(a * 5 + 1.3) * 0.045) * Math.max(0, v - 0.15);
    let x = Math.sin(a) * side * round * fold, z = Math.cos(a) * side * round * fold * 0.92;
    // It lies over both knees, and on its long side down the outside of the leg
    { const s = Math.sign(x), far = s * x * KNEE.x + z * KNEE.z, by = z * KNEE.x - s * x * KNEE.z, over = 0.585 + Math.max(0, 0.06 - y) * 0.15 - by * by * 3 - Math.max(0, y - 0.06) ** 2 * 8 - far; if (over > 0) { x += s * over * KNEE.x; z += over * KNEE.z; } }
    // In front it hangs clear of the weight, which swings behind it
    z += Math.max(0, 0.43 - y * 0.176 - z) * Math.min(1, Math.max(0, z / 0.2)) * Math.min(1, Math.max(0, (peak - 0.05 - y) / 0.1));
    at.setXYZ(i, x, y, z);
  }
  // Two skins back to back, since you see into it: thrown over from outside, and its lining
  const uv = geo.attributes.uv!, skins = new THREE.BufferGeometry(), here = Array.from(at.array), faces = Array.from(geo.index!.array), weave = Array.from({ length: at.count }, (_, i) => [uv.getX(i) * 2.2, uv.getY(i) * 1.3, 0, 0]).flat();
  skins.setAttribute('position', new THREE.Float32BufferAttribute([...here, ...here], 3)); skins.setAttribute('grain', new THREE.Float32BufferAttribute([...weave, ...weave], 4)); skins.setIndex([...faces, ...faces.map((k) => k + at.count).reverse()]);
  geo.dispose(); skins.computeVertexNormals(); add(cloth, skins, sheet, 0, 0, 0);
  // Two hands that came out to pull it closer, and stayed there
  for (const s of [-1, 1]) { const hand: P3 = [s * 0.27, 0.3, 0.36]; rod(cloth, [s * 0.36, 0.24, 0.2], hand, 0.024, dark); ball(cloth, 0.045, brass, ...hand); for (const k of [-1, 0, 1]) rod(cloth, hand, [s * 0.27 - s * 0.045, 0.3 + k * 0.03, 0.385], 0.012, brass).castShadow = false; }

  let wide = 0.16, last: number | undefined;
  return {
    update(t, { calm, talking }, playing) {
      const dt = Math.min(0.1, Math.max(0, t - (last ?? t))); last = t;
      if (calm) { arm.rotation.z = 0; cloth.scale.set(1, 1, 1); body.rotation.z = 0; return; }
      wide += ((talking ? 0 : playing ? 0.3 : 0.16) - wide) * Math.min(1, dt * 2.4);
      const breath = Math.sin(t * 0.95);
      arm.rotation.z = Math.sin(t * (playing ? 2.6 : 0.95)) * wide;
      cloth.scale.set(1 + breath * 0.012, 1 + breath * 0.022, 1 + breath * 0.018); body.rotation.z = Math.sin(t * 0.475) * 0.012;
    },
  };
}
