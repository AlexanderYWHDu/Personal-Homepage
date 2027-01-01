// The ROS 2 car: two black decks on brass posts, red-rimmed wheels, eyes in front and a lidar turning on the roof.
import * as THREE from 'three';
import { grained } from './surface.ts';
import type { Kit } from './kit.ts';

export interface Car { update(t: number, calm: boolean): void }

const TURN = 3;                                                   // seconds for the lidar to look all the way round

/** One unit long, nose towards +x, standing on y = 0. */
export function buildCar(kit: Kit, parent: THREE.Object3D): Car {
  const { mat, add, box, cyl, rod } = kit, car = new THREE.Group(); parent.add(car);
  const plate = mat('#2b2d33', { roughness: 0.42, worn: 0.4, dust: 0.1 }), edge = mat('#474b54', { roughness: 0.4, worn: 0.4 }), rubber = mat('#1d1d20', { roughness: 0.95, worn: 0.12, dust: 0.2 }), red = mat('#d63a34', { roughness: 0.45, worn: 0.5 });
  const brass = mat('#c4954a', { roughness: 0.35, metalness: 0.5 }), steel = mat('#c9ccd0', { roughness: 0.3, metalness: 0.4 }), green = mat('#2f7d4f', { roughness: 0.6 });
  const glass = mat('#101418', { roughness: 0.15 }), glint = mat('#7fb4c8', { roughness: 0.2 });

  // wheels; the front pair is turned a little, as if it had just thought of something
  const R = 0.148, WIDE = 0.1, STEER = 0.24, TREADS = 22;
  for (const [x, z] of [[0.33, 0.225], [0.33, -0.225], [-0.34, 0.225], [-0.34, -0.225]] as const) {
    const out = Math.sign(z), wheel = new THREE.Group();
    wheel.position.set(x, R, z); wheel.rotation.y = x > 0 ? STEER : 0; wheel.userData.part = 'wheel'; car.add(wheel);
    const lie = (o: THREE.Object3D) => { o.rotation.x = Math.PI / 2; return o; };
    lie(cyl(wheel, R - 0.008, R - 0.008, WIDE, rubber, 0, 0, 0, 40)); lie(cyl(wheel, 0.108, 0.108, WIDE + 0.004, plate, 0, 0, 0, 40));
    const treads = new THREE.InstancedMesh(grained(new THREE.BoxGeometry(0.024, 0.014, WIDE * 0.42)), rubber, TREADS * 2), at = new THREE.Object3D();
    for (let i = 0; i < TREADS * 2; i++) {
      const row = i % 2 ? 1 : -1, a = ((i >> 1) + (row > 0 ? 0.5 : 0)) / TREADS * Math.PI * 2;
      at.position.set(Math.sin(a) * (R - 0.008), Math.cos(a) * (R - 0.008), row * WIDE * 0.24); at.rotation.set(0, 0, -a); at.updateMatrix(); treads.setMatrixAt(i, at.matrix);
    }
    wheel.add(treads);
    add(wheel, new THREE.TorusGeometry(0.101, 0.011, 8, 40), red, 0, 0, out * (WIDE / 2 + 0.002));
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, s = box(wheel, 0.013, 0.08, 0.01, edge, Math.sin(a) * 0.056, Math.cos(a) * 0.056, out * (WIDE / 2 + 0.004)); s.rotation.z = -a; }
    lie(cyl(wheel, 0.024, 0.024, 0.012, plate, 0, 0, out * (WIDE / 2 + 0.008), 20)); lie(cyl(wheel, 0.011, 0.011, 0.012, steel, 0, 0, out * (WIDE / 2 + 0.013), 12));
    rod(wheel, [0, 0, -out * WIDE / 2], [0, 0, -out * 0.13], 0.014, steel);
  }

  // two decks and the posts between them
  const LOW = 0.15, DECK = 0.25, ROOF = 0.46;
  box(car, 0.78, 0.016, 0.24, plate, 0, LOW, 0); box(car, 0.56, 0.014, 0.34, plate, -0.1, DECK, 0);
  for (const x of [-0.34, -0.12, 0.13]) for (const z of [-0.105, 0.105]) cyl(car, 0.009, 0.009, DECK - LOW, brass, x, (DECK + LOW) / 2, z, 10);
  for (const x of [-0.2, 0.02]) { const m = cyl(car, 0.036, 0.036, 0.15, edge, x, LOW + 0.046, 0, 24); m.rotation.x = Math.PI / 2; }   // motors
  // nose: a bumper with a row of holes, and a sloping hood
  box(car, 0.02, 0.1, 0.2, plate, 0.488, 0.14, 0); box(car, 0.1, 0.014, 0.2, plate, 0.44, 0.095, 0);
  for (let i = 0; i < 5; i++) { const h = cyl(car, 0.008, 0.008, 0.004, steel, 0.499, 0.125, (i - 2) * 0.034, 10); h.rotation.z = Math.PI / 2; }
  const hood = box(car, 0.2, 0.014, 0.2, plate, 0.4, 0.222, 0); hood.rotation.z = -0.34;
  box(car, 0.12, 0.014, 0.24, edge, 0.255, 0.257, 0);

  // the camera across the front: one bar, two eyes and two small lights
  const bar = new THREE.Group(); bar.position.set(0.31, 0.335, 0); car.add(bar);
  box(bar, 0.03, 0.05, 0.05, plate, -0.005, -0.05, 0);
  const body = add(bar, new THREE.CapsuleGeometry(0.036, 0.25, 8, 20), steel, 0, 0, 0); body.rotation.x = Math.PI / 2;
  box(bar, 0.012, 0.05, 0.262, glass, 0.03, 0, 0);
  for (const [z, r] of [[-0.095, 0.017], [0.06, 0.017], [-0.02, 0.009], [0.108, 0.009]] as const) for (const [k, m] of [[1, edge], [0.55, glint]] as const) { const e = cyl(bar, r * k, r * k, 0.006, m, 0.037 + (1 - k) * 0.004, 0, z, 18); e.rotation.z = Math.PI / 2; }

  // the board and its cables
  box(car, 0.24, 0.01, 0.17, green, -0.1, DECK + 0.035, 0); box(car, 0.05, 0.014, 0.05, glass, -0.08, DECK + 0.046, 0); box(car, 0.03, 0.012, 0.04, glass, -0.01, DECK + 0.046, 0.03);
  for (const z of [-0.055, 0, 0.055]) box(car, 0.055, 0.036, 0.04, steel, -0.2, DECK + 0.058, z);
  box(car, 0.17, 0.018, 0.014, glass, -0.08, DECK + 0.048, -0.074);
  [['#e0a53a', -0.02], ['#3f8fc4', 0.012], ['#d8553f', 0.044]].forEach(([color, z], i) => {
    const way = new THREE.CatmullRomCurve3([[0.0, DECK + 0.04, z], [0.07, DECK + 0.1 + i * 0.012, z], [0.17, DECK + 0.06, Number(z) * 0.6], [0.29, 0.33, Number(z) * 0.4]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
    add(car, new THREE.TubeGeometry(way, 24, 0.0065, 6), mat(color as string, { roughness: 0.6 }), 0, 0, 0);
  });

  // side plates with a window each, carrying the roof
  const side = new THREE.Shape(); side.moveTo(-0.34, DECK); side.lineTo(0.17, DECK); side.lineTo(0.08, ROOF); side.lineTo(-0.27, ROOF); side.lineTo(-0.34, ROOF - 0.07);
  const gap = new THREE.Path(); gap.moveTo(-0.24, DECK + 0.03); gap.lineTo(-0.24, ROOF - 0.035); gap.lineTo(0.055, ROOF - 0.035); gap.lineTo(0.12, DECK + 0.03); side.holes.push(gap);
  for (const y of [0, 1, 2]) { const h = new THREE.Path(); h.absarc(-0.29, DECK + 0.04 + y * 0.04, 0.011, 0, Math.PI * 2, true); side.holes.push(h); }
  for (const z of [-0.15, 0.142]) add(car, new THREE.ExtrudeGeometry(side, { depth: 0.008, bevelEnabled: false, curveSegments: 8 }), plate, 0, 0, z);
  box(car, 0.36, 0.012, 0.3, plate, -0.095, ROOF, 0);
  for (let i = 0; i < 4; i++) for (const z of [-0.1, 0.1]) box(car, 0.03, 0.003, 0.012, edge, -0.22 + i * 0.085, ROOF + 0.007, z);

  // the lidar: a square foot, and a drum with one bright window so that the turning shows
  box(car, 0.13, 0.055, 0.13, glass, -0.08, ROOF + 0.034, 0); cyl(car, 0.06, 0.064, 0.012, edge, -0.08, ROOF + 0.066, 0);
  const lidar = new THREE.Group(); lidar.position.set(-0.08, ROOF + 0.072, 0); lidar.userData.part = 'lidar'; car.add(lidar);
  cyl(lidar, 0.055, 0.055, 0.058, plate, 0, 0.029, 0, 36); cyl(lidar, 0.048, 0.055, 0.008, edge, 0, 0.062, 0, 36);
  box(lidar, 0.006, 0.026, 0.044, glint, 0.0535, 0.03, 0); box(lidar, 0.03, 0.003, 0.006, steel, 0.02, 0.067, 0);

  car.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true; });
  return { update(t, calm) { lidar.rotation.y = calm ? 0 : t / TURN * Math.PI * 2; } };
}
