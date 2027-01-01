// A shed of tin with two saw teeth and a pipe that was bent once. The arm over the door is folded the way the drawing machine folds its own.
import * as THREE from 'three';
import type { P3 } from '../kit.ts';
import { cos, PI, rect, sin, type House, type Yard } from './parts.ts';

const F = -1.1, W = 2.7, E = 1.82, SILL = 0.62;
const WX = -0.47, WW = 1.44, WY = 0.92, WH = 0.72, L = WX - WW / 2, T = WX + WW / 2;
const { smoothstep, lerp } = THREE.MathUtils;

export function workshop(y: Yard): House {
  const { kit, R, heap: g, add, box, cyl, ball, rod, plate, spot, dye, wood, stone, glow, panes, windows } = y, iron = y.of('iron', { under: '#7d949c', stain: '#5a3322', worn: 0.4, roughness: 0.6, metalness: 0.2 }), tin = y.of('iron', { under: '#c4c6bc', stain: '#4e5450', worn: 0.35, metalness: 0.12, roughness: 0.62, relief: 0.5 });
  const steel = iron('#4a6a80'), dark = iron('#33403f'), orange = iron('#c07830'), galv = tin('#a3aeac'), black = wood('#14191a'), grey = wood('#8f8878');
  // Blocks up to the knee
  for (let r = 0; r < 5; r++) {
    const h = 0.5 - r * 0.2; for (let x = -W / 2 - (r % 2) * 0.2; x < W / 2; x += 0.4) { const a = Math.max(-W / 2, x), b = Math.min(W / 2, x + 0.4); if (b - a > 0.05) box(g, b - a - 0.02, 0.18, 0.2, stone('#918f86', 0.72 + R() * 0.45), (a + b) / 2, h, F + 0.06 - R() * 0.015); }
    for (const s of [-1, 1]) for (let z = F + 0.16; z < 1.1; z += 0.4) box(g, 0.2, 0.18, 0.38, stone('#918f86', 0.7 + R() * 0.45), s * (W / 2 - 0.09), h, z + 0.2);
  }
  box(g, W - 0.12, E + 0.4, 1.8, black, 0, E / 2 - 0.2, 0.15); box(g, W + 0.06, 0.05, 0.16, stone('#aaa79a'), 0, SILL - 0.005, F + 0.05);
  // Sheets, no two from the same roll, and rust that climbs them from below. They really go in and out.
  const rust = new THREE.Color('#8a4a2c'), old = new THREE.Color('#4c2e20'), wave = (x: number) => sin(x * PI * 2 / 0.16) * 0.024;
  const sheet = (p: THREE.Object3D, hex: string, x0: number, x1: number, y0: number, y1: number, z: number, yaw = 0) => {
    const w = x1 - x0, h = y1 - y0, geo = new THREE.PlaneGeometry(w, h, Math.ceil(w / 0.02), Math.max(2, Math.ceil(h / 0.07))), a = geo.attributes.position!, base = new THREE.Color(hex), k = R() * 9, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    for (let i = 0; i < a.count; i++) a.setZ(i, wave(mx - a.getX(i)));
    geo.rotateY(PI); geo.computeVertexNormals();
    dye(geo, (px, py, _z, c) => { const X = px + mx, Y = py + my - SILL, tongue = 0.1 + 0.2 * Math.abs(sin(X * 4.3 + k)) * Math.abs(sin(X * 9.1 + k * 2)) + 0.05 * sin(X * 23 + k), streak = smoothstep(sin(X * 11 + k * 3) + sin(X * 27 + k), 1.15, 1.8) * smoothstep(Y, 0.1, 0.9); c.copy(base).lerp(sin(X * 31) * sin(Y * 23 + X * 7) > 0.1 ? rust : old, Math.min(0.92, smoothstep(-Y, -tongue - 0.07, -tongue + 0.05) + streak * 0.75)); });
    return add(p, geo, tin(hex), mx, my, z, yaw);
  };
  for (const [hex, x0, x1, dz] of [['#a9b0aa', 0.67, 1.37, 0], ['#7c8f98', T, 0.72, -0.03], ['#b4b7ac', -1.37, L, 0]] as const) sheet(g, hex, x0, x1, SILL, E, F + dz);
  for (const [hex, x0, x1, dz] of [['#7c8f98', -0.1, T, -0.03], ['#b87a4c', -0.68, -0.08, 0], ['#b4b7ac', L, -0.66, -0.025]] as const) { sheet(g, hex, x0, x1, SILL - 0.02, WY, F + dz); sheet(g, hex, x0, x1, WY + WH, E, F + dz); }
  for (const s of [-1, 1]) { const side = spot(g, s * (W / 2 - 0.01), 0, 0.02, -s * PI / 2); sheet(side, s > 0 ? '#98a09c' : '#8c979a', -1.1, 1.1, SILL, E, 0); box(g, 0.09, E - 0.6, 0.12, steel, s * 1.34, SILL + (E - SILL) / 2, F - 0.02); }
  // Two teeth: glass on the steep side, tin on the long one
  const north = glow({ dark: '#1a2a31', sheen: '#1f3a46', cold: 0.2, body: '#6a4a24', warm: '#ffa040', bright: 0.6 });
  for (const [i, x0] of [W / 2, 0].entries()) {
    const D = 0.88, len = Math.hypot(1.2, D), a = Math.atan2(D, 1.2), SL = Math.hypot(0.15, D); plate(g, tin(i ? '#5d727c' : '#4d626c'), [[x0 - 1.35, E], [x0, E], [x0 - 0.15, E + D]], [], 2.1, 0, 0, F + 0.02);
    box(g, len + 0.12, 0.05, 2.5, tin('#7e8a88'), x0 - 0.75, E + D / 2 + 0.03, 0).rotation.z = a; box(g, len + 0.12, 0.13, 0.06, galv, x0 - 0.75, E + D / 2, F - 0.14).rotation.z = a;
    for (const [t, w, c] of [[0.24, 0.3, '#8a4a2c'], [0.66, 0.36, '#a4704c']] as const) box(g, w, 0.02, 2.44, tin(c), x0 - 1.35 + 1.2 * t, E + D * t + 0.065, 0).rotation.z = a;                 // where it leaked, and where somebody put a new piece in
    const steep = spot(g, x0 - 0.055, E + D / 2, 0); steep.rotation.z = Math.atan2(0.15, D); box(steep, 0.03, SL - 0.12, 2.0, north, 0.01, 0, 0); for (const z of [-1.08, -0.36, 0.36, 1.08]) box(steep, 0.08, SL, 0.08, steel, 0.02, 0, z); for (const h of [-1, 1]) box(steep, 0.1, 0.08, 2.24, steel, 0.02, h * (SL / 2 - 0.03), 0); box(steep, 0.13, SL + 0.06, 0.09, steel, 0, 0.02, F - 0.02);
    box(g, 0.34, 0.4, 0.03, tin(i ? '#a8aea6' : '#8d9da2'), x0 - 0.44, E + 0.24, F);
  }
  box(g, W + 0.08, 0.1, 0.12, galv, 0, E - 0.01, F - 0.05);
  // Six panes, and somebody working behind a different one each time
  const strong = [[0.95, '#ffa646'], [0.62, '#ff8e30'], [0.78, '#ff9c3c']].map(([bright, warm]) => glow({ bright: bright as number, warm: warm as string })), cw = WW / 3, ch = WH / 2; for (const p of strong) panes.add(p.m);
  for (let i = 0; i < 6; i++) { const cx = L + cw * (i % 3 + 0.5), cy = WY + ch * (Math.floor(i / 3) + 0.5); box(g, cw, ch, 0.02, strong[[0, 1, 2, 2, 0, 1][i]!]!, cx, cy, F + 0.15); windows.push([cx, cy, F, 0]); }
  for (let i = 0; i <= 3; i++) box(g, i % 3 ? 0.055 : 0.09, WH + 0.1, i % 3 ? 0.08 : 0.26, steel, L + cw * i, WY + WH / 2, i % 3 ? F + 0.1 : F + 0.06); for (let i = 0; i <= 2; i++) box(g, WW + 0.08, i === 1 ? 0.055 : 0.09, i === 1 ? 0.08 : 0.26, steel, WX, WY + ch * i, i === 1 ? F + 0.1 : F + 0.06);
  box(g, WW + 0.24, 0.07, 0.26, steel, WX, WY - 0.07, F - 0.09);
  { const aw = spot(g, WX, WY + WH + 0.17, F - 0.03); aw.rotation.x = -0.5; box(aw, 1.32, 0.03, 0.34, tin('#9aa6a4'), 0.16, 0, -0.17); box(aw, 0.36, 0.03, 0.32, tin('#8a5a3e'), -0.66, -0.05, -0.17).rotation.z = 0.35; }
  // The door, the rail over it, and the shutter it had before
  y.door(g, 0.76, 0.02, F - 0.09, '#3f6d78'); y.step(g, 0.76, F - 0.4, 0, 1.0); box(g, 1.25, 0.08, 0.08, orange, 0.82, E - 0.08, F - 0.17); sheet(g, '#7c8f98', 1.2, 1.54, 0.28, 1.72, F - 0.16); for (const h of [0.34, 1.62]) box(g, 0.38, 0.08, 0.06, steel, 1.37, h, F - 0.18); for (const x of [1.27, 1.48]) cyl(g, 0.06, 0.06, 0.05, dark, x, E - 0.07, F - 0.22, 12).rotation.x = PI / 2;
  // Patches; and an old board, nailed up for no reason anyone gives
  box(g, 0.36, 0.26, 0.02, tin('#c3c8c2'), -1.02, 0.77, F - 0.045).rotation.z = 0.06; box(g, 0.3, 0.22, 0.02, tin('#9a5c38'), 0.44, 0.78, F - 0.07).rotation.z = -0.05; plate(g, grey, rect(0, 0, 0.6, 0.17), [], 0.035, 0.0, 0.66, F - 0.1).rotation.z = -0.07;
  // The pipe
  const px = -0.95, pz = 0.1; cyl(g, 0.26, 0.3, 0.05, dark, px, E + 0.27, pz, 14); rod(g, [px, E, pz], [px, 2.62, pz], 0.115, dark); rod(g, [px, 2.58, pz], [px - 0.2, 3.24, pz], 0.115, dark); ball(g, 0.122, dark, px, 2.6, pz);
  for (const [x, h] of [[px, 2.36], [px - 0.03, 2.72], [px - 0.16, 3.12]] as const) cyl(g, 0.14, 0.14, 0.06, orange, x, h, pz, 16).rotation.z = h > 2.6 ? 0.29 : 0;
  add(g, new THREE.ConeGeometry(0.26, 0.17, 16), dark, px - 0.245, 3.42, pz).rotation.z = 0.29; for (const s of [-1, 1]) rod(g, [px - 0.2 + s * 0.09, 3.2, pz], [px - 0.235 + s * 0.1, 3.38, pz], 0.02, dark);
  // The arm
  {
    const a: P3 = [0.98, E + 0.08, F - 0.2], b: P3 = [0.98, E + 1.22, F - 0.26], c: P3 = [0.2, E + 1.42, F - 0.75]; box(g, 0.36, 0.36, 0.1, dark, a[0], a[1], F - 0.07); cyl(g, 0.12, 0.12, 0.24, orange, ...a, 14).rotation.x = PI / 2;
    for (const s of [-1, 1]) { rod(g, [a[0] + s * 0.08, a[1], a[2]], [b[0] + s * 0.08, b[1], b[2]], 0.036, orange); rod(g, [b[0], b[1] + s * 0.075, b[2]], [c[0], c[1] + s * 0.075, c[2]], 0.034, orange); } for (const k of [0.33, 0.7]) box(g, 0.22, 0.06, 0.06, dark, lerp(a[0], b[0], k), lerp(a[1], b[1], k), a[2] - 0.03);
    cyl(g, 0.13, 0.13, 0.16, dark, ...b, 14).rotation.x = PI / 2; cyl(g, 0.1, 0.1, 0.14, dark, ...c, 12).rotation.x = PI / 2;
    const coil = Array.from({ length: 41 }, (_, i) => { const t = i / 40, q = t * PI * 14; return new THREE.Vector3(0.88 - t * 0.3 + cos(q) * 0.055, E + 0.72 + t * 0.52, F - 0.3 - t * 0.12 + sin(q) * 0.055); }); add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 110, 0.016, 4), tin('#b9bdb4')); rod(g, [0.98, E + 0.6, F - 0.22], coil[0]!.toArray(), 0.02, dark);
    rod(g, c, [c[0], E + 0.72, c[2]], 0.02, dark); add(g, new THREE.TorusGeometry(0.085, 0.03, 6, 16, 4.6), dark, c[0], E + 0.62, c[2]);
  }
  // A bench out in front, and what was left on it
  {
    const z = F - 0.62, at = (x: number, d: number) => y.low(x, z + d), top = Math.max(at(-1.15, 0), at(-0.08, 0)) + 0.52; box(g, 1.5, 0.08, 0.34, grey, -0.6, top, z, 0.03); for (const x of [-1.15, -0.08]) for (const s of [-1, 1]) rod(g, [x, top, z + s * 0.05], [x + s * 0.05, at(x, s * 0.16) - 0.05, z + s * 0.16], 0.04, grey);
    box(g, 0.34, 0.11, 0.13, orange, -1.0, top + 0.09, z, 0.4); box(g, 0.24, 0.17, 0.16, steel, -0.14, top + 0.12, z, -0.2); const tyre = spot(g, -0.56, at(-0.56, -0.3) + 0.2, z - 0.3); tyre.rotation.set(-0.28, 0.2, 0); add(tyre, new THREE.TorusGeometry(0.17, 0.07, 8, 20), black); cyl(tyre, 0.11, 0.11, 0.06, iron('#a83a2c'), 0, 0, 0, 14).rotation.x = PI / 2;
  }
  y.barrel(g, 1.72, -0.72); y.skirt(g, [[-1.44, 1], [-1.44, F - 0.1], [0.2, F - 0.14]]); y.skirt(g, [[1.34, F - 0.14], [1.46, 0.9]]);

  // A thread of smoke. There is hardly any wind, and still it only ever goes one way.
  const N = 14, RIM = 10, at = new Float32Array(N * (RIM + 1) * 3), tone = new Float32Array(N * (RIM + 1) * 4), faces: number[] = [], puffs = Array.from({ length: N }, () => [R(), R(), R()] as const);
  for (let i = 0; i < N; i++) for (let k = 0; k < RIM; k++) { const o = i * (RIM + 1); faces.push(o, o + 1 + k, o + 1 + (k + 1) % RIM); }
  const veil = new THREE.BufferGeometry(); veil.setAttribute('position', new THREE.BufferAttribute(at, 3)); veil.setAttribute('color', new THREE.BufferAttribute(tone, 4)); veil.setIndex(faces);
  const drift = (t: number) => {
    for (let i = 0; i < N; i++) {
      const [a, b, c] = puffs[i]!, k = (i / N + t * 0.045) % 1, r = 0.1 + k * 0.3, o = i * (RIM + 1), x = px - 0.25 + sin(k * 5 + t * 0.25) * 0.09 * k + (a - 0.5) * 0.14 * k, h = 3.46 + 1.25 * k ** 0.8, z = pz - 1.5 * k * k - 0.12 * k, thick = 0.7 * smoothstep(k, 0, 0.1) * (1 - k) ** 1.3;
      for (let j = 0; j <= RIM; j++) { const q = j / RIM * PI * 2 + b * 6, R1 = j ? r * (0.8 + 0.3 * sin(q * 2 + c * 6)) : 0; at.set([x + cos(q) * R1, h + sin(q) * R1 * 1.25, z], (o + j) * 3); tone.set([0.1, 0.085, 0.12, j ? 0 : thick], (o + j) * 4); }
    }
    veil.attributes.position!.needsUpdate = veil.attributes.color!.needsUpdate = true;
  };
  drift(0); veil.computeVertexNormals();
  const smoke = kit.add(y.group, veil, kit.glint({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0); smoke.castShadow = smoke.receiveShadow = false; smoke.frustumCulled = false; smoke.raycast = () => {}; smoke.userData.part = 'smoke';
  return { ...y.finish(), update(t, calm) { drift(calm ? 0 : t); } };
}
