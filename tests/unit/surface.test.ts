import * as THREE from 'three';
import { expect, test } from 'vitest';
import { noiseTexture, SIZE, tile } from '../../src/rooms/noise.ts';
import { chamfered, grained, KINDS, signature, surface } from '../../src/rooms/surface.ts';

const nz = { value: noiseTexture() as THREE.Texture };
type Shader = Parameters<THREE.Material['onBeforeCompile']>[0];
const compiled = (m: THREE.Material): Shader => {
  const { vertexShader, fragmentShader } = THREE.ShaderLib.standard, s = { vertexShader, fragmentShader, uniforms: {} as Record<string, THREE.IUniform> } as Shader;
  m.onBeforeCompile(s, undefined as never); return s;
};
const attr = (g: THREE.BufferGeometry, name: string) => g.attributes[name] as THREE.BufferAttribute;

test('杂色贴图四边接得上，每次一样，每个通道都有明有暗', () => {
  const d = tile(), at = (x: number, y: number, c: number) => d[(y * SIZE + x) * 4 + c]!;
  expect(d).toHaveLength(SIZE * SIZE * 4); expect(tile()).toBe(d);
  for (let c = 0; c < 4; c++) {
    let seamX = 0, seamY = 0, inX = 0, inY = 0, low = 255, high = 0;
    for (let i = 0; i < SIZE; i++) {
      seamX += Math.abs(at(0, i, c) - at(SIZE - 1, i, c)); seamY += Math.abs(at(i, 0, c) - at(i, SIZE - 1, c));
      inX += Math.abs(at(200, i, c) - at(201, i, c)) + Math.abs(at(77, i, c) - at(78, i, c)); inY += Math.abs(at(i, 200, c) - at(i, 201, c)) + Math.abs(at(i, 77, c) - at(i, 78, c));
      low = Math.min(low, at(i, i, c)); high = Math.max(high, at(i, i, c));
    }
    expect(seamX).toBeLessThanOrEqual(inX / 2 * 1.5); expect(seamY).toBeLessThanOrEqual(inY / 2 * 1.5); expect(high - low).toBeGreaterThan(90);
  }
});

test('同一类材质共用一份程序，颜色和磨损不同也一样；不同类不一样', () => {
  const a = surface(nz, 'wood', '#5a3b29'), b = surface(nz, 'wood', '#8a7558', { worn: 0.9, under: '#ffffff', foot: 0.4 }), c = surface(nz, 'cloth', '#5a3b29');
  expect(a.customProgramCacheKey()).toBe(b.customProgramCacheKey()); expect(a.customProgramCacheKey()).not.toBe(c.customProgramCacheKey());
  const x = compiled(a), y = compiled(b), z = compiled(c);
  expect(x.vertexShader).toBe(y.vertexShader); expect(x.fragmentShader).toBe(y.fragmentShader); expect(x.fragmentShader).not.toBe(z.fragmentShader);
  expect(x.uniforms.uWorn!.value).not.toEqual(y.uniforms.uWorn!.value); expect(x.uniforms.nz).toBe(y.uniforms.nz);
  expect(a.userData.kind).toBe('wood'); expect(a.color.getHexString()).toBe('5a3b29');
  const o = new THREE.Mesh(chamfered(1, 1, 1), a); expect(signature(a, o)).toBe(signature(b, o)); expect(signature(a, o)).not.toBe(signature(c, o));
});

test('共用不了的，编号就不同', () => {
  const o = new THREE.Mesh(), m = (p: THREE.MeshStandardMaterialParameters) => signature(surface(nz, 'plain', '#fff', p), o), one = m({});
  for (const p of [{ side: THREE.DoubleSide }, { side: THREE.BackSide }, { map: new THREE.Texture() }, { emissiveMap: new THREE.Texture() }, { transparent: true }, { blending: THREE.NoBlending }, { vertexColors: true }, { flatShading: true }, { alphaTest: 0.5 }]) expect(m(p), JSON.stringify(Object.keys(p))).not.toBe(one);
  expect(m({ opacity: 0.5, roughness: 0.1, metalness: 1, emissive: '#fff' })).toBe(one);
  const many = new THREE.InstancedMesh(new THREE.BoxGeometry(), surface(nz, 'plain', '#fff'), 2), plain = signature(many.material as THREE.Material, many); expect(plain).not.toBe(one);
  many.setColorAt(0, new THREE.Color()); expect(signature(many.material as THREE.Material, many)).not.toBe(plain);
  const shader = (f: string) => signature(new THREE.ShaderMaterial({ fragmentShader: f }), o); expect(shader('a')).toBe(shader('a')); expect(shader('a')).not.toBe(shader('b'));
});

test('要替换的地方在 three 里都还在，每一类都换上了', () => {
  const { vertexShader: v, fragmentShader: f } = THREE.ShaderLib.standard;
  for (const s of ['<common>', '<map_fragment>', '<roughnessmap_fragment>', '<normal_fragment_maps>']) expect(f).toContain(`#include ${s}`);
  for (const s of ['<common>', '<project_vertex>']) expect(v).toContain(`#include ${s}`);
  for (const kind of KINDS) {
    const s = compiled(surface(nz, kind, '#888')); expect(s.vertexShader).toContain('attribute vec4 grain');
    for (const word of ['float face(', 'aBare', 'roughnessFactor=', 'aSlope']) expect(s.fragmentShader, kind).toContain(word);
    expect(s.fragmentShader, kind).not.toMatch(/undefined|NaN/);
  }
});

