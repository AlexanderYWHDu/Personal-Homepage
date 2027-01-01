// A counting house in three storeys, none of them quite square on the one below, like a pile of books. The oldest thing on the hill.
import * as THREE from 'three';
import { arch, blot, cos, PI, rect, sin, V2, poly, type House, type Yard } from './parts.ts';

const Z = -1.0;
const SLOTS = [[0.0, 0.62, 1.32], [-0.37, 0.56, 1.45], [-0.74, 0.66, 1.26]] as const;

export function bookshop(y: Yard): House {
  const { kit, R, heap: g, add, box, cyl, rod, plate, spot, dye, lap, wood, stone, windows } = y, iron = y.of('iron', { under: '#56646a', stain: '#5a2f1c' }), lime = y.of('plaster', { under: '#cfc3a0', stain: '#5c4c36', worn: 0.4, foot: 0.6 });
  const oak = wood('#4a3b30'), cream = wood('#cbbb94'), black = wood('#14191a'), spine = wood('#33261f'), blue = '#2a5a88', rope = wood('#a8926a');
  // Rubble at the bottom
  for (const [x0, z0, x1, z1] of [[-1.08, -1.08, 1.08, -1.08], [1.08, -1.08, 1.08, 1.08], [-1.08, 1.08, -1.08, -1.08]] as const) for (let row = 0; row < 3; row++) {
    const L = Math.hypot(x1 - x0, z1 - z0), flat = z0 === z1; for (let k = 0; k < L - 0.05;) { const s = Math.min(L - k, 0.26 + R() * 0.24), t = (k + s / 2) / L; box(g, flat ? s - 0.02 : 0.24, 0.22, flat ? 0.24 : s - 0.02, stone(R() < 0.5 ? '#8d897c' : '#777468', 0.8 + R() * 0.4), x0 + (x1 - x0) * t + (R() - 0.5) * 0.03, 0.18 - row * 0.23, z0 + (z1 - z0) * t + (R() - 0.5) * 0.05); k += s; }
  }
  box(g, 2.06, 0.7, 2.06, black, 0, -0.07, 0);
  // The ground floor: limewash that has let go of the brick in five places, a door, and three windows like the backs of three books
  const falls = [blot(0.3, 0.74, 0.13, 0.3, R), blot(-0.6, 0.41, 0.34, 0.085, R), blot(0.37, 2.02, 0.2, 0.07, R), blot(-0.42, 2.06, 0.3, 0.05, R)], bricks = ['#7d4a3a', '#965f48', '#6e4034'];
  plate(g, lime('#b9a983'), rect(0, 0.28, 2.0, 1.84), [...SLOTS.map(([x, b, h]) => arch(x, b, 0.22, h)), ...falls], 0.16, 0, 0, Z);
  for (let r = 0; r < 19; r++) for (let k = 0; k < 9; k++) { const x = -1 + k * 0.25 + (r % 2) * 0.125, h = 0.32 + r * 0.095; if (falls.some((f) => { const xs = f.map((p) => p[0]), hs = f.map((p) => p[1]); return x > Math.min(...xs) - 0.14 && x < Math.max(...xs) + 0.14 && h > Math.min(...hs) - 0.06 && h < Math.max(...hs) + 0.06; }) && !SLOTS.some(([sx, b, sh]) => Math.abs(x - sx) < 0.22 && h > b - 0.02 && h < b + sh + 0.04)) box(g, 0.23, 0.08, 0.1, stone(bricks[Math.floor(R() * 3)]!, 0.85 + R() * 0.35), Math.min(0.88, Math.max(-0.88, x)), h, Z + 0.09 + R() * 0.015); }
  for (const s of [-1, 1]) box(g, 0.12, 1.84, 1.86, lime('#a8976f'), s * 0.94, 1.2, Z + 0.16 + 0.93); box(g, 1.8, 1.82, 1.6, black, 0, 1.2, Z + 1.05);
  SLOTS.forEach(([x, b, h], i) => {
    box(g, 0.26, h, 0.02, y.glass, x, b + h / 2, Z + 0.15); windows.push([x, b + h * 0.36, Z, 0]); const rim = new THREE.Shape(arch(x, b - 0.01, 0.31, h + 0.055).map(([p, q]) => V2(p, q))); rim.holes.push(poly(arch(x, b, 0.21, h))); add(g, new THREE.ExtrudeGeometry(rim, { depth: 0.07, bevelEnabled: false, curveSegments: 8 }), spine, 0, 0, Z - 0.045);
    for (const k of [0.2, 0.5, 0.78]) box(g, 0.27, 0.055, 0.09, spine, x, b + h * k, Z - 0.03 + 0.02 * (i % 2)); box(g, 0.36, 0.08, 0.17, stone('#8d897c'), x, b - 0.045, Z - 0.05);
  });
  y.door(g, 0.56, 0.28, Z - 0.05, blue); y.step(g, 0.56, Z - 0.36, 0.24, 1.0);
  const walls = (p: THREE.Object3D, color: string, w: number, d: number, y0: number, y1: number, roof?: (h: number) => number) => { const n = Math.round((y1 - y0) / 0.175), hh = (y1 - y0) / n; for (let i = 0; i < n; i++) { const h = y0 + (i + 0.5) * hh, half = roof ? Math.min(w / 2, roof(h + hh / 2)) : w / 2; if (half > 0.04) lap(p, half * 2, hh + 0.012, d, wood(color, 0.78 + R() * 0.42), (R() - 0.5) * 0.012, h, 0); } };
  // The first floor, tarred, on its beam ends
  const S2 = spot(g, 0.1, 2.12, 0), F2 = -1.155; S2.rotation.set(0, 0.05, 0.026);
  for (let i = 0; i < 5; i++) box(S2, 0.13, 0.13, 0.5, oak, -0.96 + i * 0.48, 0.0, Z + 0.06); box(S2, 2.36, 0.09, 2.36, oak, 0, 0.1, 0); walls(S2, '#4a413c', 2.24, 2.24, 0.12, 1.1);
  for (const x of [-1.12, 1.12]) box(S2, 0.12, 1.0, 0.12, cream, x, 0.62, F2 + 0.02); box(S2, 1.18, 0.86, 0.05, cream, 0, 0.62, F2); box(S2, 1.02, 0.72, 0.05, black, 0, 0.62, F2 - 0.012); box(S2, 1.3, 0.07, 0.17, cream, 0, 0.17, F2 - 0.05); box(S2, 1.26, 0.07, 0.15, cream, 0, 1.07, F2 - 0.04);
  for (const s of [-1, 1]) { const sh = spot(S2, s * 0.255, 0.62 - (s > 0 ? 0 : 0.03), F2 - 0.055); sh.rotation.z = s > 0 ? 0 : -0.075; for (const x of [-0.17, -0.057, 0.057, 0.17]) box(sh, 0.108, 0.7, 0.04, wood(blue, 0.85 + R() * 0.3), x, 0, 0); for (const h of [-0.24, 0.22]) box(sh, 0.45, 0.075, 0.035, wood(blue, 1.15), 0, h, -0.03); }
  for (const r of [0.785, -0.785]) box(S2, 0.06, 0.32, 0.03, iron('#3a474a'), -0.87, 0.52, F2 - 0.035).rotation.z = r;            // a cross of iron holds it to its neighbour
  // The top: an attic under a steep roof that has begun to sag
  const S3 = spot(g, -0.04, 3.22, 0), RISE = 1.78, EAVE = 0.32, PEAK = EAVE + RISE, z0 = -1.5, z1 = 1.3, sag = (z: number) => -0.1 * (1 - ((z + 0.1) / 1.4) ** 2); S3.rotation.set(0, -0.05, -0.036);
  box(S3, 2.56, 0.1, 2.4, oak, 0, 0.04, 0); walls(S3, '#b39c74', 2.46, 2.3, 0.08, PEAK, (h) => (PEAK - h) / RISE * 1.27);
  for (const [s, out] of [[1, 0.2], [-1, 0.1]] as const) {
    const L = Math.hypot(1.27 + out, RISE * (1 + out / 1.27)), an = Math.atan2(RISE, 1.27), dx = cos(an), dy = sin(an), n = 10;
    for (let c = 0; c < n; c++) for (let z = z0 + R() * 0.03; z < z1 - 0.05;) { const wz = Math.min(z1 - z, 0.24 + R() * 0.16), slip = (c === 6 && z < -0.6 ? 0.09 : 0) + R() * 0.05, t = (c + 0.62) / n * L + slip, zc = z + wz / 2; z += wz; if (R() < 0.03 && zc > z0 + 0.4) continue; add(S3, new THREE.BoxGeometry(L / n * 1.45, 0.04, wz - 0.012), stone('#4a5d68', R() < 0.12 ? 1.5 : 0.75 + R() * 0.45), s * (dx * t), PEAK + 0.13 - dy * t + sag(zc), zc).rotation.z = s * -(an - 0.09); }
    box(S3, L, 0.07, z1 - z0 - 0.06, wood('#33302c'), s * dx * L / 2, PEAK + 0.015 - dy * L / 2, (z0 + z1) / 2 + 0.02).rotation.z = -s * an; box(S3, L + 0.02, 0.16, 0.06, cream, s * dx * L / 2, PEAK - 0.03 - dy * L / 2, z0 + 0.05).rotation.z = -s * an;
  }
  for (let i = 0; i < 9; i++) { const z = z0 + 0.13 + i * 0.32; box(S3, 0.2, 0.09, 0.33, iron('#46565a'), 0, PEAK + 0.15 + sag(z), z).rotation.x = -(sag(z + 0.1) - sag(z - 0.1)) / 0.2; }
  add(S3, new THREE.CircleGeometry(0.15, 20), black, 0, 0.42, -1.2, PI); add(S3, new THREE.TorusGeometry(0.17, 0.04, 6, 20), cream, 0, 0.42, -1.21);                                      // nobody is ever up there
  box(S3, 0.15, 0.16, 1.1, oak, 0, PEAK - 0.26, -1.55); rod(S3, [0, PEAK - 0.25, -2.0], [0, PEAK - 0.98, -2.0], 0.02, rope); cyl(S3, 0.07, 0.07, 0.06, iron('#3a474a'), 0, PEAK - 0.38, -2.0, 12).rotation.x = PI / 2; y.crate(S3, 0, PEAK - 1.34, -2.0, 0.36, 0.35, '#cbbb94'); for (const s of [-1, 1]) rod(S3, [0, PEAK - 0.92, -2], [s * 0.12, PEAK - 1.0, -2.1], 0.014, rope);
  y.barrel(g, 1.3, -0.95); y.skirt(g, [[-1.2, 1], [-1.2, -1.22], [0.05, -1.28], [1.2, -1.24], [1.26, 1]]);
  // When somebody is in, three open pages of light lie on the grass
  const at: number[] = [], tone: number[] = [], N = 12;
  SLOTS.forEach(([x], i) => { const put = (t: number, e: number) => { const lx = x + (i - 1) * -0.42 * t + e * (0.1 + t * 0.12), lz = Z - 0.62 - t * 2.0; at.push(lx, y.low(lx, lz) + 0.05, lz); const k = (1 - t) ** 1.2 * Math.min(1, t * 8 + 0.3) * 0.34; tone.push(k, k * 0.5, k * 0.16, 1); }; for (let k = 0; k < N; k++) { const a = k / N, b = (k + 1) / N; put(a, -1); put(b, -1); put(a, 1); put(a, 1); put(b, -1); put(b, 1); } });
  const pages = new THREE.BufferGeometry(); for (const [name, v, n] of [['position', at, 3], ['color', tone, 4]] as const) pages.setAttribute(name, new THREE.Float32BufferAttribute(v, n)); pages.computeVertexNormals();
  const shine = kit.glint({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), sheet = kit.add(y.group, pages, shine, 0, 0, 0); sheet.castShadow = sheet.receiveShadow = false; sheet.raycast = () => {}; sheet.userData.part = 'pages'; y.lamps.push((k) => { shine.color.setScalar(k); sheet.visible = k > 0; });
  return y.finish();
}
