import * as THREE from 'three';

/** Lets room scenes be built in Node: canvases accept any drawing call, images never load. */
export function stubDocument(): void {
  const pen: unknown = new Proxy({}, {
    get: (_, key) => key === 'measureText' ? (s: string) => ({ width: s.length * 20 }) : () => {},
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
      const map = (m as THREE.MeshStandardMaterial).map;
      if (map) watch(map, 'texture');
    }
  });
  if (!held.size) throw new Error('nothing to track');
  return () => [...held.values()];
}
