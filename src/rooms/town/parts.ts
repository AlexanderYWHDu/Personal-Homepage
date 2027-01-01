// What all four houses are put together from: a yard full of paint and timber, one door made four times, and the weeds round the foot of the walls.
import * as THREE from 'three';
import { mergeInto } from '../dressing.ts';
import type { Kit, P3 } from '../kit.ts';
import { own } from '../shapes.ts';
import type { Kind, Wear } from '../surface.ts';

/** A stuff and a colour of it. Every colour of the same stuff on a house is one thing to draw. */
export interface Paint { m: THREE.Material; c: THREE.Color }
export interface House {
  group: THREE.Group;
  /** 0 = dark, 1 = lit. */
  light(k: number): void;
  update?(t: number, calm: boolean): void;
}
export type Pt = [number, number];
type O = THREE.Object3D;
type Options = THREE.MeshStandardMaterialParameters & Wear;

export const { sin, cos, PI } = Math;
export const V2 = (x: number, y: number) => new THREE.Vector2(x, y);
export const poly = (pts: readonly Pt[]) => new THREE.Path(pts.map(([a, b]) => V2(a, b)));
export const rect = (x: number, y: number, w: number, h: number): Pt[] => [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]];
export const arch = (x: number, y: number, w: number, h: number, n = 8): Pt[] => [[x - w / 2, y], [x + w / 2, y], ...Array.from({ length: n + 1 }, (_, i): Pt => [x + cos(i / n * PI) * w / 2, y + h - w / 2 + sin(i / n * PI) * w / 2])];
/** The shape plaster leaves when it lets go. */
export const blot = (x: number, y: number, rx: number, ry: number, R: () => number, n = 11): Pt[] => Array.from({ length: n }, (_, i): Pt => { const a = i / n * PI * 2, k = 0.62 + R() * 0.5; return [x + cos(a) * rx * k, y + sin(a) * ry * k]; });

