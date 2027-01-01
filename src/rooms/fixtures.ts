// What light comes from, and what it leaves behind: the lamp over the table, the lamp on each side wall, the sun through a window, and the
// dark under and inside the furniture.
import * as THREE from 'three';
import type { P3 } from './kit.ts';
import type { makeRig } from './rig.ts';
import type { Kind, Wear } from './surface.ts';

type Parent = THREE.Object3D;
type Options = THREE.MeshStandardMaterialParameters;
interface Parts {
  scene: THREE.Scene; rig: ReturnType<typeof makeRig>;
  stuff: (kind: Kind, color: string, o?: Options & Wear) => THREE.Material; glow: (o: Options) => THREE.Material; glint: (o: THREE.MeshBasicMaterialParameters) => THREE.Material;
  add: (p: Parent, geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry?: number) => THREE.Mesh;
  box: (p: Parent, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, ry?: number) => THREE.Mesh;
  cyl: (p: Parent, top: number, bottom: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg?: number) => THREE.Mesh;
  ball: (p: Parent, r: number, m: THREE.Material, x: number, y: number, z: number) => THREE.Mesh;
  rod: (p: Parent, a: P3, b: P3, r: number, m: THREE.Material, r2?: number) => THREE.Mesh;
}
const quiet = (...all: THREE.Object3D[]) => { for (const o of all) o.castShadow = false; };

/** A soft-edged square of dark, as numbers: there is no canvas to draw it on where the tests run. */
function soft(): THREE.DataTexture {
  const N = 32, px = new Uint8Array(N * N * 4), ease = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = Math.abs((x + 0.5) / N * 2 - 1), v = Math.abs((y + 0.5) / N * 2 - 1), i = (y * N + x) * 4; px[i] = px[i + 1] = px[i + 2] = 255; px[i + 3] = 255 * ease((1 - u) / 0.55) * ease((1 - v) / 0.55); }
  const t = new THREE.DataTexture(px, N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}

