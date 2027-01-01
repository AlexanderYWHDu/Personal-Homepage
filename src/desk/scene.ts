// The desk on the front page of ashore/. Never part of the site: scripts/ashore-pictures.mjs opens it on the development server,
// and keeps the painting and where the things in it lie. Run that again after changing anything here.
import * as THREE from 'three';
import site from 'virtual:site';
import type { SiteWork } from '../content/types.ts';
import { buildCar } from '../rooms/car.ts';
import { cover } from '../rooms/covers.ts';
import { buildHeadphones } from '../rooms/headphones.ts';
import { makeKit, type Kit } from '../rooms/kit.ts';
import { buildKotori } from '../rooms/kotori.ts';
import { buildMidi } from '../rooms/midi.ts';
import { createPaint } from '../stage/paint.ts';
import { LEVELS } from '../stage/quality.ts';
import { fewer, hull, within, type Point } from './hull.ts';
import { leaning } from './records.ts';

/** Percentages of the picture. `hit` goes round what can be seen of the thing, `tag` is the middle of its label, `at` a place where nothing covers it. */
export interface Spot { hit: Point[]; tag: Point; at: Point }
export type Things = Record<string, Spot>;
export type Shape = 'wide' | 'tall' | 'share' | 'top';

const WALL = -2.3, RECORDS = leaning(site.works);