/** `low`: how high the ground is at a spot of the house's own floor plan. */
export function yard(kit: Kit, seed: number, base: number, low: (x: number, z: number) => number) {
  const heap = new THREE.Group(), R = own(seed), made = new Map<string, THREE.Material>(), lamps: ((k: number) => void)[] = [], windows: [...P3, number][] = [], panes = new Set<THREE.Material>(), group = new THREE.Group();
  const of = (kind: Kind, o: Options = {}) => (hex: string, k = 1): Paint => {
    const key = kind + JSON.stringify(o); let m = made.get(key); if (!m) made.set(key, m = kit.stuff(kind, '#ffffff', { vertexColors: true, foot: 0.4, ground: base, ...o }));
    return { m, c: new THREE.Color(hex).multiplyScalar(k) };
  };
  /** Colours a shape, all over or point by point. */
  const dye = (g: THREE.BufferGeometry, c: THREE.Color | ((x: number, y: number, z: number, to: THREE.Color) => void)) => {
    const p = g.attributes.position!, a = new Float32Array(p.count * 4).fill(1), t = new THREE.Color(); for (let i = 0; i < p.count; i++) { if (typeof c === 'function') c(p.getX(i), p.getY(i), p.getZ(i), t); (typeof c === 'function' ? t : c).toArray(a, i * 4); } g.setAttribute('color', new THREE.BufferAttribute(a, 4)); return g;
  };
  const dyed = <T extends THREE.Mesh>(mesh: T, p: Paint): T => { if (!mesh.geometry.attributes.color) dye(mesh.geometry, p.c); return mesh; };
  const add = (p: O, g: THREE.BufferGeometry, k: Paint, x = 0, y = 0, z = 0, ry = 0) => dyed(kit.add(p, g, k.m, x, y, z, ry), k);
  const box = (p: O, w: number, h: number, d: number, k: Paint, x: number, y: number, z: number, ry = 0) => dyed(kit.box(p, w, h, d, k.m, x, y, z, ry), k);
  const cyl = (p: O, a: number, b: number, h: number, k: Paint, x: number, y: number, z: number, seg = 14) => dyed(kit.cyl(p, a, b, h, k.m, x, y, z, seg), k);
  const ball = (p: O, r: number, k: Paint, x: number, y: number, z: number) => dyed(kit.ball(p, r, k.m, x, y, z), k);
  const rod = (p: O, a: P3, b: P3, r: number, k: Paint, r2 = r) => dyed(kit.rod(p, a, b, r, k.m, r2), k);
  const spot = (p: O, x: number, y: number, z: number, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
  /** A flat front with real holes in it. Its face is at z, its thickness goes in. */
  const plate = (p: O, k: Paint, out: readonly Pt[], holes: readonly (readonly Pt[])[], depth: number, x: number, y: number, z: number, bevel = 0) => {
    const s = new THREE.Shape(out.map(([a, b]) => V2(a, b))); s.holes.push(...holes.map(poly)); return add(p, new THREE.ExtrudeGeometry(s, { depth, curveSegments: 14, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 }), k, x, y, z);
  };
  /** A pipe or a rope through these points. */
  const bent = (p: O, pts: readonly P3[], r: number, k: Paint, steps = 14, sides = 6) => add(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))), steps, r, sides), k);
  /** A board that laps over the one below: it stands out at the bottom. */
  const lap = (p: O, w: number, h: number, d: number, k: Paint, x: number, y: number, z: number, out = 0.032) => { const g = new THREE.BoxGeometry(w, h, d), a = g.attributes.position!; for (let i = 0; i < a.count; i++) if (a.getY(i) < 0) a.setXYZ(i, a.getX(i) + Math.sign(a.getX(i)) * out, a.getY(i), a.getZ(i) + Math.sign(a.getZ(i)) * out); return add(p, g, k, x, y, z); };

  /** Glass, a bulb, a blank board: something that is one colour in the dark and another when somebody is in. The stuff stays the same, only the numbers change. */
  const glow = ({ dark = '#04090c', sheen = '#16384a', cold = 0.2, body = '#5a3010', warm = '#ff9d3a', bright = 0.85 }: { dark?: string; sheen?: string; cold?: number; body?: string; warm?: string; bright?: number } = {}): Paint => {
    const m = kit.glow({ color: dark, emissive: sheen, emissiveIntensity: cold, roughness: 1 }), a = [dark, sheen, body, warm].map((h) => new THREE.Color(h)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color];
    lamps.push((k) => { m.color.lerpColors(a[0], a[2], k); m.emissive.lerpColors(a[1], a[3], Math.min(1, k * 1.6)); m.emissiveIntensity = cold + (bright - cold) * k; }); return { m, c: new THREE.Color(1, 1, 1) };
  };

  // The one who came after the four builders and hung the same door in every one of them
  const wood = of('painted', { worn: 0.45, under: '#a39274', stain: '#241f1c' }), metal = of('brass', { worn: 0.6, under: '#6f9a86', stain: '#3f5a4c' }), stone = of('stone', { worn: 0.45, under: '#99977f', stain: '#333a34' }), leaf = of('grass', { stain: '#2f3c26', foot: 0 }), glass = glow(); panes.add(glass.m);
  /** 0.68 × 1.45, a round brass-rimmed pane, two sunk panels, and a sill absurdly high for a house that stands on grass. */
  const door = (p: O, x: number, y: number, z: number, color: string) => {
    const D = spot(p, x, y, z), work = new THREE.Group(), coat = wood(color), sunk = wood(color, 0.42), frame = wood('#c3b697'), brass = metal('#b8924a'), dark = wood('#14191a'); D.userData.part = 'door';
    box(work, 0.7, 1.5, 0.05, dark, 0, 0.8, 0.02); box(work, 0.68, 1.45, 0.06, coat, 0, 0.845, -0.02);
    for (const s of [-1, 1]) box(work, 0.085, 1.56, 0.17, frame, s * 0.385, 0.8, -0.03); box(work, 0.92, 0.1, 0.21, frame, 0, 1.62, -0.05);
    for (const [yy, h] of [[0.38, 0.4], [0.76, 0.22]] as const) { box(work, 0.48, h, 0.02, sunk, 0, yy, -0.05); box(work, 0.52, 0.03, 0.035, coat, 0, yy + h / 2 + 0.012, -0.055); for (const s of [-1, 1]) box(work, 0.03, h, 0.035, coat, s * 0.245, yy, -0.055); }
    cyl(work, 0.135, 0.135, 0.03, glass, 0, 1.2, -0.055, 20).rotation.x = PI / 2; add(work, new THREE.TorusGeometry(0.145, 0.034, 8, 24), brass, 0, 1.2, -0.065);
    box(work, 0.06, 0.2, 0.02, brass, -0.27, 0.82, -0.058); ball(work, 0.035, brass, -0.27, 0.8, -0.09); box(work, 0.86, 0.12, 0.24, wood('#8a8878'), 0, 0.06, -0.07); box(work, 0.6, 0.014, 0.2, brass, 0, 0.125, -0.08);
    D.userData.pending = work; return D;
  };
  const step = (p: O, x: number, z: number, y = 0.1, w = 1.05) => { box(p, w, 0.5, 0.42, stone('#8b8f86'), x, y - 0.25, z); box(p, w + 0.3, 0.5, 0.42, stone('#7b807a'), x, y - 0.36, z - 0.3); };
  /** Dark earth, a few stones and the grass nobody cuts, along these points: nothing looks set down on top. */
  const skirt = (p: O, pts: readonly Pt[]) => pts.slice(0, -1).forEach(([x, z], i) => {
    const n = pts[i + 1]!, L = Math.hypot(n[0] - x, n[1] - z), N = Math.ceil(L / 0.2);
    for (let k = 0; k < N; k++) {
      const t = (k + R() * 0.7) / N, X = x + (n[0] - x) * t + (R() - 0.5) * 0.14, Z = z + (n[1] - z) * t + (R() - 0.5) * 0.14, Y = low(X, Z);
      if (R() < 0.34) { const g = new THREE.DodecahedronGeometry(0.07 + R() * 0.09, 0).scale(1.3, 0.75, 1).rotateY(R() * 6); add(p, g, stone(R() < 0.5 ? '#858a80' : '#6d7470'), X, Y + 0.01, Z); }
      for (let j = 0; j < 5; j++) { const h = 0.2 + R() * 0.26, g = new THREE.ConeGeometry(0.02, h, 3, 1).translate(0, h / 2, 0).rotateX(0.1 + R() * 0.5).rotateZ((R() - 0.5) * 0.8); add(p, g, leaf(['#64733f', '#8d8a50', '#55673a'][j % 3]!), X + (R() - 0.5) * 0.22, Y - 0.02, Z + (R() - 0.5) * 0.14).castShadow = false; }
    }
  });
  const barrel = (p: O, x: number, z: number) => {
    const y = low(x, z) - 0.03, g = new THREE.LatheGeometry([V2(0.001, 0), V2(0.2, 0), V2(0.245, 0.2), V2(0.255, 0.36), V2(0.24, 0.54), V2(0.205, 0.72), V2(0.17, 0.72), V2(0.17, 0.66), V2(0.001, 0.66)], 14); add(p, g, wood('#7a6348'), x, y, z);
    for (const [h, r] of [[0.12, 0.236], [0.36, 0.262], [0.6, 0.234]] as const) cyl(p, r, r, 0.05, stone('#3a4446'), x, y + h, z, 14);
  };
  const crate = (p: O, x: number, y: number, z: number, s: number, ry = 0, color = '#a49a84') => {
    const c = spot(p, x, y, z, ry); box(c, s * 0.94, s * 0.94, s * 0.94, wood('#14191a'), 0, s / 2, 0); for (let i = 0; i < 3; i++) box(c, s, s * 0.27, s, wood(color, 0.9 + i * 0.08), 0, s * (0.16 + i * 0.34), 0); for (const a of [-1, 1]) box(c, s * 0.14, s, 0.03, wood(color), a * s * 0.43, s / 2, -s / 2 - 0.012);
  };

  /** Everything that has been made is put together, one mesh for each stuff, and the house is ready to be lit. */
  const finish = (): House => {
    const doors: THREE.Object3D[] = []; heap.updateMatrixWorld(true); heap.traverse((o) => { if (o.userData.part === 'door') doors.push(o); });
    for (const D of doors) { const work = D.userData.pending as THREE.Group, at = new THREE.Group(); delete D.userData.pending; at.userData.part = 'door'; at.applyMatrix4(D.matrixWorld); mergeInto(at, work); D.removeFromParent(); group.add(at); }
    mergeInto(group, heap); group.traverse((o) => { if (o instanceof THREE.Mesh) { if (panes.has(o.material as THREE.Material)) o.userData.part = 'pane'; if (o.material === leaf('#fff').m) o.castShadow = false; } }); group.userData.windows = windows;
    return { group, light(k) { for (const l of lamps) l(k); } };
  };
  return { kit, R, group, heap, low, of, dye, add, box, cyl, ball, rod, spot, plate, bent, lap, glow, lamps, door, step, skirt, barrel, crate, wood, metal, stone, leaf, glass, panes, windows, finish };
}
export type Yard = ReturnType<typeof yard>;