export function makeFixtures({ scene, rig, stuff, glow, glint, add, box, cyl, ball, rod }: Parts) {
  /** The bulkhead lamp every room has on its west (red) or east (green) wall: a cast plate, glass behind a guard, and a hood, so that it lights
   *  the wall and the floor and not the beam above it. */
  const sideLamp = (side: 'west' | 'east', parent: Parent, power: number, { age = 0.5, glass = 'dusty' }: { age?: number; glass?: 'clean' | 'dusty' } = {}) => {
    const color = side === 'west' ? '#ff4a35' : '#2fd08a', clean = glass === 'clean', tint = side === 'east' ? { emissive: color, emissiveIntensity: 0.026 } : {}, iron = stuff('iron', '#3a3f40', { worn: age, relief: 0.6, ...tint }), brass = stuff('brass', '#a5803f', { worn: age });      // green hangs where it is dark: its glass lights the housing a little, or there would be no housing
    const plate = cyl(parent, 0.105, 0.115, 0.035, iron, 0, 0, -0.02, 24); plate.rotation.x = Math.PI / 2; plate.scale.z = 1.35;
    if (side === 'east') { const rim = add(parent, new THREE.TorusGeometry(0.105, 0.0055, 5, 26), stuff('iron', '#8d9290', { worn: 0.2, emissive: color, emissiveIntensity: 0.12 }), 0, 0, 0); rim.scale.y = 1.35; quiet(rim); }
    for (const [x, y] of [[-0.062, 0.1], [0.062, 0.1], [-0.062, -0.1], [0.062, -0.1]] as const) quiet(ball(parent, 0.012, brass, x, y, 0));
    const inside = glow({ color: clean ? color : `#${new THREE.Color(color).lerp(new THREE.Color('#6f6a5c'), 0.35).getHexString()}`, emissive: color, emissiveIntensity: clean ? 1.05 : 0.7, roughness: clean ? 0.15 : 0.7 });
    const bulb = ball(parent, 0.07, inside, 0, -0.012, 0.06); bulb.scale.y = 1.3; quiet(bulb);
    for (const y of [-0.05, 0.0, 0.05]) { const rib = add(parent, new THREE.TorusGeometry(0.069 - Math.abs(y + 0.012) * 0.25, 0.004, 4, 16), inside, 0, y - 0.006, 0.06); rib.rotation.x = Math.PI / 2; quiet(rib); }
    for (const x of [-0.042, 0, 0.042]) { const bar = add(parent, new THREE.TorusGeometry(0.1, 0.0065, 6, 14, Math.PI), brass, x, -0.012, 0.01); bar.rotation.set(0, -Math.PI / 2, Math.PI / 2, 'YXZ'); bar.scale.y = 1.45 - Math.abs(x) * 5; quiet(bar); }
    quiet(box(parent, 0.13, 0.012, 0.012, brass, 0, -0.012, 0.135));
    const hood = box(parent, 0.25, 0.014, 0.21, iron, 0, 0.128, 0.085); hood.rotation.x = 0.3; for (const s of [-1, 1]) { const cheek = box(parent, 0.012, 0.075, 0.16, iron, s * 0.119, 0.1, 0.07); cheek.rotation.x = 0.3; }
    quiet(rod(parent, [0, 0.12, -0.02], [0, 0.5, -0.02], 0.016, iron), box(parent, 0.07, 0.07, 0.05, iron, 0, 0.17, -0.02));
    const light = new THREE.SpotLight(color, power * 1.5, 5, 1.42, 1, 1.6); light.userData.part = 'side'; light.position.set(0, -0.06, 0.35); light.target.position.set(0, -1.06, 0.62); parent.add(light, light.target);
  };

  /** A shaded lamp on a cord that swings with the floor. The bulb sits just inside the rim: a pool of light below, dark above. */
  const pendant = ([x, y, z]: P3, shade = '#24443f', power = 13, cord = 0.75) => {
    const swing = new THREE.Group(), flex = stuff('plain', '#584b40'), brass = stuff('brass', '#a5803f'); swing.position.set(x, y, z); scene.add(swing);
    const rose = cyl(scene, 0.05, 0.075, 0.03, brass, x, y - 0.015, z, 24); quiet(rose);
    const rim = -cord - 0.17, line = (points: [number, number][]) => new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), 36);
    quiet(cyl(swing, 0.009, 0.009, cord, flex, 0, -cord / 2, 0, 6), cyl(swing, 0.028, 0.036, 0.075, brass, 0, rim + 0.25, 0, 18)); cyl(swing, 0.05, 0.05, 0.016, brass, 0, rim + 0.215, 0, 24);
    // Two skins and a rolled edge: enamel inside, whatever the room likes outside. It is closed at the top, or the bulb would shine through on the rose
    add(swing, line([[0.307, rim], [0.312, rim + 0.012], [0.3, rim + 0.022], [0.21, rim + 0.105], [0.12, rim + 0.17], [0.058, rim + 0.205], [0.03, rim + 0.215], [0, rim + 0.217]]), stuff('iron', shade, { under: '#8f8776', worn: 0.45, relief: 0.5 }), 0, 0, 0);
    add(swing, line([[0.03, rim + 0.208], [0.056, rim + 0.198], [0.117, rim + 0.162], [0.205, rim + 0.098], [0.295, rim + 0.018], [0.307, rim]]), glint({ color: '#e0b36a' }), 0, 0, 0);
    quiet(ball(swing, 0.052, glow({ emissive: '#ffdca0', emissiveIntensity: 5 }), 0, rim + 0.045, 0), cyl(swing, 0.024, 0.024, 0.07, brass, 0, rim + 0.12, 0, 14));
    const lamp = new THREE.PointLight('#ffb25e', power, 9, 1.7); lamp.position.y = rim + 0.006; lamp.shadow.camera.near = 0.05;
    const tick = rig.moving(lamp); swing.add(lamp);
    return (t: number, calm: boolean) => { tick(); const k = calm ? 0 : 1; swing.rotation.z = Math.sin(t * 0.9) * 0.07 * k; swing.rotation.x = Math.sin(t * 0.63 + 1) * 0.03 * k; };
  };

  /** The low sun, let in by a window `width` across. It stands outside and never moves. */
  const daylight = ({ window: at, toward, color, power, width }: { window: THREE.Vector3; toward: THREE.Vector3; color: string; power: number; width: number }) => {
    const far = 5.5, way = toward.clone().sub(at).normalize(), light = new THREE.SpotLight(color, power, 18, Math.min(1.2, Math.atan(width * 0.62 / far)), 0.35, 1.2);
    light.position.copy(at).addScaledVector(way, -far); light.target.position.copy(toward); light.shadow.camera.near = 1; light.userData.part = 'sun'; scene.add(light, light.target); rig.still(light); return light;
  };

  // All the soft dark in a room is one thing to draw, however many places it lies in
  let shade: THREE.Mesh | null = null; const where: number[] = [], uv: number[] = [], tone: number[] = [], faces: number[] = [];
  const card = (corners: readonly (readonly [THREE.Vector3, number, number, number])[]) => {
    const i = where.length / 3; for (const [p, u, v, a] of corners) { where.push(p.x, p.y, p.z); uv.push(u, v); tone.push(1, 1, 1, a); } faces.push(i, i + 1, i + 2, i, i + 2, i + 3);
    if (!shade) { shade = new THREE.Mesh(new THREE.BufferGeometry(), glint({ color: '#0b0706', map: soft(), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); shade.userData.part = 'shade'; shade.raycast = () => {}; shade.frustumCulled = false; scene.add(shade); }
    // (it has normals only because everything else does: without any it would need a program of its own)
    const g = shade.geometry; g.dispose(); const geo = shade.geometry = new THREE.BufferGeometry(); for (const [name, n, a] of [['position', 3, where], ['normal', 3, where], ['uv', 2, uv], ['color', 4, tone]] as const) geo.setAttribute(name, new THREE.Float32BufferAttribute(a, n)); geo.setIndex([...faces]);
  };
  /** The dark under something that stands on the floor, `w` by `d`. */
  const under = (x: number, z: number, w: number, d: number, dark = 0.6) => {
    const a = w / 2 + 0.1, b = d / 2 + 0.1; card(([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([s, t]) => [new THREE.Vector3(x + s * a, 0.013, z + t * b), (s + 1) / 2, (1 - t) / 2, dark] as const));
  };
  /** The dark at the back and the top of something open towards +z of `parent`, whose inside is `w` by `h` by `d` round its middle. */
  const inside = (parent: Parent, w: number, h: number, d: number, dark = 0.75) => {
    parent.updateWorldMatrix(true, false); const e = 0.004, x = w / 2 - e, y = h / 2 - e, z = d / 2 - e, p = (a: number, b: number, c: number, k: number) => [new THREE.Vector3(a, b, c).applyMatrix4(parent.matrixWorld), 0.5, 0.5, dark * k] as const;
    card([p(-x, -y, -z, 0.55), p(x, -y, -z, 0.55), p(x, y, -z, 1), p(-x, y, -z, 1)]);
    for (const s of [-1, 1]) card([p(s * x, -y, z, 0), p(s * x, -y, -z, 0.5), p(s * x, y, -z, 0.9), p(s * x, y, z, 0.25)]);
    card([p(-x, y, -z, 1), p(x, y, -z, 1), p(x, y, z, 0.35), p(-x, y, z, 0.35)]); card([p(-x, -y, -z, 0.55), p(x, -y, -z, 0.55), p(x, -y, z, 0), p(-x, -y, z, 0)]);
  };
  return { sideLamp, pendant, daylight, under, inside };
}
