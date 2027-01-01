// What a painter knows about a place before putting the brush to it: which way every surface runs, where one thing ends and another
// begins, and where the light doesn't reach. All of it is read from how far away things are, at half the size of the picture.
import * as THREE from 'three';

export interface Guide {
  /** RG: which way strokes run there, B: how much is going on, 0…1, A: how open it is, 1 = nothing stands near. */
  readonly texture: THREE.Texture;
  readonly tool: { object: THREE.Object3D; camera: THREE.Camera; scene: THREE.Scene };
  render(renderer: THREE.WebGLRenderer, camera: THREE.Camera, contact: boolean): void;
  setSize(w: number, h: number): void;
  dispose(): void;
}

export function createGuide(depth: THREE.DepthTexture): Guide {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const texel = { value: new THREE.Vector2() }, lens = { value: new THREE.Vector2() }, span = { value: new THREE.Vector2(0.05, 60) }, up = { value: new THREE.Vector3(0, 1, 0) }, contact = { value: 1 };
  const m = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { depth: { value: depth }, texel, lens, span, up, contact },
    vertexShader: 'varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 at; uniform sampler2D depth; uniform vec2 texel, lens, span; uniform vec3 up; uniform float contact;
      float away(vec2 p){ float z = texture2D(depth, p).r; return z >= 1. ? 1e4 : span.x*span.y/(span.y - z*(span.y-span.x)); }
      vec3 place(vec2 p, float z){ return vec3((p*2.-1.)/lens*z, -z); }
      void main(){
        float z = away(at); if (z > 9e3) { gl_FragColor = vec4(1., 0., 0., 1.); return; }
        vec2 x = vec2(texel.x, 0.), y = vec2(0., texel.y); vec3 P = place(at, z);
        float l = away(at-x), r = away(at+x), d = away(at-y), u = away(at+y);
        // on whichever side the surface goes on
        vec3 dx = abs(l-z) < abs(r-z) ? P-place(at-x, l) : place(at+x, r)-P, dy = abs(d-z) < abs(u-z) ? P-place(at-y, d) : place(at+y, u)-P;
        vec3 N = normalize(cross(dx, dy));
        // Walls and whatever is round: level, along or about them. Floors and roofs: down the slope, and across where there is none.
        float flat_ = abs(dot(N, up)); vec3 slope = up - N*dot(N, up), across = cross(N, up);
        vec3 T = flat_ < .75 ? across : length(slope) > .12 ? slope : vec3(1., 0., 0.);
        vec2 way = T.xy + P.xy*T.z/z; float n = length(way); way = n > 1e-6 ? way/n : vec2(1., 0.); if (way.x < 0.) way = -way;
        // 1/z runs straight across anything flat, so wherever it bends there is a corner or an edge
        vec2 step_ = 2.*texel/lens; float bend = max(abs(1./l+1./r-2./z)/step_.x, abs(1./d+1./u-2./z)/step_.y)*z;
        float much = max(smoothstep(.35, 1.4, bend), .5*smoothstep(8., 20., z));
        float shut = 0.;
        if (contact > .5) {
          float reach = min(.35, z*.12), turn = 6.2831853/16.*dot(floor(mod(gl_FragCoord.xy, 4.)), vec2(1., 4.));
          vec2 wide = min(reach/z*lens*.5, vec2(.09));
          for (int i = 0; i < 9; i++) {
            float k = (float(i)+.5)/9., a = turn + float(i)*2.3999632; vec2 p = at + vec2(cos(a), sin(a))*wide*k; float o = away(p); if (o > 9e3) continue;
            vec3 v = place(p, o)-P; float far = dot(v, v), near = max(0., 1.-far/(reach*reach)); shut += near*max(0., (dot(v, N)-.012*z-.004)/sqrt(far+1e-5));
          }
          shut = min(1., shut/9.*2.2);
        }
        gl_FragColor = vec4(way, much, 1.-shut);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), scene = new THREE.Scene().add(quad), still = new THREE.Camera(); quad.frustumCulled = false;
  return {
    texture: target.texture, tool: { object: quad, camera: still, scene },
    render(renderer, camera, on) {
      const c = camera as THREE.PerspectiveCamera, e = c.projectionMatrix.elements; lens.value.set(e[0]!, e[5]!); span.value.set(c.near, c.far); contact.value = on ? 1 : 0;
      up.value.set(0, 1, 0).transformDirection(c.matrixWorldInverse); renderer.setRenderTarget(target); renderer.render(scene, still);
    },
    setSize(w, h) { const a = Math.max(1, Math.ceil(w / 2)), b = Math.max(1, Math.ceil(h / 2)); target.setSize(a, b); texel.value.set(1 / a, 1 / b); },
    dispose() { target.dispose(); m.dispose(); quad.geometry.dispose(); },
  };
}
