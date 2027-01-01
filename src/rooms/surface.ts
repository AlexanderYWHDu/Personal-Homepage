// What things are made of. Each sort of stuff is one program; colour, wear and dirt are only numbers handed to it, so a room can be of a hundred
// colours and still have a handful of programs to get ready.
import * as THREE from 'three';
import { NOISE } from './noise.ts';

export const KINDS = ['plain', 'wood', 'painted', 'plaster', 'iron', 'brass', 'leather', 'cloth', 'stone', 'glass', 'boards', 'slate', 'tin', 'sand', 'grass', 'earth'] as const;
export type Kind = (typeof KINDS)[number];
/** What `material.userData.kind` says: one of the above, or one of those with no pattern on them. */
export type Tag = Kind | 'print' | 'glow' | 'glint' | 'sea';
export interface Wear {
  /** What shows where the surface has gone, and the colour of what has run down it. */
  under?: string; stain?: string;
  /** 0 new … 1 nearly gone. */
  worn?: number;
  /** Times the usual depth, and times the usual fineness. */
  relief?: number; scale?: number;
  /** Dirt up to this height above `ground`. */
  foot?: number; ground?: number;
  /** On whatever faces up. */
  dust?: number;
  /** Half the width, half the depth and the height of the room this is a wall, the floor or the ceiling of: it darkens towards its corners. */
  room?: readonly [number, number, number];
}

