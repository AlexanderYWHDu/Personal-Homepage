// One small picture of noise, worked out once, that every grain, stain, wave and cloud is read from.
import * as THREE from 'three';

export const SIZE = 512;

/** A number from 0 to 1 for a lattice point; the same on every machine. */
const hash = (x: number, y: number, k: number): number => {
  let n = Math.imul(x + 1, 1597334673) ^ Math.imul(y + 1, 3812015801) ^ Math.imul(k + 1, 958689277);
  n = Math.imul(n ^ (n >>> 15), 2246822519); n ^= n >>> 13; return (n >>> 0) / 4294967296;
};
/** Adds soft noise to `out`: `cells` bumps across the picture, meeting itself at the edges. */
function bumps(out: Float32Array, cells: number, k: number, amount: number): void {
  const seen = Float32Array.from({ length: cells * cells }, (_, i) => hash(i % cells, Math.floor(i / cells), k)), step = cells / SIZE;
  const ease = Float32Array.from({ length: SIZE }, (_, i) => { const f = i * step - Math.floor(i * step); return f * f * f * (f * (f * 6 - 15) + 10); });
  for (let y = 0; y < SIZE; y++) {
    const j = Math.floor(y * step), a = j * cells, b = (j + 1) % cells * cells, v = ease[y]!;
    for (let x = 0; x < SIZE; x++) {
      const i = Math.floor(x * step), n = (i + 1) % cells, u = ease[x]!, top = seen[a + i]! + (seen[a + n]! - seen[a + i]!) * u, low = seen[b + i]! + (seen[b + n]! - seen[b + i]!) * u;
      out[y * SIZE + x]! += (top + (low - top) * v) * amount;
    }
  }
}
/** How far each point is from the nearest line between two scattered stones: cracks, lace, creases. */
function cracks(out: Float32Array, cells: number): void {
  const px = Float32Array.from({ length: cells * cells }, (_, i) => hash(i % cells, Math.floor(i / cells), 20)), py = Float32Array.from({ length: cells * cells }, (_, i) => hash(i % cells, Math.floor(i / cells), 21)), step = cells / SIZE;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const X = x * step, Y = y * step, i = Math.floor(X), j = Math.floor(Y); let a = 9, b = 9;
    for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) {
      const c = (j + q + cells) % cells * cells + (i + w + cells) % cells, dx = i + w + px[c]! - X, dy = j + q + py[c]! - Y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    out[y * SIZE + x] = b - a;
  }
}

let made: Uint8Array | undefined;
/** SIZE² × 4. R: cloud, five layers. G: cloud, three layers. B: distance from a crack. A: a single layer, finer. */
export function tile(): Uint8Array {
  if (made) return made;
  const all = [0, 1, 2, 3].map(() => new Float32Array(SIZE * SIZE)) as [Float32Array, Float32Array, Float32Array, Float32Array];
  for (let o = 0; o < 5; o++) bumps(all[0], 16 << o, o, 0.5 ** (o + 1));
  for (let o = 0; o < 3; o++) bumps(all[1], 16 << o, o + 9, 0.55 * 0.5 ** o);
  cracks(all[2], 16); bumps(all[3], 64, 30, 1);
  const d = new Uint8Array(SIZE * SIZE * 4);
  all.forEach((layer, c) => { for (let i = 0; i < layer.length; i++) d[i * 4 + c] = Math.min(255, Math.round(layer[i]! * 255)); });
  return (made = d);
}
/** The numbers are shared, the texture is not: one used by several canvases would keep all of their renderers in memory. */
export function noiseTexture(): THREE.DataTexture {
  const t = new THREE.DataTexture(tile(), SIZE, SIZE);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/** One unit is one bump of the largest layer. `crack` is 0 on a crack and grows away from it. */
export const NOISE = `
uniform sampler2D nz;
float h21(vec2 p){ uvec2 q=uvec2(ivec2(floor(p)))*uvec2(1597334673u,3812015801u); uint n=(q.x^q.y)*1597334673u; n^=n>>15u; return float(n*2246822519u)*(1./4294967296.); }
float vn(vec2 p){ return texture2D(nz,p/64.).a; }
float fbm(vec2 p){ return texture2D(nz,p/16.).r; }
float fbm3(vec2 p){ return texture2D(nz,p/16.+.37).g; }
float crack(vec2 p){ return texture2D(nz,p/16.).b; }
`;
