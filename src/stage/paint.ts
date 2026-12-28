// Oil filter. scene -> structure tensor -> blur -> anisotropic Kuwahara
// -> bristle relief along the brush direction -> lit, full-resolution output.
// Relief can be switched off for slow devices, leaving flat dabs of colour.
// The scene writes a "keep sharp" mask into alpha so record sleeves stay legible.
import * as THREE from 'three';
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

export interface Paint {
  setSize(w: number, h: number): void;
  set(q: Quality, on: boolean): void;
  render(world: THREE.Scene, camera: THREE.Camera): void;
  dispose(): void;
}
type Uniforms = Record<string, THREE.Texture | THREE.IUniform>;

export function createPaint(renderer: THREE.WebGLRenderer): Paint {
  const rt = (o: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const raw = rt({ samples: 4, depthBuffer: true }), toned = rt(), t1 = rt(), t2 = rt(), oil = rt(), relief = rt();

  const N = 256, px = new Uint8Array(N * N * 4);
  for (let i = 0; i < px.length; i++) px[i] = Math.random() * 256;
  const noise = new THREE.DataTexture(px, N, N);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.minFilter = noise.magFilter = THREE.LinearFilter; noise.needsUpdate = true;

  const res = { value: new THREE.Vector2() }, on = { value: 1 }, radius = { value: 7 }, bristle = { value: 1 };
  const pass = (uniforms: Uniforms, body: string) => new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, vertexShader: VERT, fragmentShader: HEAD + body,
    uniforms: { res, ...Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, v instanceof THREE.Texture ? { value: v } : v])) },
  });

  const mTone = pass({ tex: raw.texture }, `uniform sampler2D tex;
    void main(){ vec4 c = texture2D(tex, vUv); vec3 x = max(c.rgb,0.)*1.15;
      x = clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
      gl_FragColor = vec4(pow(x, vec3(1./2.2)), 1.-smoothstep(.55,.95,c.a)); }`);

  const mTensor = pass({ tex: toned.texture, noise }, `uniform sampler2D tex, noise;
    void main(){ vec2 p = 1./res;
      #define T(x,y) texture2D(tex, vUv+vec2(x,y)*p).rgb
      vec3 gx = (T(1.,-1.)+2.*T(1.,0.)+T(1.,1.)-T(-1.,-1.)-2.*T(-1.,0.)-T(-1.,1.))/4.;
      vec3 gy = (T(-1.,1.)+2.*T(0.,1.)+T(1.,1.)-T(-1.,-1.)-2.*T(0.,-1.)-T(1.,-1.))/4.;
      // flat areas follow a slow, wandering hand instead of pixel noise
      float th = (texture2D(noise, vUv*res/36000.).r - .5)*5. + .35;
      vec2 n = vec2(-sin(th), cos(th));
      gl_FragColor = vec4(dot(gx,gx), dot(gy,gy), dot(gx,gy), 1.) + vec4(n.x*n.x, n.y*n.y, n.x*n.y, 0.)*.0012; }`);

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

  mOil.defines = { SAMPLES: 4 };

  // bristle marks: noise smeared along the stroke
  const mRelief = pass({ ten: t1.texture, noise }, `uniform sampler2D ten, noise;
    vec2 dir(vec2 u){ float A; return flow(texture2D(ten,u).rgb, A); }
    void main(){
      float h = 0., w = 0.; vec2 k = res/(256.*4.6);
      for (int sgn=0; sgn<2; sgn++){
        vec2 u = vUv, last = dir(vUv)*(sgn==0?1.:-1.);
        for (int i=0;i<13;i++){
          vec2 d = dir(u); if (dot(d,last)<0.) d=-d; last=d;
          u += d*1.7/res; float g = exp(-float(i*i)/60.);
          h += texture2D(noise, u*k).g*g; w += g;
        }
      }
      gl_FragColor = vec4(vec3(h/w),1.); }`);

  const mOut = pass({ tex: oil.texture, plain: toned.texture, rel: relief.texture, noise, on, bristle }, `
    uniform sampler2D tex, plain, rel, noise; uniform float on, bristle;
    void main(){
      vec4 c = on > .5 ? texture2D(tex, vUv) : texture2D(plain, vUv); vec3 col = c.rgb;
      if (on > .5) {
        vec2 p = 1.2/res; float keep = 1.-c.a*.9, thick = keep*bristle;
        #define H(x,y) (texture2D(rel, vUv+vec2(x,y)*p).r*2.2 + dot(texture2D(tex, vUv+vec2(x,y)*p).rgb, vec3(.33))*.55)
        vec2 g = vec2(H(1.,0.)-H(-1.,0.), H(0.,1.)-H(0.,-1.));
        vec3 n = normalize(vec3(-g*2.1, 1.)), l = normalize(vec3(-.45,.65,.8));
        float load = smoothstep(.3,.75, texture2D(noise, vUv*res/17000.).g*.7 + texture2D(noise, vUv*res/5200.).r*.3);  // thick here, thin there
        float lit = dot(n,l)/l.z, spec = pow(max(dot(n, normalize(l+vec3(0.,0.,1.))),0.), 40.);
        col *= mix(1., clamp(lit, .76, 1.26), mix(.14,.5,load)*thick);
        col += (spec-.35)*.05*load*thick*smoothstep(.05,.5,dot(col,vec3(.33)));
        float pig = texture2D(noise, vUv*res/9000.).b-.5;       // uneven pigment load
        col *= 1.+pig*.12*keep;
        float lum = dot(col, vec3(.3,.59,.11)); col = mix(vec3(lum), col, 1.+.16*keep);
      }
      vec2 v = vUv-.5; col *= 1.-dot(v,v)*.42;
      col += (texture2D(noise, gl_FragCoord.xy/256.).r-.5)/255.;
      gl_FragColor = vec4(col,1.); }`);

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  const scene = new THREE.Scene().add(quad), cam = new THREE.Camera();
  const blit = (m: THREE.Material, to: THREE.WebGLRenderTarget | null) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  const targets = [raw, toned, t1, t2, oil, relief];
  return {
    setSize(w, h) {
      for (const t of targets) t.setSize(w, h);
      res.value.set(w, h); radius.value = Math.max(4, h / 125);
    },
    set(q, painted) {
      on.value = painted ? 1 : 0; bristle.value = q.relief ? 1 : 0;
      if (mOil.defines!.SAMPLES !== q.samples) { mOil.defines!.SAMPLES = q.samples; mOil.needsUpdate = true; }
    },
    render(world, camera) {
      renderer.setRenderTarget(raw); renderer.render(world, camera);
      blit(mTone, toned);
      if (on.value) {
        blit(mTensor, t1); blit(mBlurX, t2); blit(mBlurY, t1); blit(mOil, oil);
        if (bristle.value) blit(mRelief, relief);
      }
      blit(mOut, null);
    },
    dispose() {
      for (const t of targets) t.dispose();
      for (const m of [mTone, mTensor, mBlurX, mBlurY, mOil, mRelief, mOut]) m.dispose();
      noise.dispose(); quad.geometry.dispose();
    },
  };
}