/** Each of them round its own middle, standing on the table. */
const THINGS: Record<string, (kit: Kit, g: THREE.Group, tall: boolean) => void> = {
  // Two sleeves leaning on the wall, a disc half out
  'record-shop'(kit, g) {
    const { mat, cyl } = kit, edge = mat('#d8cba8'), side = { w: 1.62, h: 1.62 };
    const sleeve = (x: number, z: number, ry: number, lean: number, w: SiteWork, paper: { paper: string; tint: string; ink: string }) => {
      const s = put(g, x, z, ry); s.rotation.x = lean;
      cover(kit, s, w, side, paper, edge).position.y = 0.81;
      return s;
    };
    const [first, second] = RECORDS; if (!first) throw new Error('桌上那张唱片要用作品里的第一张：唱片那一栏至少要有一张 featured');
    if (second) sleeve(0.28, -0.22, 0.16, -0.16, second, { paper: '#8fb0b8', tint: '#dfe6dc', ink: '#17272d' });
    const front = sleeve(-0.28, 0.22, 0.24, -0.2, first, { paper: '#d9c08e', tint: '#c0663f', ink: '#2b2320' });
    cyl(front, 0.76, 0.76, 0.02, mat('#17181b', { roughness: 0.35 }), -0.5, 0.82, -0.03, 60).rotation.x = Math.PI / 2;
    cyl(front, 0.25, 0.25, 0.022, mat('#c9482f'), -0.5, 0.82, -0.028, 40).rotation.x = Math.PI / 2;
  },
  // A stack, with a cup on it
  bookshop(kit, g) {
    const { mat, box, cyl, add } = kit;
    let y = 0;
    for (const [colour, w, h, d, r] of [['#8e3b30', 1.3, 0.24, 0.92, 0.05], ['#6d7a4c', 1.16, 0.17, 0.84, -0.09], ['#c9c3ae', 1.02, 0.13, 0.76, 0.1], ['#b7a884', 1.1, 0.18, 0.8, -0.04]] as const) {
      const b = put(g, 0, 0, r, y), cloth = mat(colour);
      box(b, w - 0.05, h * 0.72, d + 0.012, mat('#efe4c8'), 0.035, h / 2, -0.02);                                   // the leaves
      box(b, w, 0.022, d + 0.02, cloth, 0, 0.011, 0); box(b, w, 0.022, d + 0.02, cloth, 0, h - 0.011, 0); box(b, w + 0.004, h, 0.03, cloth, 0, h / 2, d / 2 + 0.004);
      box(b, w * 0.44, h * 0.34, 0.034, mat('#f0dfae'), 0.02, h / 2, d / 2 + 0.006);
      y += h;
    }
    const cup = put(g, 0.1, 0, 0.4, y), china = mat('#e9e2d0', { roughness: 0.4 });
    cyl(cup, 0.15, 0.12, 0.27, china, 0, 0.135, 0); cyl(cup, 0.13, 0.13, 0.01, mat('#3b2116', { roughness: 0.2 }), 0, 0.267, 0);
    add(cup, new THREE.TorusGeometry(0.085, 0.02, 10, 24), china, 0.17, 0.14, 0);
  },
  // A reel standing up, two tickets against it
  'screening-room'(kit, g) {
    const { mat, add, cyl, box } = kit, tin = mat('#cfd3d0', { roughness: 0.6 }), s = new THREE.Shape(), hole = (x: number, y: number, r: number) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(p); };
    s.absarc(0, 0, 0.72, 0, Math.PI * 2);
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3; hole(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.185); }
    hole(0, 0, 0.07);
    const reel = put(g, 0, 0, -0.42);
    for (const z of [0, 0.2]) add(reel, new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false, curveSegments: 40 }), tin, 0, 0.72, z);
    cyl(reel, 0.5, 0.5, 0.12, mat('#4a2c1d', { roughness: 0.4 }), 0, 0.72, 0.1, 50).rotation.x = Math.PI / 2;
    cyl(reel, 0.13, 0.13, 0.26, mat('#8d2f22'), 0, 0.72, 0.12, 30).rotation.x = Math.PI / 2;
    for (const [x, z, ry, y, card, middle] of [[-0.2, 0.62, 0.35, 0, '#c8452f', '#f1dfb4'], [0.2, 0.74, -0.12, 0.015, '#e7b04a', '#f6ecd0']] as const) {
      const t = put(g, x, z, ry, y); box(t, 0.66, 0.012, 0.32, mat(card), 0, 0.008, 0); box(t, 0.42, 0.014, 0.2, mat(middle), 0.05, 0.009, 0);
    }
  },
  // Three tapes, and Kotori sitting on them
  'anime-room'(kit, g) {
    const { mat, box } = kit;
    [['#e2a13c', 0.04], ['#7fa6b4', -0.12], ['#5b9c8e', 0.07]].forEach(([label, r], i) => {
      const b = put(g, 0, 0, -0.3 + (r as number), i * 0.23);
      box(b, 1.12, 0.22, 0.64, mat('#24262b', { roughness: 0.5 }), 0, 0.11, 0); box(b, 0.8, 0.13, 0.01, mat('#f2ead2'), 0, 0.11, 0.324); box(b, 0.1, 0.13, 0.012, mat(label as string), -0.35, 0.11, 0.326);
    });
    buildKotori(kit, put(g, 0.04, 0, -0.35, 0.69));
  },
  // A handheld, nobody's in particular, tipped up on a foot so that the screen can be seen
  arcade(kit, g) {
    const { mat, box, cyl } = kit, b = put(g, 0, 0, 0, 0.23), shell = mat('#3f7f86', { roughness: 0.5 }), dark = mat('#1f2a30'), cream = mat('#f0e3c2');
    b.rotation.x = 0.62; box(g, 0.3, 0.3, 0.04, dark, 0, 0.15, -0.2);
    box(b, 0.86, 0.12, 0.62, shell, 0, 0, 0); for (const x of [-0.43, 0.43]) cyl(b, 0.31, 0.31, 0.12, shell, x, 0, 0, 40);
    box(b, 0.7, 0.02, 0.5, dark, 0, 0.06, 0); box(b, 0.6, 0.022, 0.4, mat('#f2b14c', { emissive: '#d9822b', emissiveIntensity: 0.45 }), 0, 0.064, 0);
    for (const [x, z, w, h] of [[-0.12, 0.06, 0.16, 0.07], [0.1, 0.1, 0.2, 0.07], [0.02, -0.06, 0.12, 0.05]] as const) box(b, w, 0.024, h, mat('#7a3322'), x, 0.068, z);      // a few ledges to jump between
    box(b, 0.2, 0.05, 0.065, cream, -0.54, 0.06, 0); box(b, 0.065, 0.05, 0.2, cream, -0.54, 0.06, 0);
    for (const [x, z] of [[0, -0.085], [0, 0.085], [-0.085, 0], [0.085, 0]] as const) cyl(b, 0.038, 0.038, 0.05, cream, 0.54 + x, 0.06, z);
  },
  workshop(kit, g) { buildCar(kit, g); },
  // Written sheets and a pencil
  contemplation(kit, g) {
    const { mat, box, rod } = kit;
    [[0.12, 0.05], [-0.06, 0], [0.03, -0.02]].forEach(([r, x], i) => box(g, 0.86, 0.01, 1.16, mat(i === 2 ? '#f3ecd8' : '#e2d8bd'), x!, 0.01 + i * 0.012, 0, r));
    for (let i = 0; i < 9; i++) box(g, i ? 0.62 - (i % 3) * 0.06 : 0.42, 0.004, 0.02, mat(i ? '#8d8674' : '#2a2a2a'), i ? -(i % 3) * 0.03 : -0.08, 0.042, -0.4 + i * 0.085, -0.02);
    rod(g, [0.5, 0.05, 0.45], [0.02, 0.07, 0.12], 0.024, mat('#d9a02e'));
  },
  // The keyboard and the headphones, next to each other where there is room for it
  'composition-room'(kit, g, tall) {
    const keys = put(g, 0, 0, 0); keys.scale.setScalar(1.55); buildMidi(kit, keys);
    const phones = tall ? put(g, 0, -0.95, 0.2) : put(g, -1.25, 0.3, 0.28); phones.scale.setScalar(0.84); buildHeadphones(kit, phones);
  },
};