interface Stuff {
  rough: number; metal?: number;
  /** Depth of the pattern in metres. */
  deep: number;
  /** How much goes in patches, runs down, and how much rougher the bare places are. */
  peel: number; run: number; bare: number;
  /** What is underneath, and how far towards it a bare place goes from the colour on top. */
  under: [string, number]; stain: string;
  /** Sets h (0…1, height), gap (what the pattern leaves dark) and id (one plank, tile or patch against the next). `q` is in metres, y along the grain. */
  face: string;
}
const lighter = (k: number, to = '#d9c3a0'): [string, number] => [to, k], of = (hex: string): [string, number] => [hex, 1];
const STUFF: Record<Kind, Stuff> = {
  plain: { rough: 0.85, deep: 0.0015, peel: 0, run: 0, bare: -0.1, under: lighter(0.22), stain: '#2c2a26',
    // (well worn, it is tarnished in patches and scratched along its length)
    face: 'h=fbm3(q*9.); id=fbm3(q*1.7+5.); if(uWorn.x>.6) gap=smoothstep(.46,.62,fbm3(q*4.2+2.))*.7+smoothstep(.03,.0,abs(fbm3(vec2(q.x*9.+q.y*2.,q.y*1.6))-.5))*.45*smoothstep(.4,.55,fbm3(q*2.1+8.));' },
  wood: { rough: 0.72, deep: 0.004, peel: 0.25, run: 0, bare: -0.12, under: lighter(0.3, '#c49a6c'), stain: '#24180f',
    face: 'h=fbm3(vec2(q.x*30.,q.y*3.))*.8+fbm3(q*vec2(90.,7.))*.3; id=fbm3(q*vec2(3.,.7)); gap=smoothstep(.05,.0,abs(fbm3(vec2(q.x*11.,q.y*.9))-.5))*.6; h-=gap*.6;' },
  painted: { rough: 0.66, deep: 0.004, peel: 0.75, run: 0.6, bare: 0.18, under: of('#8d7354'), stain: '#2b2620',
    face: 'h=fbm3(vec2(q.x*24.,q.y*2.4))*.45+fbm3(q*vec2(70.,9.))*.2+.2; id=fbm3(q*1.3); gap=smoothstep(.022,.0,crack(q*vec2(5.,1.6)+fbm3(q*4.)*.6))*smoothstep(.5,.66,fbm3(q*1.4+3.)); h-=gap*.5;' },
  plaster: { rough: 0.92, deep: 0.009, peel: 0.5, run: 0.8, bare: 0.05, under: of('#8b7a66'), stain: '#3a342c',
    // (a crack runs where a cloud is exactly half, as wide everywhere however steep the cloud is there. Rooms whose undercoat is cold have theirs in other places than the warm ones, each its own)
    face: 'h=fbm(q*4.5)*.7+fbm3(q*24.)*.22; vec2 c=q+uUnder.xy*40.*step(uUnder.x,uUnder.z); float v=fbm3(c*.7+fbm3(c*7.)*.12)-.5,px=max(max(fwidth(q.x),fwidth(q.y)),1e-5),steep=fwidth(v)/px; gap=smoothstep(max(.0065,px*1.4),.0,abs(v)/max(steep,.1))*smoothstep(.1,.4,steep)*smoothstep(.46,.62,fbm3(c*1.1+3.)); h-=gap*.4; id=fbm3(q*1.3);' },
  iron: { rough: 0.55, metal: 0.35, deep: 0.004, peel: 0.8, run: 0.9, bare: 0.25, under: of('#7a4a30'), stain: '#5a3420',
    face: 'h=fbm3(q*16.)*.5+vn(q*70.)*.3; id=fbm3(q*2.6); float few=.80-.26*smoothstep(.42,.72,id); gap=smoothstep(few,few+.16,fbm3(q*14.+id*2.+2.))*.5; h-=gap*.4;' },
  brass: { rough: 0.38, metal: 0.5, deep: 0.0015, peel: 0.5, run: 0, bare: -0.14, under: lighter(0.45, '#ffe2a2'), stain: '#3b3a22',
    face: 'h=fbm3(q*14.)*.4+.2; id=fbm3(q*5.); gap=smoothstep(.52,.74,fbm3(q*8.))*.6;' },
  leather: { rough: 0.58, deep: 0.005, peel: 0.75, run: 0, bare: 0.2, under: lighter(0.42, '#c9a27a'), stain: '#1d1410',
    face: 'float cr=crack(q*7.+fbm3(q*5.)*.8); h=smoothstep(.0,.16,cr)*.6+vn(q*90.)*.25; gap=smoothstep(.05,.0,cr)*(.35+.65*smoothstep(.4,.65,fbm3(q*2.2))); id=fbm3(q*3.);' },
  cloth: { rough: 0.97, deep: 0.003, peel: 0.6, run: 0, bare: 0, under: lighter(0.3, '#cdbfa6'), stain: '#231d1a',
    face: 'float far=smoothstep(.004,.001,max(fwidth(q.x),fwidth(q.y))); h=.5+(.25*sin(q.x*900.)*sin(q.y*900.))*far+(fbm3(q*11.)-.5)*.9; id=fbm3(q*2.6); gap=smoothstep(.58,.8,fbm3(q*6.+2.))*.3;' },
  stone: { rough: 0.9, deep: 0.018, peel: 0.3, run: 0.7, bare: 0, under: lighter(0.2, '#c9c2b0'), stain: '#2f352c',
    face: 'h=fbm(q*4.)*1.1+fbm3(q*20.)*.35; gap=smoothstep(.045,.0,crack(q*.8+.35*vec2(fbm3(q*2.6),fbm3(q*2.6+9.))))*smoothstep(.45,.6,fbm3(q*.8+4.)); h-=gap*.9+smoothstep(.58,.74,fbm3(q*7.+2.))*.3; id=fbm3(q*.9);' },
  glass: { rough: 0.22, deep: 0.0006, peel: 0, run: 0.35, bare: 0.1, under: lighter(0.1), stain: '#3a3f3c', face: 'h=fbm3(q*3.)*.6; id=.5; gap=smoothstep(.5,.75,fbm3(q*5.))*.12;' },
  boards: { rough: 0.8, deep: 0.013, peel: 0.8, run: 0.8, bare: 0.12, under: of('#7f6a50'), stain: '#2b2620',
    face: 'float r=q.x/.135,i=floor(r),f=fract(r),cut=q.y/1.1+h21(vec2(i,3.))*7.; id=h21(vec2(i,floor(cut))); gap=smoothstep(.10,.0,f); h=f*.55+fbm3(vec2(q.y*3.+id*9.,q.x*34.))*.42-1.2*smoothstep(.06,.0,f)-.8*smoothstep(.012,.0,abs(fract(cut)-.5)*1.1);' },
  slate: { rough: 0.75, deep: 0.022, peel: 0.2, run: 0.6, bare: 0.05, under: lighter(0.3, '#aeb3a8'), stain: '#39402f',
    face: 'float r=q.y/.17,i=floor(r),f=fract(r),x=q.x/.21+mod(i,2.)*.5+h21(vec2(i,1.))*.3,g=fract(x); id=h21(vec2(floor(x),i)); float e=f+(id-.5)*.25,s=smoothstep(.07,.0,min(g,1.-g)); h=(1.-e)*.9+id*.35+fbm3(q*22.)*.25-s; gap=max(smoothstep(.16,.0,e),s*.8);' },
  tin: { rough: 0.6, metal: 0.3, deep: 0.02, peel: 0.8, run: 1, bare: 0.2, under: of('#8a4f30'), stain: '#6a3a22',
    face: 'id=h21(vec2(floor(q.x/.7),floor(q.y/.9))); gap=smoothstep(.02,.0,abs(fract(q.y/.9)-.02)); h=(.5+.5*sin(q.x*78.))*.9+fbm3(q*9.)*.2+gap*.5;' },
  sand: { rough: 1, deep: 0.02, peel: 0, run: 0, bare: 0, under: lighter(0.2), stain: '#4a4234',
    face: 'h=fbm3(q*vec2(2.,9.)+fbm3(q*2.)*1.2)*.9+vn(q*70.)*.32; id=fbm3(q*1.2); gap=smoothstep(.93,.97,vn(q*31.))*.7;' },
  grass: { rough: 1, deep: 0.05, peel: 0, run: 0, bare: 0, under: lighter(0.25, '#b9a964'), stain: '#26301c',
    face: 'h=fbm(q*7.)*1.1+fbm3(q*vec2(40.,18.))*.6; id=fbm3(q*.7); gap=smoothstep(.55,.8,fbm3(q*2.3))*.35;' },
  earth: { rough: 1, deep: 0.03, peel: 0, run: 0, bare: 0, under: lighter(0.2), stain: '#2a241b',
    face: 'h=fbm(q*6.)*.9+fbm3(q*30.)*.35; id=fbm3(q*1.4); gap=smoothstep(.35,.6,1.-abs(fbm3(vec2(q.x*.8,q.y*3.))-.5)*4.)*.3;' },
};

