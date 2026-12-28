// The record shop's key, alone against dark cloth: a brass shaft whose bow is a tiny record, rim worn bright.
// Other rooms' keys will want their own bows; until then this is the only one there is.
import * as THREE from 'three';
import { makeKit } from './kit.ts';

export interface KeyScene {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; model: THREE.Group;
  /** `turned` is how far the visitor has dragged it round, in radians. */
  update(t: number, calm: boolean, turned: number): void;
  dispose(): void;
}

export function buildKeyScene(): KeyScene {
  const scene = new THREE.Scene(), kit = makeKit(scene, 41);
  const { mat, add, cyl, box, texture, strokes } = kit;
  const cloth = mat('#ffffff', { map: texture(512, 512, strokes('#1d3a40', ['#27494e', '#152c32', '#33565a', '#1a333a'], 240, 200)) });
  add(scene, new THREE.PlaneGeometry(9, 9), cloth, 0, 0, -1.5);

  const model = new THREE.Group(); scene.add(model);
  const brass = mat('#c4954a', { roughness: 0.34, metalness: 0.5 }), bright = mat('#ecc77c', { roughness: 0.22, metalness: 0.5 });
  const vinyl = mat('#17191c', { roughness: 0.28 }), groove = mat('#34383c', { roughness: 0.4 }), label = mat('#b5402f'), dot = mat('#e8d8ac');
  const ring = (r: number, thick: number, m: THREE.Material, y: number, z = 0) => add(model, new THREE.TorusGeometry(r, thick, 12, 56), m, 0, y, z);
  const disc = (r: number, thick: number, m: THREE.Material, y: number) => { const o = cyl(model, r, r, thick, m, 0, y, 0, 56); o.rotation.x = Math.PI / 2; return o; };

  const BOW = 0.86;                                               // centre of the record
  disc(0.56, 0.1, vinyl, BOW); ring(0.57, 0.062, bright, BOW);
  for (const side of [-1, 1]) for (const r of [0.3, 0.38, 0.46]) ring(r, 0.009, groove, BOW, side * 0.05);
  disc(0.21, 0.13, label, BOW); disc(0.05, 0.15, dot, BOW);
  ring(0.12, 0.007, dot, BOW, 0.066); ring(0.12, 0.007, dot, BOW, -0.066);
  cyl(model, 0.13, 0.1, 0.16, brass, 0, 0.2, 0);                  // collar
  for (const y of [0.1, 0.02]) ring(0.1, 0.035, bright, y).rotation.x = Math.PI / 2;
  cyl(model, 0.075, 0.075, 1.5, brass, 0, -0.68, 0);
  add(model, new THREE.SphereGeometry(0.078, 18, 12), bright, 0, -1.43, 0);
  // The bit: four teeth of different lengths, like a level meter
  box(model, 0.16, 0.56, 0.07, brass, 0.14, -1.1, 0);
  [0.3, 0.16, 0.36, 0.22].forEach((w, i) => box(model, w, 0.1, 0.075, i % 2 ? brass : bright, 0.2 + w / 2, -0.88 - i * 0.147, 0));
  model.position.y = 0.02;

  scene.add(new THREE.HemisphereLight('#9fc0c8', '#3a2a22', 1.5));
  const lamp = new THREE.DirectionalLight('#ffce8f', 3.4);
  lamp.position.set(-2.4, 3, 4); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.002;
  Object.assign(lamp.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 1, far: 9 });
  const rim = new THREE.DirectionalLight('#6fb7c0', 1.4); rim.position.set(3, -1, 1.5);
  scene.add(lamp, rim);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20); camera.position.z = 6.6;
  const update = (t: number, calm: boolean, turned: number) => {
    model.rotation.set(0, 0.35 + turned + (calm ? 0 : Math.sin(t * 0.8) * 0.55), -0.3);
  };
  update(0, true, 0);
  return { scene, camera, model, update, dispose: kit.dispose };
}