test('倒角的箱子和原来一样大，面朝外，每个面知道自己多大', () => {
  const [w, h, d, by] = [0.8, 2, 0.3, 0.015], g = chamfered(w, h, d, by), p = attr(g, 'position'), n = attr(g, 'normal'), k = attr(g, 'grain'), uv = attr(g, 'uv');
  g.computeBoundingBox(); const size = g.boundingBox!.getSize(new THREE.Vector3()); expect(size.distanceTo(new THREE.Vector3(w, h, d))).toBeLessThan(1e-6);
  expect((g.index ? g.index.count : p.count) / 3).toBe(44);
  const at = (i: number) => g.index ? g.index.getX(i) : i, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), up = new THREE.Vector3(), faces = new Map<string, number[]>();
  for (let i = 0; i < 132; i += 3) {
    a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)); c.fromBufferAttribute(p, at(i + 2)); up.fromBufferAttribute(n, at(i));
    const mid = a.clone().add(b).add(c), out = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); expect(out.dot(mid)).toBeGreaterThan(0); expect(out.dot(up)).toBeCloseTo(1, 4);
    const name = up.toArray().map((x) => Math.round(x)).join(); if (Math.max(...up.toArray().map(Math.abs)) > 0.999) faces.set(name, [...(faces.get(name) ?? []), at(i), at(i + 1), at(i + 2)]);
  }
  expect(faces.size).toBe(6);
  for (const [name, all] of faces) {
    const half = [w, h, d].map((x) => x / 2 - by).filter((_, i) => name.split(',')[i] === '0').sort(), told = [Math.abs(k.getZ(all[0]!)), Math.abs(k.getW(all[0]!))].sort();
    expect(told[0]).toBeCloseTo(half[0]!, 6); expect(told[1]).toBeCloseTo(half[1]!, 6);
    for (const f of [0, 1]) { const all2 = all.map((i) => f ? uv.getY(i) : uv.getX(i)); expect(Math.min(...all2)).toBeCloseTo(0, 6); expect(Math.max(...all2)).toBeCloseTo(1, 6); }
    for (const i of all) { expect(Math.abs(k.getX(i))).toBeCloseTo(Math.abs(k.getZ(i)), 6); expect(Math.abs(k.getY(i))).toBeCloseTo(Math.abs(k.getW(i)), 6); }
  }
});

test('倒角的贴图方向和普通的箱子一样', () => {
  const near = (g: THREE.BufferGeometry, x: number, y: number, z: number, nx: number, ny: number, nz_: number) => { const p = attr(g, 'position'), n = attr(g, 'normal'), uv = attr(g, 'uv'); let best = 9, out = [0, 0]; for (let i = 0; i < p.count; i++) { if (n.getX(i) * nx + n.getY(i) * ny + n.getZ(i) * nz_ < 0.999) continue; const d = Math.hypot(p.getX(i) - x, p.getY(i) - y, p.getZ(i) - z); if (d < best) { best = d; out = [uv.getX(i), uv.getY(i)]; } } return out.map(Math.round); };
  const a = new THREE.BoxGeometry(1, 1, 1), b = chamfered(1, 1, 1, 0.01);
  for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) for (const s of [-1, 1]) for (const t of [-1, 1]) { const at = [x ? x : s, y ? y : x ? s : t, z ? z : t].map((v) => v / 2) as [number, number, number]; expect(near(b, ...at, x, y, z), `${[x, y, z]} ${at}`).toEqual(near(a, ...at, x, y, z)); }
});

test('木纹沿着长边，也可以指定；圆的东西按真实的长度', () => {
  const span = (g: THREE.BufferGeometry, side: number[]) => { const n = attr(g, 'normal'), k = attr(g, 'grain'), v: number[] = []; for (let i = 0; i < n.count; i++) if (n.getX(i) * side[0]! + n.getY(i) * side[1]! + n.getZ(i) * side[2]! > 0.99) v.push(k.getY(i)); return Math.max(...v) - Math.min(...v); };
  expect(span(grained(new THREE.BoxGeometry(0.1, 2, 0.1)), [0, 0, 1])).toBeCloseTo(2, 5); expect(span(grained(new THREE.BoxGeometry(3, 0.1, 0.4)), [0, 1, 0])).toBeCloseTo(3, 5);
  expect(span(grained(new THREE.BoxGeometry(3, 0.1, 0.4), 'z'), [0, 1, 0])).toBeCloseTo(0.4, 5);
  const c = attr(grained(new THREE.CylinderGeometry(0.5, 0.5, 3, 24, 1, true)), 'grain'), u = Array.from({ length: c.count }, (_, i) => c.getX(i)), v = Array.from({ length: c.count }, (_, i) => c.getY(i));
  expect(Math.max(...u) - Math.min(...u)).toBeCloseTo(Math.PI, 2); expect(Math.max(...v) - Math.min(...v)).toBeCloseTo(3, 5); expect(c.getZ(0)).toBe(0);
  for (const g of [new THREE.SphereGeometry(0.2), new THREE.TorusGeometry(0.3, 0.05), new THREE.LatheGeometry([new THREE.Vector2(0.1, 0), new THREE.Vector2(0.2, 0.5)]), new THREE.CircleGeometry(0.4), new THREE.PlaneGeometry(2, 1), new THREE.ConeGeometry(0.2, 0.3), new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1, 0), new THREE.Vector2(0, 1)]))]) { const k = attr(grained(g), 'grain'); expect(k.count).toBe(attr(g, 'position').count); expect([...k.array].every(Number.isFinite), g.type).toBe(true); expect(Math.max(...k.array)).toBeGreaterThan(0.05); }
});