const HEAD = 'varying vec4 vG; varying vec3 vW; varying float vUp;';
const VERTEX = `
  vec3 gs=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz)); vec4 gw=vec4(transformed,1.); vec3 gn=normal; vec2 shift=vec2(0.);
  #ifdef USE_INSTANCING
    gs*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); gw=instanceMatrix*gw; gn=mat3(instanceMatrix)*gn; shift=vec2(gl_InstanceID%37,gl_InstanceID%23)*.37;
  #endif
  vec3 ga=abs(normal); vec2 gr=ga.x>ga.y&&ga.x>ga.z?gs.yz:ga.y>ga.z?gs.xz:gs.xy; if(grain.w<0.) gr=gr.yx; if(grain.z==0.) gr=vec2((gs.x+gs.y+gs.z)/3.);
  vG=vec4(grain.xy,abs(grain.zw))*gr.xyxy; if(grain.z==0.) vG.xy+=shift; vW=(modelMatrix*gw).xyz; vUp=normalize(mat3(modelMatrix)*gn).y;`;

/** `kind` tells the program; everything else is only numbers. */
export function surface(nz: { value: THREE.Texture }, kind: Kind, color: string, o: THREE.MeshStandardMaterialParameters & Wear = {}): THREE.MeshStandardMaterial {
  const { under, stain, worn = 0.35, relief = 1, scale = 1, foot = 0, ground = 0, dust = 0, room = [0, 0, 0], ...rest } = o, s = STUFF[kind], [below, far] = under ? [under, 1] : s.under, bare = new THREE.Color(below);
  const m = new THREE.MeshStandardMaterial({ color, roughness: s.rough, metalness: s.metal ?? 0, ...rest });
  const uniforms = {
    nz, uUnder: { value: new THREE.Vector4(bare.r, bare.g, bare.b, far) }, uStain: { value: new THREE.Color(stain ?? s.stain) },
    uWorn: { value: new THREE.Vector3(worn, s.peel * worn, s.run * worn) }, uShape: { value: new THREE.Vector3(scale, s.deep * relief / scale, s.bare) }, uDirt: { value: new THREE.Vector3(foot, ground, dust) }, uRoom: { value: new THREE.Vector3(...room) },
  };
  m.userData = { kind, uniforms };
  m.customProgramCacheKey = () => kind;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 grain; ${HEAD}`).replace('#include <project_vertex>', `#include <project_vertex>${VERTEX}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
${HEAD} uniform vec4 uUnder; uniform vec3 uStain,uWorn,uShape,uDirt,uRoom; ${NOISE}
float aBare,aHigh,aGap,aWet=0.;
float face(vec2 q,out float gap,out float id){ float h=0.; gap=0.; id=0.; ${s.face} return h; }`)
      .replace('#include <color_fragment>', '').replace('#include <map_fragment>', `#include <map_fragment>
#include <color_fragment>
  vec2 q=(vG.xy+vG.zw*3.7)*uShape.x; float aId; aHigh=face(q,aGap,aId);
  { vec3 col=diffuseColor.rgb*(.80+aId*.42)*(.86+aHigh*.24); float edge=0.;
    if(vG.z>0.){ vec2 e=vG.zw-abs(vG.xy); edge=(1.-smoothstep(.0,.006+.030*vn(q*23.),min(e.x,e.y)))*smoothstep(.34,.66,fbm3(q*2.3+11.)); }
    float gone=${kind === 'plaster' || kind === 'painted' ? 'smoothstep(.50,.70,fbm(q*2.4+7.)+(aHigh-.5)*.30)' : 'smoothstep(.55,.63,fbm(q*2.4+7.)+(aHigh-.5)*.16)'}*uWorn.y; aBare=clamp(max(gone,edge*min(1.,uWorn.x*1.6)),0.,1.);
    col=mix(col,mix(col,uUnder.rgb,uUnder.w)*(.8+aHigh*.35),aBare);
    float side=1.-smoothstep(.5,.8,abs(vUp)); col=mix(col,uStain,smoothstep(.52,.8,fbm3(vec2((vW.x+vW.z)*8.,vW.y*.7)))*.55*uWorn.z*side);
    col=mix(col,uStain*.6,clamp(aGap,0.,1.)*.72);
    ${kind === 'sand' ? `if(uDirt.x>0.){ float up=vW.y-uDirt.y+(fbm3(q*1.6)-.5)*.012; aWet=smoothstep(.006,-.004,up); col*=mix(vec3(1.),vec3(.40,.38,.39),max(aWet,smoothstep(uDirt.x,0.,up)*.45)); }`      // under the line it is wet, and a little over it still damp
      : 'if(uDirt.x>0.) col=mix(col,vec3(.045,.045,.035),smoothstep(uDirt.x,0.,vW.y-uDirt.y-vn(q*5.)*.12)*.7);'}
    if(uDirt.z>0.) col=mix(col,vec3(.42,.39,.34),smoothstep(.35,.9,vUp)*uDirt.z*(.35+.65*smoothstep(.3,.65,fbm3(q*3.))));
    if(uRoom.z>0.){ vec4 far=exp(-max(vec4(uRoom.xy-abs(vW.xz),vW.y,uRoom.z-vW.y),0.)*vec4(3.2,3.2,3.6,3.)); col*=mix(vec3(1.),vec3(.34,.28,.26),min(1.,dot(far,vec4(1.))-max(max(far.x,far.y),max(far.z,far.w)))); }
    diffuseColor.rgb=col; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor=clamp(roughnessFactor+aBare*uShape.z-aHigh*.10+.05+aGap*.12-aWet*.78,.12,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec2 qx=dFdx(q),qy=dFdy(q); float ep=clamp(max(max(abs(qx.x)+abs(qy.x),abs(qx.y)+abs(qy.y))*.8,.0025),.0025,.05),g1,i1,g2,i2,h0=aHigh-aGap*.5;
    vec2 aSlope=vec2(face(q+vec2(ep,0.),g1,i1)-g1*.5-h0,face(q+vec2(0.,ep),g2,i2)-g2*.5-h0)/ep*uShape.y*smoothstep(34.,9.,length(vViewPosition))*(1.-aWet*.7);
    vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float det=dot(sx,r1);
    if(abs(det)>1e-14){ vec3 lift=(aSlope.x*(r1*qx.x+r2*qy.x)+aSlope.y*(r1*qx.y+r2*qy.y))/det; float l=length(lift); normal=normalize(normal-lift*min(1.,1.3/max(l,1e-5))); } }`);
  };
  return m;
}

/** How much longer the grain of a face is for a thing of this scale. The shader does the same sum. */
export function stretched(n: THREE.Vector3, k: readonly [number, number, number, number], s: THREE.Vector3): [number, number, number, number] {
  let u = (s.x + s.y + s.z) / 3, v = u;
  if (k[2]) { const [x, y, z] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)], [a, b] = x > y && x > z ? [s.y, s.z] : y > z ? [s.x, s.z] : [s.x, s.y]; [u, v] = k[3] < 0 ? [b, a] : [a, b]; }
  return [k[0] * u, k[1] * v, k[2] * u, k[3] * v];
}

type Axis = 'x' | 'y' | 'z';
const AXES = ['x', 'y', 'z'] as const;
/** Tells a shape where on its own surface each point is, in metres: across the grain and along it, then half of how wide and how long that face is
 *  (0 where nothing has an edge to wear). The last is negative when the grain runs along the earlier of the face's two axes. */
export function grained<G extends THREE.BufferGeometry>(g: G, along?: Axis): G {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute | undefined, out = new Float32Array(p.count * 4);
  const o = ((g as unknown as { parameters?: Record<string, number> }).parameters ?? {}) as Record<string, number>, set = (i: number, u: number, v: number) => { out[i * 4] = u; out[i * 4 + 1] = v; };
  const wrap = (wide: number, long: number, turned = false) => { for (let i = 0; i < p.count; i++) if (turned) set(i, uv!.getY(i) * wide, uv!.getX(i) * long); else set(i, uv!.getX(i) * wide, uv!.getY(i) * long); };
  if (uv && (g.type === 'CylinderGeometry' || g.type === 'ConeGeometry')) {
    const r = Math.max(o.radiusTop ?? 0, o.radiusBottom ?? o.radius ?? 0), body = (o.radialSegments! + 1) * (o.heightSegments! + 1); wrap(r * o.thetaLength!, o.height!);
    for (let i = body; i < p.count; i++) set(i, (uv.getX(i) - 0.5) * 2 * r, (uv.getY(i) - 0.5) * 2 * r);
  } else if (uv && g.type === 'SphereGeometry') wrap(o.radius! * o.phiLength!, o.radius! * o.thetaLength!);
  else if (uv && g.type === 'TorusGeometry') wrap(o.tube! * Math.PI * 2, o.radius! * o.arc!, true);
  else if (uv && g.type === 'TubeGeometry') wrap(o.radius! * Math.PI * 2, (o.path as unknown as THREE.Curve<THREE.Vector3>).getLength(), true);
  else if (uv && (g.type === 'LatheGeometry' || g.type === 'CapsuleGeometry')) {
    const line = g.type === 'LatheGeometry' ? o.points as unknown as THREE.Vector2[] : [new THREE.Vector2(o.radius!, 0), new THREE.Vector2(o.radius!, o.height! + o.radius! * Math.PI)];
    wrap(Math.max(...line.map((a) => a.x)) * (o.phiLength ?? Math.PI * 2), line.reduce((s, a, i) => s + (i ? a.distanceTo(line[i - 1]!) : 0), 0));
  } else {
    g.computeBoundingBox(); const size = g.boundingBox!.getSize(new THREE.Vector3()), mid = g.boundingBox!.getCenter(new THREE.Vector3()), box = g.type === 'BoxGeometry';
    const order = [0, 1, 2].sort((a, b) => size.getComponent(b) - size.getComponent(a) || a - b); if (along) { const a = AXES.indexOf(along); order.splice(order.indexOf(a), 1); order.unshift(a); }
    const N = new THREE.Vector3(), V = new THREE.Vector3(), U = new THREE.Vector3(), P = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      N.fromBufferAttribute(n, i); const a = order.find((k) => Math.abs(N.getComponent(k)) < 0.72)!; V.set(0, 0, 0).setComponent(a, 1).addScaledVector(N, -N.getComponent(a)).normalize(); U.crossVectors(V, N);
      P.fromBufferAttribute(p, i).sub(mid); set(i, P.dot(U), P.dot(V));
      if (!box) continue;
      const face = [0, 1, 2].filter((k) => Math.abs(N.getComponent(k)) < 0.5), other = face.find((k) => k !== a)!; out[i * 4 + 2] = size.getComponent(other) / 2; out[i * 4 + 3] = size.getComponent(a) / 2 * (a === face[0] ? -1 : 1);
    }
  }
  g.setAttribute('grain', new THREE.BufferAttribute(out, 4)); return g;
}

/** Which way a picture lies on each side of a box, as three.js has it: to the right, then up. */
const SIDES = [[0, 1, [0, 0, -1], [0, 1, 0]], [0, -1, [0, 0, 1], [0, 1, 0]], [1, 1, [1, 0, 0], [0, 0, -1]], [1, -1, [1, 0, 0], [0, 0, 1]], [2, 1, [1, 0, 0], [0, 1, 0]], [2, -1, [-1, 0, 0], [0, 1, 0]]] as const;
/** A box with its edges taken off, for the light to catch. 44 triangles, and no bigger than the plain one. */
export function chamfered(w: number, h: number, d: number, by = Math.min(0.015, Math.max(0.008, Math.min(w, h, d) * 0.12)), along?: Axis): THREE.BufferGeometry {
  by = Math.min(by, Math.min(w, h, d) / 4); const half = [w / 2, h / 2, d / 2] as const, flat = half.map((x) => x - by), at: number[] = [], up: number[] = [], uv: number[] = [], grain: number[] = [], faces: number[] = [];
  const order = [0, 1, 2].sort((a, b) => half[b]! - half[a]! || a - b); if (along) { const a = AXES.indexOf(along); order.splice(order.indexOf(a), 1); order.unshift(a); }
  const dot = (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
  const put = (P: number[], N: number[], side: (typeof SIDES)[number], k: number[]) => {
    at.push(...P); up.push(...N); grain.push(...k);
    for (const way of [side[2], side[3]]) { const long = Math.abs(dot(way, flat)) * 2; uv.push(Math.min(1, Math.max(0, dot(way, P) / long + 0.5))); }
  };
  const vec = (...on: [number, number][]) => { const v = [0, 0, 0]; for (const [a, x] of on) v[a] = x; return v; };
  for (const side of SIDES) {
    const [a, s, right, top] = side, i = at.length / 3, long = order.find((k) => k !== a)!, rest = [0, 1, 2].filter((k) => k !== a), wide = rest.find((k) => k !== long)!;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      const P = [0, 1, 2].map((k) => k === a ? s * half[a] : (right[k]! * x + top[k]! * y) * flat[k]!);
      put(P, vec([a, s]), side, [P[wide]!, P[long]!, flat[wide]!, flat[long]! * (long === rest[0] ? -1 : 1)]);
    }
    faces.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  const R = Math.SQRT1_2, slope = by * R;
  for (const [a, b, c] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]] as const) for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const i = at.length / 3, side = SIDES.find((f) => f[0] === a && f[1] === s)!, N = vec([a, s * R], [b, t * R]);
    for (const e of [-1, 1]) { put(vec([a, s * half[a]], [b, t * flat[b]!], [c, e * flat[c]!]), N, side, [-slope, e * flat[c]!, slope, flat[c]!]); put(vec([a, s * flat[a]!], [b, t * half[b]], [c, e * flat[c]!]), N, side, [slope, e * flat[c]!, slope, flat[c]!]); }
    if (s * t > 0) faces.push(i, i + 1, i + 3, i, i + 3, i + 2); else faces.push(i, i + 3, i + 1, i, i + 2, i + 3);
  }
  const T = 1 / Math.sqrt(3);
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    const i = at.length / 3, s = [x, y, z], side = SIDES.find((f) => f[0] === 0 && f[1] === x)!;
    for (const a of [0, 1, 2]) put(s.map((v, k) => v * (k === a ? half[k]! : flat[k]!)), s.map((v) => v * T), side, [0, 0, slope, slope]);
    if (x * y * z > 0) faces.push(i, i + 1, i + 2); else faces.push(i, i + 2, i + 1);
  }
  const g = new THREE.BufferGeometry(); for (const [name, v, n] of [['position', at, 3], ['normal', up, 3], ['uv', uv, 2], ['grain', grain, 4]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(v, n)); g.setIndex(faces); return g;
}

const MAPS = ['map', 'alphaMap', 'emissiveMap', 'normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'lightMap', 'envMap', 'displacementMap'] as const;
const digest = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = Math.imul(h, 33) ^ s.charCodeAt(i); return (h >>> 0).toString(36); };
/** Two things with the same signature are drawn by the same program, as long as the lamps are the same. After three's own list in WebGLPrograms. */
export function signature(m: THREE.Material, o: THREE.Object3D): string {
  const a = m as THREE.MeshStandardMaterial, s = m as THREE.ShaderMaterial, many = o instanceof THREE.InstancedMesh, colors = (o as THREE.Mesh).geometry?.attributes.color;
  return [m.type, s.isShaderMaterial ? digest(s.vertexShader + s.fragmentShader + JSON.stringify(s.defines ?? {})) : m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile ? '' : m.customProgramCacheKey(),
    m.side === THREE.DoubleSide ? 'both' : m.side === THREE.BackSide ? 'back' : '', !m.transparent && m.blending === THREE.NormalBlending ? '' : 'through', MAPS.filter((k) => a[k]).join('+'),
    many ? 'many' : '', many && o.instanceColor ? 'tinted' : '', m.vertexColors ? `painted${colors?.itemSize ?? 3}` : '', a.flatShading ? 'flat' : '', m.alphaTest > 0 ? 'cut' : '', (o as THREE.Mesh).geometry?.attributes.normal ? '' : 'bare'].join('|');
}
