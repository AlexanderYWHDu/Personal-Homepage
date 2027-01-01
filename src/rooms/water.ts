// The shape of the water and of the beach it runs up: the same numbers for the painter's program and for whoever has to put something down.

export interface Wave { x: number; z: number; long: number; high: number }
/** Which way each set runs, with the stern at +z, how far from crest to crest and how high, in metres. The last is the first to be left out. */
export const WAVES: readonly Wave[] = [
  { x: 0.35, z: 0.94, long: 5.2, high: 0.062 }, { x: -0.55, z: 0.84, long: 7.5, high: 0.07 }, { x: -0.28, z: 0.96, long: 3.4, high: 0.045 },
  { x: 0.75, z: 0.66, long: 2.3, high: 0.031 }, { x: -0.8, z: 0.6, long: 1.55, high: 0.021 }, { x: 0.1, z: 1, long: 1.05, high: 0.014 },
];
/** Seconds of sea in a second of ours, how far apart the sets start, and how much the crests are pinched. */
const PACE = 0.62, APART = 1.7, PINCH = 0.82;
/** Where the water stands at the shore. */
export const LEVEL = -0.3;

/** The island as the water knows it: a box with one dead straight side, and a tongue of sand in front of that. */
const ISLE = { half: 9.4, front: -2.6, back: 26 }, TONGUE = { x: -0.35, wide: 3.5, long: 4.4 }, MELT = 0.5;
/** How fast the sand rises out of the water, how far, and how fast it goes on down. */
const RISE = 0.8, TOP = 0.27, CALM = 3.2;
/** From here on out the bed lies flat: deep enough to be out of sight, and not so deep that the sky shows over it when the water draws back. */
const FLAT = 0.6;

const ease = (a: number, b: number, v: number): number => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
/** How far it is to the edge of the land, negative on it. */
export function coast(x: number, z: number): number {
  const qx = Math.abs(x) - ISLE.half, qz = Math.max(ISLE.front - z, z - ISLE.back), box = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
  const px = x - TONGUE.x, pz = z - ISLE.front, a = Math.hypot(px / TONGUE.wide, pz / TONGUE.long), b = Math.hypot(px / TONGUE.wide ** 2, pz / TONGUE.long ** 2);
  const sand = a * (a - 1) / Math.max(b, 1e-3) + 0.13 * Math.sin(x * 2.3 + z * 0.9) + 0.06 * Math.sin(x * 5.3 - z * 3.1 + 1), h = Math.max(MELT - Math.abs(box - sand), 0) / MELT;
  return Math.min(box, sand) - h * h * MELT / 4;
}
/** Height of the beach. It comes out of the water exactly where `coast` is 0. */
export function sand(x: number, z: number): number {
  const c = coast(x, z); if (c >= 0) return LEVEL - RISE * TOP * Math.min(c, FLAT);
  return LEVEL + TOP * (1 - Math.exp(RISE * c)) + 0.018 * ease(0.4, 1.4, -c) * (Math.sin(x * 1.9 + z * 0.7) + Math.sin(z * 2.3 - x * 1.1 + 2));
}
/** How high the sand is wet: a little above wherever the last wave got to, sinking slowly while the next one gathers. */
export const wet = (t: number): number => LEVEL + TOP * (1 - Math.exp(-RISE * (0.23 + 0.05 * Math.sin(t * 0.55 - 2.2))));
/** How far the surface is above its level. At the shore the sea lies down as it comes in; what runs up the sand is another sheet of water, drawn by the painter. */
export function height(x: number, z: number, t: number, astern: 1 | -1, n = WAVES.length): number {
  let y = 0;
  WAVES.slice(0, n).forEach((w, i) => { const k = 2 * Math.PI / w.long, len = Math.hypot(w.x, w.z); y += w.high * Math.cos(k * (w.x * x + w.z * z) * astern / len - Math.sqrt(9.8 * k) * t * PACE + i * APART); });
  return astern < 0 ? y * ease(0, CALM, coast(x, z)) : y;
}

/** A little over the highest the water ever gets, and under the sand where there is no water: what you point at when you point at the sea. */
export function reach(x: number, z: number): number {
  const c = coast(x, z); return LEVEL + 0.012 + (c > 0 ? WAVES.reduce((n, w) => n + w.high, 0) * ease(0, CALM, c) : 0.35 * c);
}

const f = (n: number) => n < 0 ? `(${n.toFixed(4)})` : n.toFixed(4);
/**
 * `waves`: `p` with the stern at +y; `amp` how much of them; `fine` the size of the smallest thing worth drawing there. Gives the way each point is moved,
 * the normal, and how much the surface is spread (under 1 it is folded together, which is where it breaks).
 */
export const WATER = `
uniform float t, sets, astern, beach;
const float LEVEL=${f(LEVEL)};
const vec4 WV[${WAVES.length}]=vec4[${WAVES.length}](${WAVES.map((w) => `vec4(${[w.x, w.z, w.long, w.high].map((n) => n.toFixed(4)).join(',')})`).join(',')});
void waves(vec2 p,float amp,float fine,out vec3 o,out vec3 n,out float spread){
  o=vec3(0.); vec3 tx=vec3(1.,0.,0.),tz=vec3(0.,0.,1.);
  for(int i=0;i<${WAVES.length};i++){ if(float(i)>=sets) break;
    vec4 w=WV[i]; vec2 d=normalize(w.xy); float k=6.28318531/w.z,a=w.w*amp*(1.-smoothstep(.3,1.,fine/w.z)),f=k*dot(d,p)-sqrt(9.8*k)*t*${f(PACE)}+float(i)*${f(APART)},s=sin(f),c=cos(f);
    o+=vec3(-d.x*s*a*${f(PINCH)},c*a,-d.y*s*a*${f(PINCH)}); s*=a*k; c*=a*k*${f(PINCH)};
    tx+=vec3(-d.x*d.x*c,-d.x*s,-d.x*d.y*c); tz+=vec3(-d.x*d.y*c,-d.y*s,-d.y*d.y*c); }
  n=normalize(cross(tz,tx)); spread=tx.x*tz.z-tx.z*tz.x; }
/** How far from the land, and how much of that land is sand. Out at sea there is none. */
vec2 coast(vec2 p){
  if(beach<.5) return vec2(99.,0.);
  vec2 q=vec2(abs(p.x)-${f(ISLE.half)},max(${f(ISLE.front)}-p.y,p.y-${f(ISLE.back)})); float box=length(max(q,0.))+min(max(q.x,q.y),0.);
  vec2 e=vec2(p.x-${f(TONGUE.x)},p.y-${f(ISLE.front)}),r=vec2(${f(TONGUE.wide)},${f(TONGUE.long)}); float a=length(e/r),b=length(e/(r*r));
  float s=a*(a-1.)/max(b,1e-3)+.13*sin(p.x*2.3+p.y*.9)+.06*sin(p.x*5.3-p.y*3.1+1.),h=max(${f(MELT)}-abs(box-s),0.)/${f(MELT)};
  return vec2(min(box,s)-h*h*${f(MELT / 4)},smoothstep(-.35,.5,box-s)); }
float calm(float c){ return smoothstep(0.,${f(CALM)},c); }
/** Height of the sand near the water's edge. */
float strand(float c){ return LEVEL+(c<0.?${f(TOP)}*(1.-exp(${f(RISE)}*c)):${f(-RISE * TOP)}*c); }
/** How far up the last wave has run: it never gets past -0.15. */
float run(vec2 p){ return .20+.25*sin(t*.55+sin(p.x*.8)*.7+p.y*.2)+.10*sin(p.x*2.1+t*.2); }
`;
