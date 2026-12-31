import * as THREE from 'three';
import { beforeAll, expect, test } from 'vitest';
import { buildModelScene, MODELS } from '../../src/rooms/model.ts';
import { RIG } from '../../src/rooms/rig.ts';
import { signature } from '../../src/rooms/surface.ts';
import { palette } from '../../src/stage/palette.ts';
import { stubDocument } from './scene.ts';
import { ALL, SCENES, STATES } from './scenes.ts';

beforeAll(stubDocument);
/** The signature of everything there that can ever be drawn, hidden for now or not. */
const used = (scene: THREE.Object3D) => { const out = new Map<string, string>(); scene.traverse((o) => { if (o instanceof THREE.Mesh) for (const m of [o.material].flat() as THREE.Material[]) if (m.visible) out.set(signature(m, o), `${m.userData.kind} ${o.geometry.type} ${JSON.stringify(o.userData)}`); }); return out; };

test.each(ALL)('%s 用到的材质，编译清单里都有', (id) => {
  for (const [, now] of STATES) { const room = SCENES[id]!(now), ready = used(palette(room.where)); for (const [s, what] of used(room.scene)) expect([...ready.keys()], what).toContain(s); room.dispose(); }
});
test('清单不长，每种只有一个，灯是定好的那套', () => {
  for (const [where, most] of [['indoors', 40], ['outdoors', 30]] as const) {
    const scene = palette(where), all: THREE.Mesh[] = [], lamps: THREE.Light[] = []; scene.traverse((o) => { if (o instanceof THREE.Mesh) all.push(o); if (o instanceof THREE.Light) lamps.push(o); });
    expect(all.length).toBeLessThanOrEqual(most); expect(used(scene).size).toBe(all.length); expect(lamps).toHaveLength(Object.values(RIG[where]).reduce((a, b) => a + b)); expect(lamps.filter((l) => l.castShadow && (l as THREE.SpotLight).shadow.needsUpdate).length).toBe(where === 'indoors' ? 2 : 1);
    expect(all.some((o) => o.castShadow)).toBe(true);
  }
});
test('物品和钥匙只用最简单的一类', () => {
  for (const id of MODELS) buildModelScene(id).scene.traverse((o) => { if (o instanceof THREE.Mesh) for (const m of [o.material].flat() as THREE.Material[]) expect(['plain', 'print', 'glow', 'glint'], `${id} ${o.geometry.type}`).toContain(m.userData.kind); });
});
