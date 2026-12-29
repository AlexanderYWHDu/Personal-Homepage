// Keys and remembered things, each alone on dark cloth: a key hangs against it, a thing stands on it.
import * as THREE from 'three';
import { buildCar } from './car.ts';
import { buildHeadphones } from './headphones.ts';
import { KEY_SHAPES } from './key.ts';
import { makeKit, type Kit } from './kit.ts';
import { buildKotori } from './kotori.ts';
import { buildMidi } from './midi.ts';

export interface ModelScene {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; model: THREE.Group;
  /** `turned` is how far the visitor has dragged it round, in radians. */
  update(t: number, calm: boolean, turned: number): void;
  dispose(): void;
}
/** A thing one unit long on y = 0: `facing` shows its best side, `tall` is its height. */
interface Thing { build(kit: Kit, parent: THREE.Object3D): { update(t: number, calm: boolean): void }; facing: number; tall: number; /** where it is looked at from */ eye?: [number, number, number] }

const THINGS: Record<string, Thing> = { 'ros-car': { build: buildCar, facing: -2.2, tall: 0.6 }, kotori: { build: buildKotori, facing: -0.22, tall: 1, eye: [0, 2.5, 6.1] },
  midi: { build: buildMidi, facing: -0.5, tall: 0.1, eye: [0, 4.3, 5.0] }, headphones: { build: buildHeadphones, facing: -0.55, tall: 0.96, eye: [0, 2.9, 6.25] } };
const LONG = 2.05;                                                // how long a thing is drawn
export const MODELS: readonly string[] = [...Object.keys(KEY_SHAPES), ...Object.keys(THINGS)];

export function buildModelScene(id: string): ModelScene {
  const key = KEY_SHAPES[id], thing = THINGS[id];
  if (!key && !thing) throw new Error(`no model for ${id}`);
  const scene = new THREE.Scene(), kit = makeKit(scene, 41), { mat, texture, strokes } = kit;
  const model = new THREE.Group(); scene.add(model);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  const weave = strokes('#1d3a40', ['#27494e', '#152c32', '#33565a', '#1a333a'], 240, 200);

  scene.add(new THREE.HemisphereLight('#9fc0c8', '#3a2a22', 1.5));
  const lamp = new THREE.DirectionalLight('#ffce8f', 3.4);
  lamp.position.set(-2.4, 3, 4); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.002;
  Object.assign(lamp.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 1, far: 9 });
  const rim = new THREE.DirectionalLight('#6fb7c0', 1.4); rim.position.set(3, -1, 1.5);
  scene.add(lamp, rim);

  let update: ModelScene['update'];
  const sway = (t: number, calm: boolean) => (calm ? 0 : Math.sin(t * 0.8) * 0.55);
  if (key) {
    kit.plane(9, 9, mat('#ffffff', { map: texture(512, 512, weave) }), [0, 0, -1.5], 0, 0);
    key(kit, model); model.position.y = 0.02;
    camera.position.z = 6.6;
    update = (t, calm, turned) => { model.rotation.set(0, 0.35 + turned + sway(t, calm), -0.3); };
  } else {
    const { build, facing, tall, eye = [0, 3.1, 5.83] } = thing!, low = -tall * LONG / 2;
    kit.plane(45, 45, mat('#ffffff', { map: texture(512, 512, weave, [5, 5]) }), [0, low, 0], -Math.PI / 2, 0);
    const parts = build(kit, model); model.scale.setScalar(LONG); model.position.y = low;
    rim.position.y = 1.5;
    camera.position.set(...eye); camera.lookAt(0, 0, 0);
    update = (t, calm, turned) => { model.rotation.y = facing + turned + sway(t, calm); parts.update(t, calm); };
  }
  update(0, true, 0);
  return { scene, camera, model, update, dispose: kit.dispose };
}
