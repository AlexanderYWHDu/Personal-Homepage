// The picture is painted, not filtered: scene -> structure tensor -> blur -> anisotropic Kuwahara for the underpainting,
// then three sizes of brushstroke laid over it, big ones first and small ones only where there is something to describe.
// Every stroke takes its colour from the picture beneath it and stops at the edges it meets. It runs along an edge where there is one,
// and elsewhere the way the thing itself runs (guide.ts).
// Strokes hang at fixed directions round the viewer, so they turn with the room instead of sticking to the glass.
// The scene writes a "keep sharp" mask into alpha so record sleeves stay legible.
import * as THREE from 'three';
import { createGuide } from './guide.ts';
import type { Quality } from './quality.ts';

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const HEAD = `
  varying vec2 vUv; uniform vec2 res;
  vec2 flow(vec3 g, out float A){            // g = (E, G, F)
    float d = sqrt((g.x-g.y)*(g.x-g.y) + 4.*g.z*g.z);
    float l1 = .5*(g.x+g.y+d), l2 = .5*(g.x+g.y-d);
    A = (l1-l2)/(l1+l2+1e-7);
    vec2 t = vec2(l1-g.x, -g.z); float n = length(t);
    return n > 1e-7 ? t/n : vec2(0.,1.);
  }`;

/** The brushes, as shares of the picture's height: half the length and half the width of a stroke, how far apart they are laid,
 *  how much has to be going on in a place before one is needed there, and how many are put down regardless. */
export const BRUSHES = [
  { long: 0.05, wide: 0.012, cell: 0.021, need: 0, spare: 0.9 },
  { long: 0.026, wide: 0.0062, cell: 0.0115, need: 0.045, spare: 0.25 },
  { long: 0.012, wide: 0.0028, cell: 0.0058, need: 0.1, spare: 0.05 },
];

/** Something to be drawn, and what it will be drawn with: enough for a program to be made for it beforehand. */
export interface Tool { object: THREE.Object3D; camera: THREE.Camera; scene: THREE.Scene }
export interface Paint {
  /** Everything it draws with, to be got ready. */
  tools(): Tool[];
  /** How far away everything in the picture is. */
  readonly depth: THREE.DepthTexture;
  setSize(w: number, h: number): void;
  set(q: Quality, on: boolean): void;
  /** `dim` is how much of the light has gone, 0…1. */
  render(world: THREE.Scene, camera: THREE.Camera, dim?: number): void;
  dispose(): void;
}
type Uniforms = Record<string, THREE.Texture | THREE.IUniform>;

