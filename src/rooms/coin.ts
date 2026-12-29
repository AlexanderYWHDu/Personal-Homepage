// Coin: an arcade machine cut down to waist height and stood on three legs. Its arms are joysticks and its face is the screen.
import * as THREE from 'three';
import { buildChassis } from './chassis.ts';
import type { Kit, P3 } from './kit.ts';
import type { Mood } from './types.ts';

/** A cabinet from its side view: points are [forward, up], and it is `wide` across, centred. */
export function cabinet(points: readonly (readonly [number, number])[], wide: number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y))), { depth: wide, bevelEnabled: false });
  return g.rotateY(-Math.PI / 2).translate(wide / 2, 0, 0);
}
/** Little squares set out as in `rows`, where anything but a space is one; centred on the parent. */
export function pixels({ box }: Kit, parent: THREE.Object3D, rows: readonly string[], cell: number, m: THREE.Material): THREE.Group {
  const g = new THREE.Group(), w = Math.max(...rows.map((r) => r.length)); parent.add(g);
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== ' ') box(g, cell * 0.92, cell * 0.92, 0.012, m, (x - (w - 1) / 2) * cell, ((rows.length - 1) / 2 - y) * cell, 0).castShadow = false; }));
  return g;
}

export function buildCoin(kit: Kit, parent: THREE.Object3D): { update(t: number, mood: Mood): void } {
  const { mat, add, box, cyl, rod, ball } = kit;
  const mint = mat('#2f9f92', { roughness: 0.45 }), cream = mat('#eadfbd', { roughness: 0.5 }), black = mat('#1d1b22', { roughness: 0.5 }), brass = mat('#c39a4e', { roughness: 0.35, metalness: 0.5 });
  const red = mat('#d13d32', { roughness: 0.3 }), blue = mat('#3b74c4', { roughness: 0.3 }), chrome = mat('#aab4b8', { roughness: 0.25, metalness: 0.5 });
  const { body, beat } = buildChassis(kit, parent);

  const SIDE = [[-0.24, 0.6], [0.2, 0.6], [0.22, 1.0], [0.36, 1.05], [0.36, 1.1], [0.2, 1.14], [0.12, 1.54], [0.25, 1.6], [0.25, 1.75], [-0.24, 1.75]] as const;
  add(body, cabinet(SIDE, 0.62), mint, 0, 0, 0);
  for (const s of [-1, 1]) add(body, cabinet(SIDE.map(([z, y]) => [z * 1.07, 1.175 + (y - 1.175) * 1.02] as const), 0.03), cream, s * 0.325, 0, 0);
  const sign = new THREE.MeshStandardMaterial({ color: '#d9a43a', emissive: '#ffb53f', emissiveIntensity: 0.9, roughness: 0.5 });
  box(body, 0.58, 0.12, 0.02, sign, 0, 1.675, 0.255).castShadow = false;
  for (let i = -2; i <= 2; i++) box(body, 0.035, 0.035, 0.012, i % 2 ? red : black, i * 0.1, 1.675, 0.27, 0).rotation.z = Math.PI / 4;

  // The face: a tilted screen with two square eyes and a line for a mouth; or, when it gets excited, a sign
  const screen = new THREE.Group(); screen.position.set(0, 1.34, 0.172); screen.rotation.x = -0.197; body.add(screen);
  box(screen, 0.58, 0.39, 0.02, black, 0, 0, -0.004);
  box(screen, 0.5, 0.32, 0.012, new THREE.MeshStandardMaterial({ color: '#12313a', emissive: '#1d5a63', emissiveIntensity: 0.8, roughness: 0.25 }), 0, 0, 0.01).castShadow = false;
  const lit = new THREE.MeshBasicMaterial({ color: '#c9ffe6' }), hot = new THREE.MeshBasicMaterial({ color: '#ffd75e' }), pink = new THREE.MeshBasicMaterial({ color: '#ff8f9e' });
  const face = new THREE.Group(); face.position.z = 0.024; screen.add(face);
  const eyes = [-1, 1].map((s) => { const e = pixels(kit, face, ['##', '##', '##'], 0.037, lit); e.position.set(s * 0.105, 0.045, 0); return e; });
  for (const s of [-1, 1]) pixels(kit, face, ['##'], 0.026, pink).position.set(s * 0.175, -0.055, 0);
  const smile = pixels(kit, face, ['#     #', ' ##### '], 0.026, lit), grin = pixels(kit, face, ['#######', ' ##### ', '  ###  '], 0.026, lit);
  smile.position.y = -0.085; grin.position.y = -0.095;
  const ask = pixels(kit, screen, [' ### ', '#   #', '   # ', '  #  ', '     ', '  #  '], 0.043, hot), shout = pixels(kit, screen, ['## ##', '## ##', '## ##', '     ', '## ##'], 0.047, hot);
  ask.position.z = shout.position.z = 0.024;

  // Control panel, coin slot, and the return with its red button and a flap that never quite shuts
  for (const [x, m] of [[-0.18, red], [-0.06, brass], [0.06, blue], [0.18, cream]] as const) cyl(body, 0.03, 0.03, 0.03, m, x, 1.125, 0.28, 18).rotation.x = 0.25;
  box(body, 0.44, 0.33, 0.02, black, 0, 0.81, 0.214); box(body, 0.13, 0.11, 0.015, chrome, -0.11, 0.89, 0.228); box(body, 0.014, 0.075, 0.008, black, -0.11, 0.89, 0.237);
  cyl(body, 0.045, 0.045, 0.03, chrome, 0.12, 0.89, 0.23, 24).rotation.x = Math.PI / 2; cyl(body, 0.034, 0.034, 0.03, red, 0.12, 0.89, 0.243, 24).rotation.x = Math.PI / 2;
  box(body, 0.22, 0.11, 0.012, chrome, 0, 0.73, 0.226); box(body, 0.18, 0.075, 0.012, black, 0, 0.73, 0.231);
  const hinge = new THREE.Group(); hinge.position.set(0, 0.768, 0.24); body.add(hinge); box(hinge, 0.17, 0.075, 0.008, chrome, 0, -0.036, 0);

  /** A joystick for an arm: shoulder, elbow, and a stick that ends in a ball. */
  const arm = (side: number, m: THREE.Material) => {
    const g = new THREE.Group(); g.position.set(side * 0.36, 1.0, 0.02); body.add(g);
    const elbow: P3 = [side * 0.19, -0.16, 0.12];
    ball(g, 0.055, brass, 0, 0, 0); rod(g, [0, 0, 0], elbow, 0.026, chrome); ball(g, 0.042, brass, ...elbow);
    const stick = new THREE.Group(); stick.position.set(...elbow); g.add(stick);
    cyl(stick, 0.03, 0.055, 0.07, black, 0, 0.05, 0.01, 18); rod(stick, [0, 0.05, 0.01], [side * 0.02, 0.27, 0.06], 0.017, chrome); ball(stick, 0.068, m, side * 0.02, 0.3, 0.067);
    return stick;
  };
  const left = arm(-1, red), right = arm(1, blue);

  return {
    update(t, { calm, talking }) {
      const k = calm ? 0 : 1, sway = beat(t * 1.15, calm), beatNo = Math.floor(t * 0.7 * k), burst = talking && k > 0 && (t * 0.7) % 1 > 0.72;
      ask.visible = burst && beatNo % 2 === 0; shout.visible = burst && beatNo % 2 === 1; face.visible = !burst;
      smile.visible = !talking; grin.visible = talking;
      for (const e of eyes) e.scale.y = k && t % 3.9 < 0.12 ? 0.2 : 1;
      left.rotation.z = Math.sin(t * (talking ? 9 : 2.2)) * (talking ? 0.3 : 0.12) * k; right.rotation.z = Math.sin(t * (talking ? 8 : 1.7) + 1) * (talking ? 0.3 : 0.12) * k;
      left.rotation.x = right.rotation.x = talking ? -0.25 : 0;
      hinge.rotation.x = -0.35 - sway * 0.12; sign.emissiveIntensity = 0.9 + (talking ? 0.5 : 0);
    },
  };
}