interface Place { at: [x: number, z: number]; ry?: number; size?: number; /** the middle of the label, from the middle of the thing */ tag: [number, number, number] }
/** Back to front. */
const LAYOUTS: Record<'wide' | 'tall', Record<string, Place>> = {
  wide: {
    'record-shop': { at: [-1, -1.5], tag: [-0.3, 1.82, 0.1] },
    'screening-room': { at: [2.18, -1.5], tag: [0, 1.62, 0] },
    'anime-room': { at: [3.5, -1.3], tag: [0, 1.98, 0] },
    bookshop: { at: [0.94, -0.95], ry: -0.14, tag: [0, 1.22, 0] },
    workshop: { at: [2.78, 1.15], ry: -2.3, size: 1.12, tag: [0.12, -0.2, 0.3] },
    arcade: { at: [0.3, 1], ry: 0.12, size: 0.84, tag: [0, 0, 0.62] },
    'composition-room': { at: [-1.25, 0.85], ry: 0.22, tag: [0, 0, 0.75] },
    contemplation: { at: [1.32, 1.05], ry: -0.22, tag: [0, 0, 0.9] },
  },
  tall: {
    'record-shop': { at: [-1.1, -1.5], tag: [0.1, 2, 0] },
    'anime-room': { at: [1.35, -1.6], size: 1.1, tag: [0, 2.2, 0] },
    bookshop: { at: [-1.2, 1.75], ry: 0.12, size: 1.15, tag: [0.05, 0, 0.9] },
    'screening-room': { at: [1.35, 1.6], ry: 0.2, size: 1.05, tag: [0, 0, 1.35] },
    workshop: { at: [-1.25, 4.05], ry: 2.5, size: 1.2, tag: [0.05, 0, 0.88] },
    arcade: { at: [1.3, 4.25], ry: -0.12, size: 1.12, tag: [0, 0, 0.75] },
    'composition-room': { at: [-1.15, 7.45], ry: 0.12, tag: [0, 0, 0.7] },
    contemplation: { at: [1.35, 6.85], ry: -0.2, size: 1.1, tag: [0, 0, 1.1] },
  },
};
const SIZES: Record<Shape, [number, number]> = { wide: [2200, 960], tall: [860, 1500], share: [1800, 945], top: [1600, 900] };

function put(p: THREE.Object3D, x: number, z: number, ry = 0, y = 0): THREE.Group {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g;
}

/** Where everything is, from a picture in which the thing numbered n is drawn in the flat colour n (0 for none), back to front, its bottom row first. */
export function spots(drawn: Uint8Array, width: number, height: number, tags: Record<string, Point>): Things {
  const round = (n: number) => Math.round(n * 10) / 10, seen: Record<string, Point[]> = {}, names = Object.keys(tags);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const n = drawn[(y * width + x) * 4]!;
    if (n) (seen[names[n - 1]!] ??= []).push([round((x + 0.5) / width * 100), round((height - y - 0.5) / height * 100)]);
  }
  const rings = names.map((name) => fewer(hull(seen[name] ?? []), 14));
  return Object.fromEntries(names.map((name, i) => {
    const own = seen[name] ?? [], mean = (k: 0 | 1) => own.reduce((sum, p) => sum + p[k], 0) / own.length, [mx, my] = [mean(0), mean(1)];
    const free = own.filter((p) => within(p, rings[i]!) && !rings.slice(i + 1).some((ring) => within(p, ring)));
    const at = free.reduce((best, p) => (Math.hypot(p[0] - mx, p[1] - my) < Math.hypot(best[0] - mx, best[1] - my) ? p : best), free[0]!);
    return [name, { hit: rings[i]!, tag: tags[name]!.map(round) as Point, at }];
  }));
}

