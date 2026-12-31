// A bandstand that somebody closed in, with a horn in flower on its roof. Every face was painted with whatever was left in the tin.
import * as THREE from 'three';
import { cos, PI, sin, V2, type House, type Yard } from './parts.ts';

const R8 = 1.35, SIDE = R8 * cos(PI / 8), TOP = 1.95, MID = 1.13, HOLE = 0.41;
const BELL = [[1.62, -0.03], [1.44, 0.05], [1.22, 0.17], [0.98, 0.34], [0.77, 0.55], [0.56, 0.79], [0.38, 1.0], [0.23, 1.13], [0.13, 1.17]] as const;

export function recordShop(y: Yard): House {
  const { R, heap: g, add, box, cyl, rod, plate, bent, spot, dye, wood, metal, stone, windows } = y, iron = y.of('iron', { under: '#56646a', stain: '#5a2f1c' }), copper = y.of('iron', { under: '#84ae9a', stain: '#2a4442', worn: 0.5, metalness: 0.2 });
  const cream = wood('#cbbf9f'), black = wood('#14191a');
  cyl(g, 1.5, 1.52, 0.62, stone('#7b807a'), 0, -0.09, 0, 8); cyl(g, 1.44, 1.44, 0.06, cream, 0, 0.235, 0, 8); cyl(g, 1.2, 1.2, 1.8, black, 0, 1.08, 0, 8);
  const faces = Array.from({ length: 8 }, (_, i) => { const t = PI / 8 + i * PI / 4; return spot(g, sin(t) * SIDE, 0, -cos(t) * SIDE, -t); });         // face 0 has the window, face 7 the door
  // Upright boards, cut round the window, flaked to grey wood near the ground
  const paints = ['#4b8078', '#40706e', '#6d9484', '#4b8078', '#8a8878', '#40706e', '#5f8f7e', '#5b8c80'].map((c) => new THREE.Color(c)), bare = new THREE.Color('#a29a84');
  faces.forEach((f, i) => { for (let k = 0; k < 6; k++) {
    const b = 1.03 / 6, x0 = -0.515 + k * b + 0.005, x1 = x0 + b - 0.01, deep = 0.05 + R() * 0.035, shade = 0.82 + R() * 0.34, low = 0.42 + R() * 0.3, xs = Array.from({ length: 7 }, (_, j) => x0 + (x1 - x0) * j / 6), dip = (x: number) => Math.sqrt(Math.max(0, HOLE * HOLE - x * x)), cut = i === 0 && Math.min(Math.abs(x0), Math.abs(x1)) < HOLE;
    const parts = cut ? [[...xs.map((x) => V2(x, MID + dip(x))), V2(x1, TOP), V2(x0, TOP)], [V2(x0, low), V2(x1, low + 0.05), ...[...xs].reverse().map((x) => V2(x, MID - dip(x)))], [V2(x0, 0.22), V2(x1, 0.22), V2(x1, low + 0.05), V2(x0, low)]] : [[V2(x0, low), V2(x1, low + 0.05), V2(x1, TOP), V2(x0, TOP)], [V2(x0, 0.22), V2(x1, 0.22), V2(x1, low + 0.05), V2(x0, low)]];
    parts.forEach((pts, n) => { const e = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: deep + 0.04, bevelEnabled: false }).translate(0, 0, -deep); dye(e, (n === parts.length - 1 && (k + i) % 3 ? bare : paints[i]!).clone().multiplyScalar(shade)); add(f, e, cream); });
  } });
  for (let i = 0; i < 8; i++) {                                    // the old columns, each with its bracket
    const a = i * PI / 4, p = spot(g, sin(a) * 1.37, 0, -cos(a) * 1.37, -a); box(p, 0.13, 1.73, 0.14, cream, 0, 1.085, 0); box(p, 0.21, 0.16, 0.21, cream, 0, 0.3, 0); box(p, 0.2, 0.07, 0.2, cream, 0, 1.62, 0);
    plate(p, cream, [[0, 0], [0.24, 0], [0.13, -0.05], [0.05, -0.15], [0, -0.32]], [], 0.07, -0.035, TOP - 0.03, -0.07).rotation.y = PI / 2;
  }
  {
    const f = faces[0]!, brass = metal('#b8924a'); add(f, new THREE.CircleGeometry(0.44, 36), y.glass, 0, MID, 0.05, PI); f.updateWorldMatrix(true, false); windows.push([...new THREE.Vector3(0.2, MID + 0.2, -0.05).applyMatrix4(f.matrixWorld).toArray(), f.rotation.y]);
    const well = add(f, new THREE.CylinderGeometry(0.42, 0.42, 0.14, 32, 1, true).scale(-1, 1, 1), wood('#4a4034'), 0, MID, -0.02); well.rotation.x = PI / 2; well.geometry.setIndex([...well.geometry.index!.array].map((_, i, all) => all[i - i % 3 + [0, 2, 1][i % 3]!]!)); well.geometry.computeVertexNormals();
    add(f, new THREE.TorusGeometry(0.43, 0.06, 8, 32), brass, 0, MID, -0.085); box(f, 0.055, 0.82, 0.05, black, 0, MID, 0.0); box(f, 0.82, 0.055, 0.05, black, 0, MID, 0.0);
    const hood = new THREE.Shape(), arc = (r: number, i: number) => { const a = PI * (0.14 + i / 14 * 0.72); return [cos(a) * r, sin(a) * r] as const; }; for (let i = 0; i <= 14; i++) hood[i ? 'lineTo' : 'moveTo'](...arc(0.58, i)); for (let i = 14; i >= 0; i--) hood.lineTo(...arc(0.51, i)); add(f, new THREE.ExtrudeGeometry(hood, { depth: 0.2, bevelEnabled: false }), cream, 0, MID, -0.24);
  }
  y.door(faces[7]!, 0, 0.24, -0.09, '#7a3230'); y.step(faces[7]!, 0, -0.42, 0.2, 1.0);
  // The roof: a bell of eight sheets, one of them from somewhere else, with a rolled seam on every ridge
  const line = BELL.map(([r, h]) => V2(r, h)), sheets = ['#4f7272', '#547a76', '#4a6c6e', '#5c7d74', '#6d8478', '#8a4c33', '#66806f', '#5a786c'];
  for (let i = 0; i < 8; i++) { const s = new THREE.LatheGeometry(line, 1, PI + i * PI / 4, PI / 4); s.computeVertexNormals(); add(g, s, copper(sheets[(i + 4) % 8]!), 0, TOP, 0); }
  cyl(g, 1.58, 1.4, 0.06, wood('#3a322a'), 0, TOP - 0.04, 0, 8);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; bent(g, BELL.map(([r, h]) => [sin(a) * (r + 0.01), TOP + h + 0.01, cos(a) * (r + 0.01)]), 0.035, copper('#86ab96'), 14, 5); }
  faces.forEach((_, i) => {                                       // a scalloped board under the eaves, with two scallops gone
    const t = PI / 8 + i * PI / 4, far = 1.54 * cos(PI / 8), e = spot(g, sin(t) * far, TOP - 0.07, -cos(t) * far, -t); box(e, 1.19, 0.14, 0.045, cream, 0, 0, 0);
    for (const k of [-2, -1, 0, 1, 2]) if (!(i === 7 && (k === 0 || k === -1))) add(e, new THREE.CylinderGeometry(0.115, 0.115, 0.04, 14).rotateX(PI / 2), cream, k * 0.235, -0.06, 0.004); if (i % 3 === 0) box(e, 0.12, 0.2, 0.01, copper('#7fa38f'), 0.3 - i * 0.09, -0.03, -0.026);
  });
  // The horn: eight petals, one of them dented, looking out over the rise
  cyl(g, 0.17, 0.2, 0.16, copper('#86ab96'), 0, TOP + 1.2, 0, 8);
  const H = spot(g, 0, TOP + 1.42, 0); H.rotation.set(-1.0, 0.95, 0, 'YXZ'); H.scale.setScalar(1.22);
  const N = 64, K = 16, at: number[] = [], out: number[] = [], wide = (t: number) => 0.055 + 0.07 * t + 0.5 * t ** 3.4, tall = (t: number) => 0.95 * t - (t > 0.86 ? (t - 0.86) * 0.9 : 0);
  for (let k = 0; k <= K; k++) for (let i = 0; i <= N; i++) { const t = k / K, a = i / N * PI * 2, r = wide(t) * (1 + t ** 2.2 * (Math.abs(cos(a * 4)) ** 0.55 * 0.15 - 0.1)) * (a > 3.5 && a < 4.1 ? 1 - t * t * 0.16 : 1); at.push(cos(a) * r, tall(t) + t ** 3 * 0.03 * cos(a * 8), sin(a) * r); }
  for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i, b = a + N + 1; out.push(a, b, a + 1, b, b + 1, a + 1); }
  const petals = (inside: boolean) => { const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); f.setIndex(inside ? out.map((_, i) => out[i - i % 3 + [0, 2, 1][i % 3]!]!) : out); f.computeVertexNormals(); return f; };
  add(H, petals(false), y.of('brass', { under: '#b0694a', stain: '#3d1c18', worn: 0.6, metalness: 0.15, roughness: 0.55 })('#7e3a30'));
  const throat = y.of('brass', { emissive: '#ff8a2a', emissiveIntensity: 0, metalness: 0.2, roughness: 0.55, under: '#9a6a3a', stain: '#5a3a22' })('#c79a4e'), deep = new THREE.Color('#1c0a07'), gold = throat.c, lip = new THREE.Color('#8a3a2c'), inner = petals(true);
  dye(inner, (x, h, z, c) => { const r = Math.hypot(x, z); c.lerpColors(deep, gold, THREE.MathUtils.smoothstep(h, 0.42, 0.86)); if (r > 0.52) c.lerp(lip, 0.8); }); add(H, inner, throat); y.lamps.push((k) => { (throat.m as THREE.MeshStandardMaterial).emissiveIntensity = 0.2 * k; });
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * PI / 4; bent(H, [0, 0.25, 0.5, 0.7, 0.86, 1].map((t) => { const r = wide(t) * (1 - t ** 2.2 * 0.1) + 0.004; return [cos(a) * r, tall(t), sin(a) * r]; }), 0.014, wood('#33302c'), 12, 5); }
  bent(g, [[0, TOP + 1.22, 0], [0, TOP + 1.34, 0.05], [0, TOP + 1.4, 0.04], [0, TOP + 1.42, 0]], 0.07, iron('#3a474a'), 10, 8); for (const s of [-1, 1]) rod(g, [s * 0.36 - 0.1, TOP + 0.98, -0.1 - s * 0.2], [-0.42 + s * 0.07, TOP + 1.74, -0.3 - s * 0.09], 0.026, iron('#3a474a'));
  { const h = y.low(1.34, -1.4); y.crate(g, 1.32, h, -1.42, 0.42, 0.5); y.crate(g, 1.36, h + 0.42, -1.4, 0.34, 0.15, '#cbbf9f'); } y.barrel(g, -1.5, -0.62);
  y.skirt(g, [[-1.52, 0.2], [-1.12, -1.12], [0.05, -1.62], [1.14, -1.14], [1.6, 0.2]]);
  return y.finish();
}
