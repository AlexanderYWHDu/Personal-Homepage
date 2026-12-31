// The lamps. three.js counts them into every program it makes, so all rooms have exactly the same number of each sort: what was got ready for one
// is ready for all, and a lamp that is lit later changes nothing but a number.
import * as THREE from 'three';

export type Where = 'indoors' | 'outdoors';
type Sort = 'hemi' | 'dir' | 'point' | 'spot';
/** What every scene has. What it doesn't need is there with no strength. */
export const RIG: Record<Where, Record<Sort, number>> = { indoors: { hemi: 1, dir: 0, point: 4, spot: 5 }, outdoors: { hemi: 1, dir: 1, point: 4, spot: 0 } };
/** How many of those throw shadows. */
export const THROWING: Record<Where, Record<Exclude<Sort, 'hemi'>, number>> = { indoors: { point: 1, spot: 1, dir: 0 }, outdoors: { point: 0, spot: 0, dir: 1 } };

const SORTS: Record<Sort, new () => THREE.Light> = { hemi: THREE.HemisphereLight, dir: THREE.DirectionalLight, point: THREE.PointLight, spot: THREE.SpotLight };
/** Makes up the number of lamps. Call it last. */
export function fill(scene: THREE.Scene, where: Where): void {
  const all: THREE.Light[] = []; scene.traverse((o) => { if (o instanceof THREE.Light) all.push(o); });
  for (const sort of ['hemi', 'dir', 'point', 'spot'] as const) {
    const of = all.filter((l) => l instanceof SORTS[sort]), short = RIG[where][sort] - of.length, dark = (sort === 'hemi' ? 0 : THROWING[where][sort]) - of.filter((l) => l.castShadow).length;
    if (short < 0 || dark < 0 || dark > short) throw new Error(`${of.length} ${sort} lights, ${of.filter((l) => l.castShadow).length} of them throwing shadows: does not fit ${where}`);
    for (let i = 0; i < short; i++) {
      const l = new SORTS[sort](); l.intensity = 0; l.userData.part = 'filler'; l.position.set(0, 1, 0);
      if (i < dark) { const { shadow } = l as THREE.PointLight; l.castShadow = true; shadow.autoUpdate = shadow.needsUpdate = false; shadow.mapSize.set(16, 16); }       // counted, never drawn
      scene.add(l);
    }
  }
}

export function makeRig(scene: THREE.Scene) {
  const stills: (THREE.SpotLight | THREE.DirectionalLight)[] = [];
  return {
    /** Makes this the one lamp that moves and throws shadows. It lights the whole room, so they mean drawing everything six more times:
     *  every other frame is enough. Call the result once a frame. */
    moving(lamp: THREE.PointLight): () => void {
      lamp.castShadow = true; lamp.userData.part = 'moving'; lamp.shadow.autoUpdate = false;
      lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.003; lamp.shadow.radius = 5;
      let frame = 0;
      return () => { if (frame++ % 2 === 0) lamp.shadow.needsUpdate = true; };
    },
    /** A lamp that never moves: its shadow is drawn once, and again when somebody says so. */
    still(light: THREE.SpotLight | THREE.DirectionalLight, { size = 1024 }: { size?: number } = {}): void {
      light.castShadow = true; light.shadow.autoUpdate = false; light.shadow.needsUpdate = true;
      light.shadow.mapSize.set(size, size); light.shadow.bias = -0.0015; light.shadow.normalBias = 0.02; stills.push(light);
    },
    fill: (where: Where) => fill(scene, where),
    redraw(): void { for (const l of stills) l.shadow.needsUpdate = true; },
  };
}
