// The evening over everything. Directions here are as you see them from the shore, with the stern at −z; whoever faces the other way turns round first.
import * as THREE from 'three';

const at = (degrees: number) => new THREE.Vector3(5, Math.hypot(5, 13) * Math.tan(THREE.MathUtils.degToRad(degrees)), -13);
/** Where the sun is painted, and where its light comes from: the same side, a little higher, or every shadow would reach the horizon. */
export const SUN_SEEN = at(7), SUN_LIGHT = at(14);

const s = SUN_SEEN.clone().normalize(), l = Math.hypot(s.x, s.z), n = (v: number) => v.toFixed(5);
/** `skyBase` is the air alone, and what water far off gives back. `skyFull` has the clouds and the sun in it. Colours are as you would mix them on a screen. */
export const SKY = `
const vec3 SUN=vec3(${n(s.x)},${n(s.y)},${n(s.z)}); const vec2 SIDE=vec2(${n(s.x / l)},${n(s.z / l)});
vec3 skyBase(vec3 r){
  float el=max(r.y,0.), w=smoothstep(-.6,1.,dot(normalize(r.xz+vec2(1e-5)),SIDE)), a=acos(clamp(dot(r,SUN),-1.,1.));
  vec3 low=mix(vec3(.76,.57,.54),vec3(.92,.55,.27),w), mid=mix(vec3(.45,.42,.51),vec3(.64,.46,.42),w), top=vec3(.13,.24,.33);
  low=mix(mix(vec3(.45,.47,.56),low,smoothstep(.0,.075,el)),low,w);                          // away from the sun the shadow of the earth is coming up
  vec3 c=mix(low,mid,smoothstep(0.,.19,el)); c=mix(c,top,smoothstep(.09,.64,el));
  return c+vec3(.30,.15,.04)*exp(-a*4.)+vec3(.34,.24,.12)*exp(-a*15.); }
float bank(vec2 q,float t){ return fbm(q+1.5*vec2(fbm3(q*.9+t*.012),fbm3(q*.9+9.))); }
vec3 skyFull(vec3 r,float t){
  vec3 c=skyBase(r); float el=r.y; if(el<0.) return c;
  float mu=dot(r,SUN), w=smoothstep(-.4,1.,mu), sd=acos(clamp(mu,-1.,1.));
  // high and thin, combed out by the wind
  vec2 p=mat2(.86,.5,-.5,.86)*(r.xz/(el+.16)); p+=.55*vec2(fbm3(p*.7+t*.01),fbm3(p*.7+4.));
  float comb=smoothstep(.45,.8,fbm(vec2(p.x*.75+t*.012,p.y*3.4)))*smoothstep(.08,.3,el);
  c=mix(c,mix(vec3(.66,.53,.60),vec3(1.,.67,.47),w),comb*.72);
  // banks of it lower down, bright on the side and the underneath that the sun can reach
  const vec2 FLAT=vec2(.62,.78); vec2 q=r.xz/(el+.13)*FLAT, sun=normalize(SUN.xz/(SUN.y+.13)*FLAT-q+1e-4); q+=vec2(t*.006,3.);
  float cover=mix(.42,.51,smoothstep(.10,.5,el))+.16*exp(-sd*sd*38.), d=bank(q,t), e=bank(q+sun*.13,t);
  float m=smoothstep(cover,cover+.075,d)*smoothstep(-.005,.03,el), lit=smoothstep(0.,1.,(d-e)*5.4+.44), rim=smoothstep(cover+.11,cover+.01,d)*m;
  vec3 dark=mix(vec3(.30,.33,.43),vec3(.38,.29,.35),w), bright=mix(vec3(.93,.67,.60),vec3(1.06,.67,.45),w);
  c=mix(c,mix(dark,bright,lit),m*.9)+vec3(.7,.38,.14)*rim*w*w*.55;
  c+=vec3(.5,.30,.12)*exp(-sd*26.);
  return mix(c,vec3(2.1,1.1,.68),smoothstep(.0365,.0275,sd)*(1.-m*.6)); }
`;
