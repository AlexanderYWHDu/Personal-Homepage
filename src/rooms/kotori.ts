// The Kotori plush, sitting: big head, green eyes, two braids, two flowers, a white dress edged in red.
import * as THREE from 'three';
import type { Kit, P3 } from './kit.ts';

/** One unit tall, sitting on y = 0 and looking towards +z. */
export function buildKotori(kit: Kit, parent: THREE.Object3D): { update(t: number, calm: boolean): void } {
  const { mat, add, box, cyl, ball, rod, texture, strokes } = kit, soft = { roughness: 1 };
  const fur = mat('#ffffff', { ...soft, side: THREE.DoubleSide, map: texture(256, 256, strokes('#7c5a40', ['#8d694c', '#6b4c35', '#83603f', '#745239'], 260, 70)) }), brown = mat('#7a583e', soft), tan = mat('#8d6a4c', soft), shade = mat('#5d4230', soft);
  const skin = mat('#f1d9c8', { ...soft, emissive: '#7a5a48', emissiveIntensity: 0.55 }), white = mat('#f3eef0', soft), lace = mat('#fbf7ee', { ...soft, side: THREE.DoubleSide }), red = mat('#c01f25', { roughness: 0.8 }), black = mat('#17120f', soft), boot = mat('#4c2826', { roughness: 0.55 }), gold = mat('#d9ab45', { roughness: 0.3, metalness: 0.5 });
  const body = new THREE.Group(); parent.add(body);

  // Dress: a bell with one thin red line, one thick, and lace showing underneath
  const bell = (points: [number, number][], m: THREE.Material, ruffle = 0) => {
    const g = new THREE.LatheGeometry([...points].reverse().map(([r, y]) => new THREE.Vector2(r, y)), 72), at = g.attributes.position!;
    for (let i = 0; i < at.count; i++) { const x = at.getX(i), z = at.getZ(i), a = Math.atan2(z, x), k = 1 + ruffle * Math.sin(a * 18) * (0.3 - at.getY(i)) * 5; at.setX(i, x * k); at.setZ(i, z * k * 0.84); }
    g.computeVertexNormals(); return add(body, g, m, 0, 0, 0);
  };
  bell([[0.02, 0.45], [0.105, 0.445], [0.135, 0.4], [0.155, 0.34], [0.19, 0.28], [0.232, 0.22], [0.252, 0.185]], white);
  bell([[0.206, 0.262], [0.212, 0.262], [0.218, 0.248], [0.212, 0.248]], red); bell([[0.226, 0.236], [0.236, 0.236], [0.262, 0.178], [0.24, 0.178]], red);
  bell([[0.235, 0.19], [0.275, 0.135], [0.285, 0.115]], lace, 0.09); cyl(body, 0.2, 0.22, 0.16, white, 0, 0.09, -0.02, 32).scale.z = 0.8;
  for (const s of [-1, 1]) {
    // Boots stick straight out in front, soles towards you
    rod(body, [s * 0.13, 0.085, 0.08], [s * 0.185, 0.077, 0.29], 0.07, boot); ball(body, 0.079, boot, s * 0.188, 0.079, 0.29).scale.z = 0.75; cyl(body, 0.073, 0.073, 0.02, mat('#3a1d1c', soft), s * 0.2, 0.079, 0.345, 28).rotation.set(Math.PI / 2, 0, -s * 0.2);
    // Sleeves widen to a red edge and a frill, and there are no hands in them
    const sleeve = new THREE.Group(); sleeve.position.set(s * 0.125, 0.39, 0.02); sleeve.rotation.set(0.18, 0, s * 0.98); body.add(sleeve);
    cyl(sleeve, 0.045, 0.09, 0.2, white, 0, -0.09, 0, 28); add(sleeve, new THREE.TorusGeometry(0.09, 0.011, 8, 36), red, 0, -0.185, 0).rotation.x = Math.PI / 2;
    const frill = new THREE.LatheGeometry([[0.086, -0.18], [0.11, -0.215]].map(([r, y]) => new THREE.Vector2(r!, y!)), 60), at = frill.attributes.position!;
    for (let i = 0; i < at.count; i++) { const k = 1 + Math.sin(Math.atan2(at.getZ(i), at.getX(i)) * 12) * (at.getY(i) < -0.2 ? 0.09 : 0); at.setX(i, at.getX(i) * k); at.setZ(i, at.getZ(i) * k); } frill.computeVertexNormals(); add(sleeve, frill, lace, 0, 0, 0);
    rod(body, [s * 0.1, 0.44, 0.07], [s * 0.05, 0.36, 0.128], 0.007, red);
    // The bow: a loop to each side and a tail down the front
    const loop = box(body, 0.085, 0.042, 0.012, red, s * 0.045, 0.383, 0.165); loop.rotation.set(-0.3, s * 0.35, -s * 0.75); const tail = box(body, 0.042, 0.17, 0.01, red, s * 0.036 - 0.004, 0.31, 0.178); tail.rotation.set(-0.42, 0, s * 0.27); box(body, 0.005, 0.165, 0.013, gold, s * 0.036 - 0.012, 0.31, 0.179).rotation.copy(tail.rotation);
  }
  const crown = new THREE.Shape([[-0.036, -0.02], [0.036, -0.02], [0.04, 0.022], [0.02, 0.004], [0, 0.03], [-0.02, 0.004], [-0.04, 0.022]].map(([x, y]) => new THREE.Vector2(x, y)));
  add(body, new THREE.ExtrudeGeometry(crown, { depth: 0.012, bevelEnabled: false }), gold, 0, 0.408, 0.17).rotation.x = -0.25;

  // Head. Everything on it is placed by `on`: how far round from the front, and how high.
  const head = new THREE.Group(); head.position.set(0, 0.42, 0.01); head.rotation.x = -0.17; body.add(head);   // too heavy to hold up straight, so she looks up
  const C = 0.245, face: P3 = [0.236, 0.226, 0.205], hair: P3 = [0.272, 0.25, 0.262];
  /** A point on an egg of these radii; below its middle the hair hangs straight down instead of curling under. */
  const on = ([a, b, d]: P3, round: number, y: number, out = 1, hang = true) => { const v = (y - C) / b, r = v < 0 && hang ? 1 : Math.sqrt(Math.max(0, 1 - v * v)); return new THREE.Vector3(a * r * Math.sin(round) * out, y, d * r * Math.cos(round) * out); };
  const skull = ball(head, 1, skin, 0, C - 0.015, 0.012); skull.scale.set(...face); skull.receiveShadow = false;                      // the fringe would keep her face in the dark
  /** A sheet of points, `n` by `m`. */
  const sheet = (n: number, m: number, at: (u: number, v: number) => THREE.Vector3) => {
    const g = new THREE.PlaneGeometry(1, 1, n, m), p = g.attributes.position!;
    for (let i = 0; i < p.count; i++) { const v = at(p.getX(i) + 0.5, 0.5 - p.getY(i)); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return add(head, g, fur, 0, 0, 0);
  };
  // The cap: short in front, down to the ears at the sides, all the way down behind
  sheet(80, 30, (u, v) => {
    const round = (u - 0.5) * Math.PI * 2, a = Math.abs(round), low = a < 0.75 ? 0.31 : a < 1.35 ? 0.31 - (a - 0.75) / 0.6 * 0.21 : Math.max(-0.2, 0.1 - (a - 1.35) * 0.62) + Math.abs(Math.sin(round * 5)) * 0.045, top = C + hair[1] * 0.999;
    const y = v < 0.55 ? C + hair[1] * Math.cos(v / 0.55 * Math.PI / 2) * 0.999 : C + (low - C) * (v - 0.55) / 0.45;
    return low > C && y < low ? on(hair, round, low) : on(hair, round, Math.min(top, y), (1 + Math.sin(round * 14) * 0.012) * (y < 0.1 ? 1 - (0.1 - y) * 0.75 : 1));
  });
  /** A lock of hair from one spot to another, widest a third of the way down and pointed at the end. */
  const lock = (from: [number, number], to: [number, number], wide: number, out: number) => sheet(8, 16, (u, v) => {
    const w = wide * Math.min(1, 0.72 + v * 0.9) * (v < 0.62 ? 1 : 1 - ((v - 0.62) / 0.38) ** 1.35), across = (u - 0.5) * 2;
    return on(hair, from[0] + (to[0] - from[0]) * v ** 1.2 + across * w, from[1] + (to[1] - from[1]) * v, out + (1 - across * across) * 0.035);
  });
  lock([0.02, 0.44], [0.0, 0.165], 0.36, 1.0); lock([-0.1, 0.42], [-0.2, 0.2], 0.2, 1.012); lock([0.2, 0.42], [0.2, 0.155], 0.18, 1.015);
  for (const s of [-1, 1]) {
    lock([s * 0.36, 0.42], [s * 0.5, 0.232], 0.24, 1.004); lock([s * 0.55, 0.42], [s * 0.92, 0.2], 0.27, 1.0); lock([s * 0.85, 0.4], [s * 1.12, 0.1], 0.28, 1.01); lock([s * 1.15, 0.36], [s * 1.2, 0.03], 0.34, 0.99);
    lock([s * 1.05, 0.3], [s * 0.78, -0.145], 0.25, 0.985); lock([s * 1.22, 0.28], [s * 1.0, -0.1], 0.26, 0.97);
  }
  const crest = new THREE.Group(); crest.position.set(0, C + hair[1] - 0.015, 0); head.add(crest);
  const curl: [P3, number][] = [[[0, 0, 0], 0.019], [[0.004, 0.045, 0], 0.021], [[-0.012, 0.074, 0], 0.017], [[-0.045, 0.092, 0], 0.01], [[-0.082, 0.096, 0], 0.002]];
  for (let i = 0; i < 4; i++) { rod(crest, curl[i]![0], curl[i + 1]![0], curl[i]![1], brown, curl[i + 1]![1]); ball(crest, curl[i]![1], brown, ...curl[i]![0]); }

  /** Something flat sewn on to the face. */
  const sewn = (round: number, y: number, lift: number) => { const g = new THREE.Group(), p = on(face, round, y, 1, false); g.position.set(p.x, p.y - 0.015, p.z + 0.012); g.lookAt(g.position.x * 2.2, g.position.y + (y - C) * 0.8, g.position.z * 2.4); g.translateZ(lift); head.add(g); return g; };
  const patch = (g: THREE.Object3D, shape: THREE.Shape, m: THREE.Material, x: number, y: number, z: number) => { const o = add(g, new THREE.ShapeGeometry(shape, 24), m, x, y, z); o.castShadow = false; return o; };
  const oval = (a: number, b: number, flat = 1) => { const s = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2; s.lineTo(Math.cos(t) * a, Math.min(Math.sin(t) * b, b * flat)); } return s; };
  const iris = new THREE.MeshStandardMaterial({ color: '#a9d23a', emissive: '#7fae22', emissiveIntensity: 0.35, roughness: 0.9 });
  for (const s of [-1, 1]) {
    const eye = sewn(s * 0.5, 0.178, 0.012); eye.userData.part = 'eye'; eye.rotateZ(-s * 0.13);
    patch(eye, oval(0.07, 0.069, 0.76), black, 0, 0, 0); patch(eye, oval(0.058, 0.056, 0.72), iris, 0, 0, 0.002);
    patch(eye, oval(0.019, 0.02), black, -0.034, 0.014, 0.004); patch(eye, oval(0.0135, 0.0145), white, -0.034, 0.014, 0.006);
    const brow = sewn(s * 0.5, 0.245, 0.01); box(brow, 0.05, 0.005, 0.002, black, 0, 0, 0).rotation.z = -s * 0.06;
  }
  const mouth = sewn(0, 0.093, 0.004), pink = mat('#e79aa6', soft); patch(mouth, oval(0.04, 0.014, 0.55), black, 0, 0, 0); patch(mouth, oval(0.032, 0.0085, 0.5), pink, 0, 0, 0.002);

  for (const s of [-1, 1]) {
    // Braids: two rows of plump bits leaning into one another, a brown cord, and a tuft
    const braid = new THREE.Group(); braid.userData.part = 'braid'; braid.position.set(s * 0.262, 0.31, 0.0); braid.rotation.z = s * 0.2; head.add(braid);
    for (let i = 0; i < 12; i++) for (const e of [-1, 1]) { const b = ball(braid, 1, i % 2 ? brown : tan, e * 0.0165 + Math.sin(i * 0.26) * s * 0.022, -0.012 - i * 0.0325 - (e > 0 ? 0.008 : 0), 0.004 + e * 0.004); b.scale.set(0.033, 0.0185, 0.031); b.rotation.z = -e * 0.72; }
    const end = Math.sin(3.12) * 0.022 * s; add(braid, new THREE.TorusGeometry(0.024, 0.009, 8, 20), shade, end, -0.398, 0.004).rotation.x = Math.PI / 2; for (const [dx, dz] of [[-0.016, 0], [0.016, 0.006], [0, -0.014]] as const) rod(braid, [end, -0.395, 0.004], [end + dx, -0.47, dz], 0.017, brown, 0.007);
    // Flowers: pink petals round a fat yellow middle, tipped up and out
    const flower = new THREE.Group(); flower.userData.part = 'flower'; flower.position.set(s * 0.226, 0.392, 0.075); flower.lookAt(s * 0.7, 1.02, 0.72); head.add(flower);
    const petal = mat('#efa3b4', soft), middle = mat('#f6d93a', soft);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, p = ball(flower, 1, petal, Math.cos(a) * 0.062, Math.sin(a) * 0.062, 0); p.scale.set(0.034, 0.0115, 0.006); p.rotation.z = a; }
    ball(flower, 1, middle, 0, 0, 0.012).scale.set(0.05, 0.05, 0.022);
  }
  return { update(t, calm) { crest.rotation.z = calm ? 0 : Math.sin(t * 2.1) * 0.05; } };
}
