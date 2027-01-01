// The green line round whatever is pointed at. The things are drawn white into a mask of their own, except where something
// stands in front of them, and the edge of that mask is drawn over the finished picture, so the line stays clean over the paint.
import * as THREE from 'three';
import type { Tool } from './paint.ts';

export interface Outline {
  /** What it draws with, to be got ready: the line, and the white for things that come one by one and by the hundred. */
  tools(): Tool[];
  setSize(w: number, h: number): void;
  /** Which things have a line round them. */
  set(things: THREE.Object3D[]): void;
  /** Draws over whatever is on the canvas; `depth` is the picture's own, `strength` 0…1. */
  render(world: THREE.Scene, camera: THREE.PerspectiveCamera, depth: THREE.DepthTexture, strength: number): void;
  dispose(): void;
}

const LAYER = 1;
/** Whether something has an edge to draw a line round: smoke, halos and light lying on the ground have none. */
export const edged = (o: THREE.Object3D): boolean => !(o instanceof THREE.Light) && !(o instanceof THREE.Mesh && [o.material].flat().every((m: THREE.Material) => m.userData.kind === 'glint' && m.transparent && !m.depthWrite));

export function createOutline(renderer: THREE.WebGLRenderer): Outline {
  const mask = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, samples: 4 }), texel = { value: new THREE.Vector2() };
  const flat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, depthTest: false, depthWrite: false, uniforms: { depth: { value: null }, texel, near: { value: 0.05 }, far: { value: 60 } },
    vertexShader: '#include <common>\nvoid main(){\n#include <begin_vertex>\n#include <project_vertex>\n}',
    fragmentShader: `uniform sampler2D depth; uniform vec2 texel; uniform float near, far;
      float away(float z){ return near*far/(far - z*(far-near)); }
      void main(){ float d = away(gl_FragCoord.z), first = away(texture2D(depth, gl_FragCoord.xy*texel).r); if (d > first + .05 + d*.012) discard; gl_FragColor = vec4(1.); }`,
  });
  const line = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, uniforms: { mask: { value: mask.texture }, texel, strength: { value: 0 } },
    vertexShader: 'varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 at; uniform sampler2D mask; uniform vec2 texel; uniform float strength;
      float ring(float r){ float m = 0.; for (int i = 0; i < 12; i++) { float a = float(i)*.5236; m = max(m, texture2D(mask, at + vec2(cos(a), sin(a))*r*texel).r); } return m; }
      void main(){ float self = texture2D(mask, at).r, green = ring(2.6)*(1.-self), dark = ring(4.2)*(1.-self);
        vec3 c = mix(vec3(.02,.1,.06), vec3(.36,1.,.56), green);
        gl_FragColor = vec4(c, max(max(green, dark*.55), self*.07)*strength); }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), line); quad.frustumCulled = false;
  const sheet = new THREE.Scene().add(quad), still = new THREE.Camera();
  let marked: THREE.Object3D[] = [], unseen: THREE.Material[] = [];
  const one = new THREE.PlaneGeometry(1, 1), marks = [new THREE.Mesh(one, flat), new THREE.InstancedMesh(one, flat, 1)];
  return {
    tools: () => [quad, ...marks].map((object) => ({ object, camera: still, scene: sheet })),
    setSize(w, h) { mask.setSize(w, h); texel.value.set(1 / w, 1 / h); },
    set(things) {
      for (const o of marked) o.layers.disable(LAYER);
      marked = []; unseen = [];
      for (const thing of things) thing.traverse((o) => {
        if (!edged(o)) return;                                     // the white needs no lamps either: with them it would be another program
        o.layers.enable(LAYER); marked.push(o);
        // a pane that is only there to be clicked is what the visitor points at, so it has an edge too
        if (o instanceof THREE.Mesh && !Array.isArray(o.material) && !o.material.visible) unseen.push(o.material as THREE.Material);
      });
    },
    render(world, camera, depth, strength) {
      if (!marked.length || strength <= 0) return;
      const { background } = world, layers = camera.layers.mask, shadows = renderer.shadowMap.autoUpdate, clear = renderer.autoClear;
      flat.uniforms.depth!.value = depth; flat.uniforms.near!.value = camera.near; flat.uniforms.far!.value = camera.far; line.uniforms.strength!.value = strength;
      world.background = null; world.overrideMaterial = flat; camera.layers.set(LAYER); renderer.shadowMap.autoUpdate = false;
      for (const m of unseen) m.visible = true;
      renderer.setRenderTarget(mask); renderer.render(world, camera);
      for (const m of unseen) m.visible = false;
      world.background = background; world.overrideMaterial = null; camera.layers.mask = layers; renderer.shadowMap.autoUpdate = shadows;
      renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(sheet, still); renderer.autoClear = clear;
    },
    dispose() { mask.dispose(); flat.dispose(); line.dispose(); quad.geometry.dispose(); one.dispose(); },
  };
}
