// The sea, and the sky over it: all the way round, or through a window. It is one sea, and it always runs towards the stern.
import * as THREE from 'three';
import { NOISE } from './noise.ts';
import { SKY } from './sky.ts';
import { WATER, WAVES } from './water.ts';

type P3 = [number, number, number];
type Host = { scene: THREE.Scene; nz: { value: THREE.Texture } };
export interface Sea {
  /** `spare`: one set of waves fewer. */
  update(t: number, spare?: boolean): void;
}
/** How far the water is drawn, and the sky behind it. The camera has to see further than both. */
const FAR = 385, SKIRT = 395;
/** What is below the windows of a house. */
const DOWN = -2.6;

/** Turns a direction so that the stern is at −z, the way the sky is written. */
const TURN = 'vec3 about(vec3 r){ return vec3(-astern*r.x,r.y,-astern*r.z); }';
/** What a point of the water looks like. `p` where it was before the waves moved it by `o`, `v` towards the eye, `d` how far that is, `up` how high the eye is over the water, `shore` as `coast` gives it. */
const PAINT = `
${TURN}
vec3 chop(vec2 p,float amp){ const vec2 e=vec2(.035,0.); float a=fbm3(p); return vec3(a-fbm3(p+e.xy),0.,a-fbm3(p+e.yx))/e.x*amp; }
float lace(vec2 p){ p+=.35*vec2(vn(p*1.7),vn(p*1.7+5.)); return max(1.-smoothstep(.02,.20,crack(p)),(1.-smoothstep(.02,.2,crack(p*2.3+3.)))*.75); }
vec3 water(vec2 p,vec3 o,vec3 n,float spread,vec3 v,float d,float up,vec2 shore){
  vec2 s=p*astern, q=s-vec2(0.,t*.16); float near=exp(-d*.055), c=shore.x;                    // small ripples ride along
  vec3 rip=chop(q*1.25-t*.05,.085)*mix(.5,1.,near)+chop(q.yx*3.7+t*.07,.05)*near+chop(q*9.-t*.15,.022)*exp(-d*.16); n=normalize(n+vec3(rip.x,0.,rip.z)*astern*smoothstep(-.3,1.4,c));
  float nv=max(dot(n,v),.02), F=min(.025+.975*pow(1.-nv,5.),.86)*mix(1.,.74,smoothstep(8.,60.,d));
  vec3 r=reflect(-v,n); r.y=abs(r.y)+.015; r=about(normalize(r)); vec3 look=about(-v), sun=about(SUN);
  vec3 sky=skyBase(r); sky=mix(sky,sky*.62+vec3(.05,.05,.08),smoothstep(.5,.72,fbm3(vec2(atan(r.x,-r.z)*2.6,r.y*8.5)))*.7);
  float facing=max(dot(normalize(look.xz),SIDE),0.);
  vec3 body=mix(vec3(.022,.105,.15),vec3(.07,.24,.265),smoothstep(-.12,.16,o.y)*.8+(1.-nv)*.12);
  body+=vec3(.06,.20,.155)*smoothstep(.02,.15,o.y)*(.25+.75*facing*facing)*(1.-F);             // light coming through the crests
  body=mix(body,vec3(.40,.48,.39),exp(-max(c,0.)*1.05)*.75);                                    // the sand showing through
  vec3 col=mix(body,sky,F);
  // the road the sun lays on it, broken into dabs that are never smaller than the eye can hold
  float g=max(dot(r,SUN),0.); vec2 dab=vec2(atan(look.x,-look.z)*70.,up*170./d); float wink=smoothstep(.42,.62,fbm3(dab*.5+vec2(t*.10,-t*.33)))*.75+.35;
  col+=vec3(1.5,.92,.46)*((pow(g,420.)*2.6+pow(g,60.)*.5)*wink+pow(g,12.)*.11);
  // foam: where the surface folds, in torn strips that drift after it, and along the sand
  vec2 b=s+o.xz*astern*.6-vec2(0.,t*.10); float L=lace(b*1.55), thin=exp(-d*.03), away=smoothstep(1.,3.2,c);
  float crest=smoothstep(.09,.27,1.-spread+o.y*.9+(fbm3(b*.8)-.5)*.42)*away, foam=crest*mix(.42,L*.85+.15,thin);
  vec2 bent=vec2(b.x*.55+fbm3(b*.23)*2.6,b.y*.16+fbm3(b*.11+5.)*.8); float strip=smoothstep(.50,.68,fbm3(bent+t*.004))*smoothstep(.32,.56,fbm3(b*.31+8.));
  foam=max(foam,strip*mix(.2,L*.8,thin)*smoothstep(1.6,5.,c)*exp(-d*.035));
  float side=smoothstep(.55,.0,c)*(1.-shore.y)*(.3+L*.6); foam=max(foam,side);                  // it slaps against the stone
  float a=c-run(p); vec2 h=p*1.55; float lace2=lace(h+vec2(0.,run(p)*2.)), lip=exp(-pow((a-.05)/.075,2.)), wash=smoothstep(1.05,.05,a)*lace2, last=exp(-pow((a-1.15-sin(p.x*1.3+t*.3)*.18)/.16,2.))*(lace2*.7+.3);
  foam=max(foam,max(lip,max(wash*.85,last*.7))*shore.y*step(0.,a));
  vec3 white=mix(vec3(.56,.63,.68),vec3(1.05,.88,.69),clamp(.35+dot(n,sun)*1.1,0.,1.)); col=mix(col,white,clamp(foam,0.,1.)*.92);
  // the air in between: at the very edge there is no telling the two apart
  vec3 edge=skyBase(normalize(vec3(look.x,.004,look.z))); col=mix(col,mix(edge,vec3(.13,.24,.31),.6),smoothstep(30.,330.,d)*.72);
  return mix(col,edge,smoothstep(150.,${FAR}.,d)); }
float grain(float d,float up){ return d*d/(max(up,.5)*800.); }
vec4 out_(vec3 c){ return vec4(pow(max(c,0.),vec3(2.2))*1.15,1.); }
`;
const HEAD = `${NOISE}${SKY}${WATER}`;

