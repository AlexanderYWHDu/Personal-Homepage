import * as THREE from 'three';
import type { Room } from '../../src/rooms/types.ts';

/** Every word drawn into a texture so far. */
export const written: string[] = [];
/** Lets room scenes be built in Node: canvases accept any drawing call, images never load. */
export function stubDocument(): void {
  const pen: unknown = new Proxy({}, {
    get: (_, key) => key === 'createLinearGradient' || key === 'createRadialGradient' ? () => ({ addColorStop() {} }) : key === 'measureText' ? (s: string) => ({ width: s.length * 20 }) : key === 'fillText' ? (s: string) => { written.push(s); } : () => {},
    set: () => true,
  });
  const element = () => ({ width: 0, height: 0, getContext: () => pen, addEventListener() {}, removeEventListener() {} });
  Object.assign(globalThis, { document: { createElement: element, createElementNS: element } });
}

/** Everything on the graphics card that this scene owns; call the result to see what is still held. */
export function trackDisposals(scene: THREE.Scene): () => string[] {
  const held = new Map<object, string>();
  const watch = (x: THREE.BufferGeometry | THREE.Material | THREE.Texture, name: string) => {
    if (held.has(x)) return;
    held.set(x, name);
    (x as THREE.EventDispatcher<{ dispose: object }>).addEventListener('dispose', () => held.delete(x));
  };
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    watch(o.geometry, `${o.geometry.type}`);
    for (const m of [o.material].flat() as THREE.Material[]) {
      watch(m, m.type);
      for (const [key, v] of Object.entries(m)) if (v instanceof THREE.Texture) watch(v, key);
      for (const [key, u] of Object.entries((m.userData.uniforms ?? {}) as Record<string, THREE.IUniform>)) if (u.value instanceof THREE.Texture) watch(u.value, key);
    }
  });
  if (!held.size) throw new Error('nothing to track');
  return () => [...held.values()];
}

/** How much of each point set is hidden from the eye of view `v` by things that aren't part of `h` (0…1). */
export function hidden(room: Room, v: number, h: THREE.Object3D, points: THREE.Vector3[]): number {
  const eye = new THREE.Vector3(...room.views[v]!.eye), ray = new THREE.Raycaster(), own = new Set<THREE.Object3D>();
  h.traverse((o) => own.add(o));
  const others: THREE.Object3D[] = [];
  room.scene.traverse((o) => { if (o instanceof THREE.Mesh && !own.has(o)) others.push(o); });
  return points.filter((p) => {
    const d = p.clone().sub(eye); ray.set(eye, d.clone().normalize()); ray.far = d.length() - 0.03;
    return ray.intersectObjects(others, false).length > 0;
  }).length / points.length;
}

/** Where a point lands on screen (−1…1) from view `v`; `fov` as the stage picks it for that shape of window. */
export function onScreen(room: Room, v: number, p: THREE.Vector3, aspect: number): THREE.Vector3 {
  const view = room.views[v]!, cam = new THREE.PerspectiveCamera(aspect < 1.1 ? 68 : 58, aspect, 0.05, 60);
  cam.rotation.order = 'YXZ'; cam.position.set(...view.eye); cam.rotation.set(-0.045, view.yaw, 0); cam.updateMatrixWorld(true);
  return p.clone().project(cam);
}