/** Paints the desk. The things come with it, except for the bare table. */
export async function drawDesk(shape: Shape): Promise<{ png: string; width: number; height: number; things: Things }> {
  await Promise.all(['700 96px "Noto Serif SC Variable"', '600 32px "Noto Serif SC Variable"'].map((f) => document.fonts.load(f, RECORDS.map((w) => `${w.title.en} ${w.by?.en ?? ''}`).join(' '))));
  let covers = Promise.resolve(); const loads = THREE.DefaultLoadingManager;
  loads.onStart = () => { covers = new Promise((done) => { loads.onLoad = done; }); };                 // the real covers, once there are any
  const [width, height] = SIZES[shape], scene = new THREE.Scene(), kit = makeKit(scene, 77), { stuff, plane, box } = kit, tall = shape === 'tall';
  // A wall washed over by hand, thinner in places (no cracks: the words of the page stand on it), and a table of planks that has been used for years
  plane(30, 12, stuff('cloth', '#5f8a92', { under: '#83a29a', stain: '#3f6672', worn: 0.45, scale: 0.4 }), [0, 4, WALL], 0, 0);
  for (let i = 0; i < 11; i++) box(scene, 70, 0.12, 1.34, stuff('wood', ['#96694a', '#8a5f43', '#9f7252', '#8f6547'][i % 4]!, { under: '#c39a6c', stain: '#5f3d29', worn: 0.45 }), i * 3.7 - 18, -0.06, WALL + 0.68 + i * 1.355);
  // Late light from a window on the left
  scene.add(new THREE.HemisphereLight('#cfe0e4', '#6b4a34', 1.35));
  const sun = new THREE.DirectionalLight('#ffd9a0', 3.6), z = tall ? 3 : 0;
  sun.position.set(-7, 6.4, 5.2 + z); sun.target.position.set(0, 0, z); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0015;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 }); scene.add(sun, sun.target);

  const places = shape === 'top' ? {} : LAYOUTS[tall ? 'tall' : 'wide'], groups: THREE.Group[] = [];
  for (const [name, { at: [x, y], ry, size = 1 }] of Object.entries(places)) { const g = put(scene, x, y, ry); g.scale.setScalar(size); THINGS[name]!(kit, g, tall); groups.push(g); }

  const cam = new THREE.PerspectiveCamera(24.6, width / height, 0.1, 80);
  if (shape === 'wide') { cam.position.set(-0.72, 2.9, 9.7); cam.lookAt(-0.72, 1, 0); }
  if (shape === 'share') { cam.fov = 21; cam.position.set(0.55, 3.1, 11.2); cam.lookAt(0.55, 0.62, 0); }
  if (tall) { cam.fov = 22.5; cam.position.set(0.05, 13.4, 20.2); cam.lookAt(0.05, 0, 2.75); }
  if (shape === 'top') { cam.position.set(0, 7, 10); cam.lookAt(0, 0, 3.4); }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(); scene.updateMatrixWorld(true);

  const canvas = document.createElement('canvas'), context = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true })!;
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  renderer.shadowMap.enabled = true; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setSize(width, height, false);
  const paint = createPaint(renderer); paint.setSize(width, height); paint.set(LEVELS[0]!, true);
  await covers; for (let i = 0; i < 3; i++) paint.render(scene, cam);
  const png = canvas.toDataURL('image/png');

  const tags = Object.fromEntries(Object.entries(places).map(([name, { at: [x, y], tag }]) => {
    const v = new THREE.Vector3(x + tag[0], tag[1], y + tag[2]).project(cam); return [name, [(v.x + 1) * 50, (1 - v.y) * 50] as Point];
  }));
  // Once more in flat colours, one for each thing, to see what of it can be seen
  scene.traverse((o) => { if (o instanceof THREE.Mesh) o.material = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide }); });
  groups.forEach((g, i) => g.traverse((o) => { if (o instanceof THREE.Mesh) (o.material as THREE.MeshBasicMaterial).color.setRGB((i + 1) / 255, 0, 0, THREE.LinearSRGBColorSpace); }));
  const w = Math.round(width / 2), h = Math.round(height / 2), target = new THREE.WebGLRenderTarget(w, h), drawn = new Uint8Array(w * h * 4);
  renderer.setRenderTarget(target); renderer.render(scene, cam); renderer.readRenderTargetPixels(target, 0, 0, w, h, drawn);
  const things = spots(drawn, w, h, tags);
  target.dispose(); kit.dispose(); renderer.dispose(); renderer.forceContextLoss();
  return { png, width, height, things };
}
