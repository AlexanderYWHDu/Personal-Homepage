// Everything the rooms are painted with: one small triangle for each program that will ever be needed, under the lamps they will be seen by.
// The studio gets these ready before anyone walks in, and keeps them, so that no room has to wait for its paints.
import * as THREE from 'three';
import { noiseTexture } from '../rooms/noise.ts';
import { fill, type Where } from '../rooms/rig.ts';
import { skyMaterial, waterMaterial, windowMaterial } from '../rooms/sea.ts';
import { surface, type Kind } from '../rooms/surface.ts';

type Options = THREE.MeshStandardMaterialParameters;
const both = { side: THREE.DoubleSide } as const, sharp = { transparent: true, opacity: 0.5, blending: THREE.NoBlending } as const;

/** When a room starts to use something that is not here, palette.test.ts says so. Add it, or do without. */
const INDOORS: readonly Kind[] = ['plain', 'wood', 'painted', 'plaster', 'iron', 'brass', 'leather', 'cloth', 'stone', 'boards'], OUTDOORS: readonly Kind[] = ['plain', 'wood', 'cloth', 'stone', 'sand', 'grass', 'earth'];

export function palette(where: Where): THREE.Scene {
  const scene = new THREE.Scene(), nz = { value: noiseTexture() as THREE.Texture }, white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
  const dab = new THREE.BufferGeometry(); for (const [name, n, v] of [['position', 3, [-1, -1, 0, 1, -1, 0, 0, 1, 0]], ['normal', 3, [0, 0, 1, 0, 0, 1, 0, 0, 1]], ['uv', 2, [0, 0, 1, 0, 0.5, 1]], ['color', 4, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]], ['grain', 4, [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0]]] as const) dab.setAttribute(name, new THREE.Float32BufferAttribute(v, n));
  const bare = new THREE.BufferGeometry(); bare.setAttribute('position', dab.attributes.position!);
  const put = (m: THREE.Material, many?: 'many' | 'tinted', shape = dab) => {
    const o = many ? new THREE.InstancedMesh(shape, m, 1) : new THREE.Mesh(shape, m); if (o instanceof THREE.InstancedMesh) { o.setMatrixAt(0, new THREE.Matrix4()); if (many === 'tinted') o.setColorAt(0, new THREE.Color()); }
    o.position.z = -2; o.scale.setScalar(0.1); o.frustumCulled = false; o.castShadow = !m.transparent; o.receiveShadow = true; scene.add(o); return m;
  };
  const stuff = (kind: Kind, o: Options = {}, many?: 'many' | 'tinted') => put(surface(nz, kind, '#888888', o), many);
  const lit = (kind: 'print' | 'glow', o: Options, many?: 'many') => { const m = new THREE.MeshStandardMaterial(o); m.userData.kind = kind; put(m, many); };
  const flat = (o: THREE.MeshBasicMaterialParameters, many?: 'many') => { const m = new THREE.MeshBasicMaterial(o); m.userData.kind = 'glint'; put(m, many); };

  for (const kind of where === 'indoors' ? INDOORS : OUTDOORS) stuff(kind);
  const many = stuff('plain', {}, 'many');
  // All shadows share one material, and three looks for its program again only between single things and many: so each of these comes right after a many.
  for (const o of [{ map: white }, both, { map: white, ...both }]) { stuff('plain', o); put(many, 'many'); } stuff('plain', { transparent: true, ...both }); lit('glow', {});
  put(waterMaterial(nz, { astern: 1, level: 0, coast: false }), undefined, bare); put(skyMaterial(nz, 1));
  if (where === 'outdoors') {
    for (const kind of ['grass', 'painted', 'stone', 'iron', 'brass', 'plaster'] as const) stuff(kind, { vertexColors: true });
    stuff('glass', { transparent: true, ...both }); lit('glow', {}, 'many'); flat({ vertexColors: true, transparent: true, ...both });
  }
  else {
    stuff('plain', {}, 'tinted'); stuff('plain', { transparent: true }); stuff('plain', { flatShading: true });
    lit('print', { map: white }); lit('print', { map: white, ...sharp }); lit('print', sharp); lit('print', { map: white, ...both }); lit('glow', { emissiveMap: white }); lit('glow', both);
    flat({}); flat({ map: white }); flat({ map: white, ...sharp }); flat({ transparent: true }, 'many'); flat({ map: white, transparent: true, vertexColors: true, ...both }); stuff('iron', both);
    put(windowMaterial(nz));
  }

  scene.add(new THREE.HemisphereLight());
  const lamp = where === 'indoors' ? new THREE.SpotLight() : new THREE.DirectionalLight(); lamp.position.set(0, 0, 1); lamp.target.position.set(0, 0, -2); scene.add(lamp, lamp.target);
  const bulb = new THREE.PointLight(); if (where === 'indoors') { bulb.position.set(0, 0, 1); scene.add(bulb); }
  for (const l of where === 'indoors' ? [lamp, bulb] : [lamp]) { l.castShadow = true; l.shadow.mapSize.set(64, 64); l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; }
  fill(scene, where); return scene;
}