const uniforms = (nz: Host['nz'], astern: 1 | -1, beach: boolean, level: number) => ({ nz, t: { value: 0 }, sets: { value: WAVES.length }, astern: { value: astern }, beach: { value: beach ? 1 : 0 }, level: { value: level } });
const named = (m: THREE.ShaderMaterial) => { m.userData.kind = 'sea'; return m; };

export const waterMaterial = (nz: Host['nz'], o: { astern: 1 | -1; level: number; coast: boolean }) => named(new THREE.ShaderMaterial({
  uniforms: uniforms(nz, o.astern, o.coast, o.level),
  vertexShader: `uniform float level; varying vec3 vW; varying vec2 vP; ${WATER}
    void main(){ vec3 p=(modelMatrix*vec4(position,1.)).xyz; vP=p.xz; vec2 c=coast(p.xz); vec3 o,n; float j; waves(p.xz*astern,calm(c.x),length(position.xz)*.045,o,n,j);
      p=vec3(p.x+o.x*astern,level+o.y,p.z+o.z*astern); if(c.y>.5&&c.x<1.) p.y=max(p.y,strand(c.x)+.008);              // the last of it is a thin sheet lying on the sand
      vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  fragmentShader: `uniform float level; varying vec3 vW; varying vec2 vP; ${HEAD}${PAINT}
    void main(){ vec2 c=coast(vP); if(c.y>.5&&c.x<run(vP)) discard;
      vec3 v=cameraPosition-vW, o,n; float d=length(v), up=cameraPosition.y-level, j; waves(vP*astern,calm(c.x),grain(d,up),o,n,j); o.xz*=astern; n.xz*=astern;
      gl_FragColor=out_(water(vP,o,n,j,v/d,d,up,c)); }`,
}));
export const skyMaterial = (nz: Host['nz'], astern: 1 | -1) => named(new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { nz, t: { value: 0 }, astern: { value: astern } },
  vertexShader: 'varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
  fragmentShader: `varying vec3 vW; uniform float t, astern; ${NOISE}${SKY}${TURN}
    void main(){ vec3 r=about(normalize(vW-cameraPosition)); vec3 c=r.y>0.?skyFull(r,t):skyBase(normalize(vec3(r.x,.004,r.z))); gl_FragColor=vec4(pow(max(c,0.),vec3(2.2))*1.15,1.); }`,
}));
/** A pane with all of it behind: each point looks out along its own line, so the horizon is where it should be from wherever you stand. */
export const windowMaterial = (nz: Host['nz'], astern: 1 | -1 = 1, level = DOWN, eye?: P3) => named(new THREE.ShaderMaterial({
  uniforms: { ...uniforms(nz, astern, false, level), eye: { value: new THREE.Vector4(...(eye ?? [0, 0, 0]), eye ? 1 : 0) } },
  vertexShader: 'varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
  fragmentShader: `uniform float level; uniform vec4 eye; varying vec3 vW; ${HEAD}${PAINT}
    void main(){ vec3 e=mix(cameraPosition,eye.xyz,eye.w), r=normalize(vW-e); float up=e.y-level, d=up/max(-r.y,1e-4);
      if(d>${FAR}.){ gl_FragColor=out_(r.y>0.?skyFull(about(r),t):skyBase(about(normalize(vec3(r.x,.004,r.z))))); return; }
      vec3 o=vec3(0.),n=vec3(0.,1.,0.); float j=1.; vec2 p; for(int i=0;i<3;i++){ p=e.xz+r.xz*d-o.xz; waves(p*astern,1.,grain(d,up),o,n,j); o.xz*=astern; d=(up-o.y)/max(-r.y,1e-4); }
      n.xz*=astern; gl_FragColor=out_(water(p,o,n,j,-r,d,up,vec2(99.,0.))); }`,
}));

/** Rings round the middle, close together at your feet and far apart at the horizon. */
function rings(around: number, out: number, inner: number): THREE.BufferGeometry {
  const at = new Float32Array((out + 1) * (around + 1) * 3), faces: number[] = []; let i = 0;
  for (let b = 0; b <= out; b++) { const r = inner * (FAR / inner) ** (b / out); for (let a = 0; a <= around; a++) { const k = a / around * Math.PI * 2; at[i++] = Math.sin(k) * r; i++; at[i++] = -Math.cos(k) * r; } }
  for (let b = 0; b < out; b++) for (let a = 0; a < around; a++) { const p = b * (around + 1) + a, q = p + around + 1; faces.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setIndex(faces); return g;
}
/** Sea and sky all the way round. `level`: where the water stands; `coast`: whether there is a beach for it to run up. Both are drawn after everything else, so that nobody paints what is hidden. */
export function openSea({ scene, nz }: Host, o: { astern: 1 | -1; level: number; coast: boolean }): Sea {
  const water = new THREE.Mesh(rings(288, 170, 2.4), waterMaterial(nz, o)), sky = new THREE.Mesh(new THREE.SphereGeometry(SKIRT, 48, 24), skyMaterial(nz, o.astern));
  water.userData.part = 'water'; water.raycast = () => {}; water.renderOrder = 1; sky.userData.part = 'sea'; sky.renderOrder = 2;
  for (const m of [water, sky]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = false; scene.add(m); }
  const w = water.material.uniforms, s = sky.material.uniforms;
  return { update(t, spare) { w.t!.value = s.t!.value = t; w.sets!.value = WAVES.length - (spare ? 1 : 0); } };
}
/** The same through a window. With `eye` it is a picture of the sea, and stays as it is when you move. */
export function windowSea({ scene, nz }: Host, w: number, h: number, [x, y, z]: P3, yaw: number, o: { eye?: P3 } = {}): Sea {
  const m = windowMaterial(nz, 1, DOWN, o.eye), pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  pane.position.set(x, y, z); pane.rotation.y = yaw; pane.userData.part = 'window'; pane.renderOrder = 1; scene.add(pane);
  return { update(t, spare) { m.uniforms.t!.value = t; m.uniforms.sets!.value = WAVES.length - (spare ? 1 : 0); } };
}