export function createPaint(renderer: THREE.WebGLRenderer): Paint {
  const rt = (o: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const depth = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType), raw = rt({ samples: 4, depthBuffer: true, depthTexture: depth }), toned = rt(), t1 = rt(), t2 = rt(), oil = rt(), guide = createGuide(depth);

  const N = 256, px = new Uint8Array(N * N * 4);
  for (let i = 0; i < px.length; i++) px[i] = Math.random() * 256;
  const noise = new THREE.DataTexture(px, N, N);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.minFilter = noise.magFilter = THREE.LinearFilter; noise.needsUpdate = true;

  const res = { value: new THREE.Vector2() }, on = { value: 1 }, radius = { value: 7 }, bristle = { value: 1 }, dim = { value: 0 }; let fine = true, contact = true;
  const pass = (uniforms: Uniforms, body: string) => new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, vertexShader: VERT, fragmentShader: HEAD + body,
    uniforms: { res, ...Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, v instanceof THREE.Texture ? { value: v } : v])) },
  });

  const mTone = pass({ tex: raw.texture, guide: guide.texture }, `uniform sampler2D tex, guide;
    void main(){ vec4 c = texture2D(tex, vUv); vec3 x = max(c.rgb,0.)*1.15;
      // where things meet it is dark and warm; four taps take out the grain of it, and light that is strong enough gets in anyway
      vec2 p = 2./res; float shut = 1.-(texture2D(guide, vUv+vec2(-p.x,-p.y)).a+texture2D(guide, vUv+vec2(p.x,-p.y)).a+texture2D(guide, vUv+vec2(-p.x,p.y)).a+texture2D(guide, vUv+p).a)*.25;
      x *= mix(vec3(1.), vec3(.4,.31,.27), shut*(1.-smoothstep(.5,.9,dot(x, vec3(.3,.59,.11)))));
      x = clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
      gl_FragColor = vec4(pow(x, vec3(1./2.2)), 1.-smoothstep(.55,.95,c.a)); }`);

  const mTensor = pass({ tex: toned.texture }, `uniform sampler2D tex;
    void main(){ vec2 p = 1./res;
      #define T(x,y) texture2D(tex, vUv+vec2(x,y)*p).rgb
      vec3 gx = (T(1.,-1.)+2.*T(1.,0.)+T(1.,1.)-T(-1.,-1.)-2.*T(-1.,0.)-T(-1.,1.))/4.;
      vec3 gy = (T(-1.,1.)+2.*T(0.,1.)+T(1.,1.)-T(-1.,-1.)-2.*T(0.,-1.)-T(1.,-1.))/4.;
      gl_FragColor = vec4(dot(gx,gx), dot(gy,gy), dot(gx,gy), 1.); }`);

  const blur = (src: THREE.WebGLRenderTarget, dir: string) => pass({ tex: src.texture }, `uniform sampler2D tex;
    void main(){ vec3 s = vec3(0.); float w = 0.;
      for (int i=-6;i<=6;i++){ float f=float(i), g=exp(-f*f/16.);
        s += texture2D(tex, vUv + ${dir}*f*1.4/res).rgb*g; w += g; }
      gl_FragColor = vec4(s/w,1.); }`);
  const mBlurX = blur(t1, 'vec2(1.,0.)'), mBlurY = blur(t2, 'vec2(0.,1.)');

  const mOil = pass({ tex: toned.texture, ten: t1.texture, radius }, `uniform sampler2D tex, ten; uniform float radius;
    void main(){
      float A; vec2 t = flow(texture2D(ten, vUv).rgb, A), q = vec2(-t.y, t.x);
      vec4 c0 = texture2D(tex, vUv);
      float R = mix(radius, 1.6, c0.a), a = R*(1.+A*.9), b = R/(1.+A*.7);
      const float ze = .34, zc = .58; float eta = (ze+cos(zc))/(sin(zc)*sin(zc));
      vec4 m[8]; vec3 s[8];
      for (int k=0;k<8;k++){ m[k]=vec4(0.); s[k]=vec3(0.); }
      for (int j=-SAMPLES;j<=SAMPLES;j++) for (int i=-SAMPLES;i<=SAMPLES;i++){
        vec2 u = vec2(float(i),float(j))/float(SAMPLES); if (dot(u,u) > 1.05) continue;
        vec3 c = texture2D(tex, vUv + (t*u.x*a + q*u.y*b)/res).rgb, cc = c*c;
        vec2 v = u*.5; float w[8]; float sum=0., z, vx, vy;
        vx = ze-eta*v.x*v.x; vy = ze-eta*v.y*v.y;
        z=max(0., v.y+vx); w[0]=z*z; z=max(0.,-v.x+vy); w[2]=z*z;
        z=max(0.,-v.y+vx); w[4]=z*z; z=max(0., v.x+vy); w[6]=z*z;
        v = .70710678*vec2(v.x-v.y, v.x+v.y);
        vx = ze-eta*v.x*v.x; vy = ze-eta*v.y*v.y;
        z=max(0., v.y+vx); w[1]=z*z; z=max(0.,-v.x+vy); w[3]=z*z;
        z=max(0.,-v.y+vx); w[5]=z*z; z=max(0., v.x+vy); w[7]=z*z;
        for (int k=0;k<8;k++) sum += w[k];
        float g = exp(-3.125*dot(v,v))/max(sum,1e-5);
        for (int k=0;k<8;k++){ float wk=w[k]*g; m[k]+=vec4(c*wk,wk); s[k]+=cc*wk; }
      }
      vec4 o = vec4(0.);
      for (int k=0;k<8;k++){
        vec3 mu = m[k].rgb/m[k].w, va = abs(s[k]/m[k].w - mu*mu);
        float w = 1./(1.+pow(6000.*(va.r+va.g+va.b), 3.));
        o += vec4(mu*w, w);
      }
      gl_FragColor = vec4(o.rgb/o.w, c0.a); }`);

  mOil.defines = { SAMPLES: 3 };

  // The strokes. One quad per cell of a grid laid round the viewer (u = compass direction, v = slope), four interleaved sets
  // drawn one after another so that neighbours overlap in no particular order, and always the same one.
  const turn = { value: new THREE.Matrix3() }, lens = { value: new THREE.Vector2() };
  const canvas = new THREE.WebGLRenderTarget(4, 4, { count: 2, depthBuffer: false });
  const easel = new THREE.Scene(), plane = new THREE.PlaneGeometry(2, 2);
  const mGround = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { tex: { value: oil.texture } },
    vertexShader: 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `in vec2 vUv; uniform sampler2D tex; layout(location=0) out vec4 paint; layout(location=1) out vec4 body;
      void main(){ paint = vec4(texture(tex, vUv).rgb, 1.); body = vec4(.3,.3,.3,1.); }` });
  const ground = new THREE.Mesh(plane, mGround); ground.frustumCulled = false; ground.renderOrder = -1; easel.add(ground);
  const layers = BRUSHES.map((brush, k) => {
    const geo = new THREE.InstancedBufferGeometry(); geo.index = plane.index; geo.setAttribute('position', plane.attributes.position!); geo.setAttribute('uv', plane.attributes.uv!);
    const grid = { value: new THREE.Vector4() }, low = { value: 0 };   // columns, rows, cell width, first column; first row
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide,
      uniforms: { guide: { value: guide.texture }, base: { value: oil.texture }, ten: { value: t1.texture }, noise: { value: noise }, res, turn, lens, grid, low,
        size: { value: new THREE.Vector2(brush.long, brush.wide) }, need: { value: brush.need }, spare: { value: brush.spare }, k: { value: k } },
      vertexShader: `uniform sampler2D base, ten, guide; uniform vec2 res, lens, size; uniform mat3 turn; uniform vec4 grid; uniform float need, spare, k, low;
        out vec2 st; out vec2 at; flat out vec3 tone; flat out vec3 mean; flat out vec4 luck;
        uvec4 pcg(uvec4 v){ v = v*1664525u+1013904223u; v.x+=v.y*v.w; v.y+=v.z*v.x; v.z+=v.x*v.y; v.w+=v.y*v.z; v ^= v>>16u; v.x+=v.y*v.w; v.y+=v.z*v.x; v.z+=v.x*v.y; v.w+=v.y*v.z; return v; }
        void main(){
          int cols = int(grid.x), rows = int(grid.y), n = gl_InstanceID, set = n/(cols*rows); n -= set*cols*rows;
          float c = grid.w + float(n%cols)*2. + float(set&1), r = low + float(n/cols)*2. + float(set>>1);
          vec4 h = vec4(pcg(uvec4(uint(int(c)+100000), uint(int(r)+100000), uint(k), 7u)) >> 8u)/16777216., h2 = fract(h*vec4(97.,113.,131.,151.)+h.yzwx*31.);
          float a = (c + h.x)*grid.z, v = (r + h.y)*grid.z*.9;
          vec3 d = turn*vec3(cos(v)*sin(a), sin(v), -cos(v)*cos(a));
          gl_Position = vec4(2.,2.,2.,1.); st = at = vec2(0.); tone = mean = vec3(0.); luck = h2;
          if (d.z > -.2) return;
          vec2 mid = d.xy/-d.z*lens, uv0 = mid*.5+.5;
          if (max(abs(mid.x),abs(mid.y)) > 1.12) return;
          uv0 = clamp(uv0, .002, .998);
          vec4 col = texture(base, uv0); vec3 g = texture(ten, uv0).rgb; float busy = sqrt(g.x+g.y);
          vec4 lie = texelFetch(guide, ivec2(uv0*vec2(textureSize(guide, 0))), 0); float much = max(lie.b, smoothstep(.03, .12, busy)), least = need*mix(1., .45, much);
          float grown = h.z < spare ? 1. : smoothstep(least*.8, least*1.3+1e-4, max(busy, lie.b*.08));     // small strokes grow in as they are needed, so nothing pops
          if (col.a > .5 || grown < .05) return;
          // along an edge where there is one; otherwise the way the thing itself runs, never twice quite the same
          float D = sqrt((g.x-g.y)*(g.x-g.y)+4.*g.z*g.z), l1 = .5*(g.x+g.y+D), A = D/(g.x+g.y+1e-5);
          vec2 e = vec2(l1-g.x, -g.z); float en = length(e); e = en > 1e-7 ? e/en : vec2(0.,1.); if (e.x < 0.) e = -e;
          float free = sin(a*2.9+v*1.7)*.09 + sin(v*4.3-a*1.3)*.07 + (h.w-.5)*.28, fc = cos(free), fs = sin(free); vec2 f = vec2(lie.r*fc-lie.g*fs, lie.r*fs+lie.g*fc); if (dot(e,f) < 0.) e = -e;
          float held = smoothstep(.25,.7,A)*smoothstep(.012,.05,busy);
          vec2 t = normalize(mix(f, e, held)), q = vec2(-t.y, t.x);
          float edge = 1.+dot(mid/lens,mid/lens)*.5, big = (.72+h2.x*.6)*edge*grown*(k < .5 ? mix(1., .55, much) : 1.);
          vec2 s = size*big*vec2(mix(1., 1.25, held), mix(1., .7, held));
          st = position.xy; vec2 off = (t*st.x*s.x + q*(st.y + (h2.y-.5)*.7*(st.x*st.x-.4))*s.y)*res.y;
          gl_Position = vec4(mid + off/res, 0., 1.); at = gl_Position.xy*.5+.5;
          mean = col.rgb;
          float lum = dot(mean, vec3(.3,.59,.11)), warm = (h2.z-.5)*mix(.0585,.0225,held);
          tone = mix(vec3(lum), mean, 1.12+(h2.w-.5)*.3)*(1.+(h.z-.5)*mix(.15,.07,held)) + vec3(warm, 0., -warm)*(.35+lum);
        }`,
      fragmentShader: `in vec2 st; in vec2 at; flat in vec3 tone; flat in vec3 mean; flat in vec4 luck; uniform sampler2D base, noise;
        layout(location=0) out vec4 paint; layout(location=1) out vec4 body;
        void main(){
          vec4 under = texture(base, at);
          float hair = texture(noise, vec2(st.x*.008+luck.x, st.y*.026+luck.y)).r*.7 + texture(noise, vec2(st.x*.014+luck.z, st.y*.062+luck.w)).g*.3;
          float along = st.x*.5+.5, side = abs(st.y);
          float a = smoothstep(1., .72, side + (hair-.5)*.5);                               // ragged down the sides
          a *= smoothstep(0., .1, along - (hair-.5)*.12 - side*side*.07);                    // put down round
          a *= smoothstep(-.06, .16, (1.-along)*1.35 - hair*.75 + .12);                     // and lifted off dry
          a *= 1.-smoothstep(.09, .2, distance(under.rgb, mean) + (hair-.5)*.05);           // not over the line
          a *= 1.-under.a;
          if (a < .02) discard;
          float ridge = smoothstep(.45,.8,side)*(1.-smoothstep(.8,1.,side));
          paint = vec4(tone*(1.+(hair-.5)*.3), a*.86);
          body = vec4(vec3(.34 + hair*.34 + ridge*.2 - along*.1), a);
        }`,
    });
    const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = k; easel.add(mesh);
    return { geo, m, grid, low, mesh, cell: brush.cell };
  });

  const mOut = pass({ tex: canvas.textures[0]!, plain: toned.texture, rel: canvas.textures[1]!, noise, on, bristle, dim }, `
    uniform sampler2D tex, plain, rel, noise; uniform float on, bristle, dim;
    void main(){
      vec4 p0 = texture2D(plain, vUv); vec3 col = p0.rgb;
      if (on > .5) {
        float keep = p0.a; col = mix(texture2D(tex, vUv).rgb, col, keep);
        vec2 p = 1./res;
        #define H(x,y) texture2D(rel, vUv+vec2(x,y)*p).r
        vec2 g = vec2(H(1.,0.)-H(-1.,0.), H(0.,1.)-H(0.,-1.))*(1.-keep)*bristle;
        float lit = dot(g, vec2(.55,-.75));                      // the light on the easel comes from the upper left
        col *= 1. + clamp(lit, -.3, .3)*.5;
        col += max(lit-.06, 0.)*.16*smoothstep(.08,.6,dot(col,vec3(.33)));
      }
      vec2 v = vUv-.5; col *= (1.-dot(v,v)*.42)*(1.-dim);
      col += (texture2D(noise, gl_FragCoord.xy/256.).r-.5)/255.;
      gl_FragColor = vec4(col,1.); }`);

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  const scene = new THREE.Scene().add(quad), cam = new THREE.Camera();
  const blit = (m: THREE.Material, to: THREE.WebGLRenderTarget | null) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  const targets = [raw, toned, t1, t2, oil, canvas];
  /** Lays the strokes that are in sight. */
  const lay = (camera: THREE.PerspectiveCamera) => {
    const e = camera.projectionMatrix.elements, up = 1 / e[5]!, across = 1 / e[0]!;
    lens.value.set(e[0]!, e[5]!); turn.value.setFromMatrix4(camera.matrixWorldInverse);
    const half = Math.atan(up * 1.12) + 0.03, tilt = camera.rotation.x, steep = Math.min(1.35, Math.abs(tilt) + half), wide = Math.min(Math.PI, Math.atan(across * 1.12) / Math.cos(Math.min(1.2, Math.abs(tilt) > 0.1 ? steep : 0)));
    for (const { geo, grid, low, cell, mesh } of layers) {
      const step = cell * 2 * up, cols = Math.ceil(wide / step) + 2, rows = Math.ceil(half / (step * 0.9)) + 1;
      low.value = (Math.floor(tilt / (step * 0.9) / 2) - Math.floor(rows / 2)) * 2;
      grid.value.set(cols, rows, step, (Math.floor(-camera.rotation.y / step / 2) - Math.floor(cols / 2)) * 2);
      geo.instanceCount = cols * rows * 4; mesh.visible = fine || mesh.renderOrder < 2;
    }
    renderer.setRenderTarget(canvas); renderer.render(easel, camera);
  };
  return {
    depth,
    tools: () => [guide.tool, ...[mTone, mTensor, mBlurX, mBlurY, mOil, mOut].map((m) => ({ object: new THREE.Mesh(quad.geometry, m), camera: cam, scene })), ...[ground, ...layers.map((l) => l.mesh)].map((object) => ({ object, camera: cam, scene: easel }))],
    setSize(w, h) {
      for (const t of targets) t.setSize(w, h);
      guide.setSize(w, h); res.value.set(w, h); radius.value = Math.max(2, h / 330);
    },
    set(q, painted) {
      on.value = painted ? 1 : 0; bristle.value = q.relief ? 1 : 0; fine = q.fine; contact = q.contact;
      if (mOil.defines!.SAMPLES !== q.samples) { mOil.defines!.SAMPLES = q.samples; mOil.needsUpdate = true; }
    },
    render(world, camera, dark = 0) {
      dim.value = dark;
      renderer.setRenderTarget(raw); renderer.render(world, camera);
      guide.render(renderer, camera, contact);
      blit(mTone, toned);
      if (on.value) {
        blit(mTensor, t1); blit(mBlurX, t2); blit(mBlurY, t1); blit(mOil, oil);
        lay(camera as THREE.PerspectiveCamera);
      }
      blit(mOut, null);
    },
    dispose() {
      for (const t of targets) t.dispose();
      depth.dispose(); guide.dispose();
      for (const m of [mTone, mTensor, mBlurX, mBlurY, mOil, mGround, mOut]) m.dispose();
      for (const { geo, m } of layers) { geo.dispose(); m.dispose(); }
      noise.dispose(); plane.dispose(); quad.geometry.dispose();
    },
  };
}
