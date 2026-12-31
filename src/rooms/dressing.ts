// Things that are only there to be looked at: panelling, plants, pictures, lamps, pipes. Nothing here can be clicked.
import * as THREE from 'three';
import type { Draw, Kit, P3 } from './kit.ts';
import { grained, stretched, type Kind, type Wear } from './surface.ts';

/** Everything in `from` that is made of the same stuff becomes one mesh in `to`, so a roomful of small things costs a handful of draws. */
export function mergeInto(to: THREE.Object3D, from: THREE.Object3D): void {
  from.updateMatrixWorld(true);
  const heaps = new Map<THREE.Material, THREE.Mesh[]>();
  from.traverse((o) => { if (o instanceof THREE.Mesh) { const m = o.material as THREE.Material; heaps.set(m, [...(heaps.get(m) ?? []), o]); } });
  const v = new THREE.Vector3(), turn = new THREE.Matrix3(), size = new THREE.Vector3(), n = new THREE.Vector3();
  for (const [m, all] of heaps) {
    const kept = new Map<string, number>(); for (const o of all) for (const [name, a] of Object.entries((o.geometry as THREE.BufferGeometry).attributes)) kept.set(name, a.itemSize);
    const out = new Map([...kept.keys()].map((name) => [name, [] as number[]])), faces: number[] = []; let base = 0;
    for (const o of all) {
      const g = o.geometry as THREE.BufferGeometry, count = g.attributes.position!.count; turn.getNormalMatrix(o.matrixWorld); o.getWorldScale(size);
      for (const [name, wide] of kept) {
        const a = g.attributes[name], to = out.get(name)!;
        for (let i = 0; i < count; i++) {
          if (!a) { for (let k = 0; k < wide; k++) to.push(0); continue; }
          if (name === 'position') { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); to.push(v.x, v.y, v.z); }
          else if (name === 'normal') { v.fromBufferAttribute(a, i).applyMatrix3(turn).normalize(); to.push(v.x, v.y, v.z); }
          else if (name === 'grain') to.push(...stretched(n.fromBufferAttribute(g.attributes.normal!, i), [a.getX(i), a.getY(i), a.getZ(i), a.getW(i)], size));
          else for (let k = 0; k < wide; k++) to.push(a.getComponent(i, k));
        }
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) faces.push(base + g.index.getX(i)); else for (let i = 0; i < count; i++) faces.push(base + i);
      base += count; g.dispose();
    }
    const geo = new THREE.BufferGeometry(); for (const [name, wide] of kept) geo.setAttribute(name, new THREE.Float32BufferAttribute(out.get(name)!, wide)); geo.setIndex(faces);
    const one = new THREE.Mesh(geo, m); one.castShadow = all.some((o) => o.castShadow); one.receiveShadow = true; one.userData.part = 'dressing'; to.add(one);
  }
}

export function dressing(kit: Kit) {
  const { stuff, mat, add, box, cyl, ball, rod, texture, strokes, rnd } = kit, root = new THREE.Group(), shades = new Map<string, THREE.MeshStandardMaterial>();
  /** Something made of this in this colour. Asked again for the same it gives the same, so that it all becomes one thing to draw. */
  const paint = (kind: Kind, c: string, o: THREE.MeshStandardMaterialParameters & Wear = {}) => { const key = `${kind} ${c} ${JSON.stringify(o)}`; let m = shades.get(key); if (!m) shades.set(key, m = stuff(kind, c, o)); return m; };
  const brass = () => paint('brass', '#b58a45'), dark = () => paint('plain', '#2a2628'), steel = () => paint('iron', '#8f9a9d', { under: '#5f5148', worn: 0.2, metalness: 0.4, roughness: 0.4 });
  /** Somewhere to put a thing: on the floor or on a wall, facing `yaw`. */
  const spot = (x: number, y: number, z: number, yaw = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; root.add(g); return g; };
  const lathe = (p: THREE.Object3D, line: [number, number][], m: THREE.Material, x = 0, y = 0, z = 0, seg = 26) => add(p, new THREE.LatheGeometry(line.map(([a, b]) => new THREE.Vector2(a, b)), seg), m, x, y, z);

  return {
    root, paint, spot, lathe,
    /** Boards round the foot of the walls, with a rail along the top. `gap`: how far to either side of its middle the east wall has none. */
    wainscot(X: number, Z: number, h: number, color: string, rail: string, gap = 0) {
      const m = paint('boards', color, { foot: 0.3, relief: 0.6 }), r = paint('wood', rail), first = root.children.length;
      const run = (length: number, x: number, z: number, yaw: number) => {
        const g = spot(x, 0, z, yaw), n = Math.max(1, Math.round(length / 0.52)), step = length / n;
        add(g, grained(new THREE.BoxGeometry(length, h, 0.02), 'y'), m, 0, h / 2, 0.01); box(g, length, 0.045, 0.06, r, 0, h, 0.022); box(g, length, 0.07, 0.03, r, 0, h - 0.06, 0.018); box(g, length, 0.05, 0.03, r, 0, 0.21, 0.018);
        for (let i = 0; i <= n; i++) box(g, 0.055, h - 0.2, 0.03, r, -length / 2 + i * step, (h + 0.1) / 2 + 0.05, 0.018);
      };
      run(X * 2, 0, -Z, 0); run(X * 2, 0, Z, Math.PI); run(Z * 2, -X, 0, Math.PI / 2);
      if (gap) for (const s of [-1, 1]) run(Z - gap, X, s * (Z + gap) / 2, -Math.PI / 2); else run(Z * 2, X, 0, -Math.PI / 2);
      for (const g of root.children.slice(first)) g.traverse((o) => { o.castShadow = false; });
    },
    /** A woven rug with a border and fringes. */
    rug(x: number, z: number, w: number, d: number, [ground, line, spark]: [string, string, string], yaw = 0) {
      const g = spot(x, 0.007, z, yaw);
      const m = mat('#ffffff', { roughness: 1, map: texture(512, 512, (c, a, b) => {
        strokes(ground, [ground, line], 90, 90)(c, a, b); c.globalAlpha = 0.55; c.fillStyle = ground; c.fillRect(0, 0, a, b); c.globalAlpha = 1;
        c.strokeStyle = line; c.lineWidth = 16; c.strokeRect(34, 34, a - 68, b - 68); c.lineWidth = 6; c.strokeStyle = spark; c.strokeRect(60, 60, a - 120, b - 120);
        for (let i = 0; i < 3; i++) { const y = b * (0.27 + i * 0.23); c.fillStyle = i % 2 ? line : spark; c.beginPath(); c.moveTo(a / 2, y - 50); c.lineTo(a / 2 + 70, y); c.lineTo(a / 2, y + 50); c.lineTo(a / 2 - 70, y); c.fill(); c.fillStyle = ground; c.beginPath(); c.arc(a / 2, y, 15, 0, 7); c.fill(); }
      }) });
      const p = add(g, new THREE.PlaneGeometry(w, d), m, 0, 0, 0); p.rotation.x = -Math.PI / 2; p.castShadow = false;
      for (const s of [-1, 1]) for (let i = 0; i < 18; i++) box(g, 0.012, 0.004, 0.07, paint('cloth', line), (i / 17 - 0.5) * (w - 0.05), 0, s * (d / 2 + 0.03), (rnd() - 0.5) * 0.5).castShadow = false;
    },
    doormat(x: number, z: number, color = '#6a5138') { const g = spot(x, 0, z); box(g, 0.98, 0.025, 0.56, paint('cloth', color, { worn: 0.8, under: '#3a2f24', dust: 0.4 }), 0, 0.012, 0); for (let i = 0; i < 9; i++) box(g, 0.9, 0.006, 0.018, dark(), 0, 0.027, (i - 4) * 0.055); },
    /** A pot with long leaves that bend over. */
    plant(x: number, y: number, z: number, size = 1, pot = '#a3573a', leaf = '#4f7a4c') {
      const g = spot(x, y, z); g.scale.setScalar(size);
      lathe(g, [[0, 0], [0.13, 0], [0.17, 0.24], [0.19, 0.24], [0.19, 0.3], [0.165, 0.3], [0.16, 0.26], [0, 0.26]], paint('stone', pot, { relief: 0.4, foot: 0.05 }));
      for (let i = 0; i < 15; i++) {
        const a = i * 2.4, len = 0.5 + (i * 37 % 10) / 22, lean = 0.25 + (i % 5) * 0.16, blade = new THREE.PlaneGeometry(0.105, len, 4, 7), p = blade.attributes.position!;
        for (let k = 0; k < p.count; k++) { const u = p.getY(k) / len + 0.5, wide = Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.06)) ** 0.7; p.setXYZ(k, p.getX(k) * wide, u * len * (1 - u * lean * 0.55), u * u * len * lean + Math.abs(p.getX(k)) * 0.35); }
        blade.computeVertexNormals(); add(g, blade, paint('plain', i % 3 ? leaf : '#6c9358', { side: THREE.DoubleSide, roughness: 0.7 }), Math.sin(a) * 0.03, 0.25, Math.cos(a) * 0.03, a);
      }
    },
    /** A framed picture. Nothing is ever written on one. */
    picture(x: number, y: number, z: number, yaw: number, w: number, h: number, draw: Draw, frame = '#6a4a30') {
      const g = spot(x, y, z, yaw), f = paint('wood', frame, { roughness: 0.55 });
      for (const s of [-1, 1]) { box(g, w + 0.09, 0.045, 0.045, f, 0, s * (h / 2 + 0.022), 0.022); box(g, 0.045, h, 0.045, f, s * (w / 2 + 0.022), 0, 0.022); }
      add(g, new THREE.PlaneGeometry(w, h), kit.print({ map: texture(256, Math.round(256 * h / w), draw) }), 0, 0, 0.02).castShadow = false;
    },
    floorLamp(x: number, z: number, shade: string, glow: string, h = 1.55) {
      const g = spot(x, 0, z); lathe(g, [[0, 0], [0.17, 0], [0.17, 0.02], [0.05, 0.05], [0.02, 0.09], [0, 0.09]], brass()); rod(g, [0, 0.05, 0], [0, h, 0], 0.015, brass());
      add(g, new THREE.CylinderGeometry(0.13, 0.23, 0.28, 28, 1, true), kit.glow({ color: shade, emissive: glow, emissiveIntensity: 0.55, side: THREE.DoubleSide }), 0, h + 0.05, 0).castShadow = false;
      const light = new THREE.PointLight(glow, 2.6, 3.4, 1.6); light.position.set(x, h - 0.02, z); kit.scene.add(light);
    },
    umbrellas(x: number, z: number, colors = ['#30506a', '#8c3a2c']) {
      const g = spot(x, 0, z), m = steel(); add(g, new THREE.CylinderGeometry(0.15, 0.13, 0.5, 24, 1, true), paint('iron', '#4d5a5e', { side: THREE.DoubleSide }), 0, 0.25, 0); cyl(g, 0.13, 0.13, 0.02, dark(), 0, 0.01, 0); for (const y of [0.06, 0.47]) add(g, new THREE.TorusGeometry(y > 0.1 ? 0.15 : 0.134, 0.012, 8, 28), brass(), 0, y, 0).rotation.x = Math.PI / 2;
      colors.forEach((c, i) => { const u = new THREE.Group(); u.position.set((i - 0.5) * 0.12, 0.05, 0); u.rotation.set(0.08 * (i - 0.5), 0, (0.5 - i) * 0.22); g.add(u); cyl(u, 0.045, 0.012, 0.62, paint('cloth', c), 0, 0.36, 0, 10); rod(u, [0, 0.66, 0], [0, 0.84, 0], 0.01, m); const hook = add(u, new THREE.TorusGeometry(0.04, 0.012, 8, 16, Math.PI), paint('wood', '#7a5236'), 0.04, 0.84, 0); hook.castShadow = false; });
    },
    stool(x: number, z: number, seat: string, h = 0.5) { const g = spot(x, 0, z); cyl(g, 0.17, 0.16, 0.05, paint('wood', seat, { worn: 0.7 }), 0, h, 0, 28); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; rod(g, [Math.sin(a) * 0.1, h - 0.02, Math.cos(a) * 0.1], [Math.sin(a) * 0.18, 0, Math.cos(a) * 0.18], 0.017, paint('wood', '#5a3b29')); } add(g, new THREE.TorusGeometry(0.135, 0.01, 6, 24), paint('wood', '#5a3b29'), 0, h * 0.42, 0).rotation.x = Math.PI / 2; },
    /** Books lying in a heap. */
    pile(x: number, y: number, z: number, n: number, colors: string[]) { const g = spot(x, y, z); for (let i = 0, t = 0; i < n; i++) { const h = 0.03 + rnd() * 0.03; box(g, 0.24 + rnd() * 0.06, h, 0.17 + rnd() * 0.04, paint('cloth', colors[i % colors.length]!), (rnd() - 0.5) * 0.03, t + h / 2, 0, (rnd() - 0.5) * 0.7); t += h; } },
    extinguisher(x: number, z: number, yaw: number) {
      const g = spot(x, 0.62, z, yaw), red = paint('iron', '#b8392b', { roughness: 0.4, worn: 0.3 }); box(g, 0.1, 0.34, 0.02, dark(), 0, 0.2, 0.01);
      lathe(g, [[0, 0], [0.075, 0], [0.08, 0.02], [0.08, 0.34], [0.06, 0.4], [0.025, 0.43], [0, 0.43]], red, 0, 0, 0.1); box(g, 0.166, 0.1, 0.02, paint('plain', '#e6dcc0'), 0, 0.2, 0.172); cyl(g, 0.02, 0.02, 0.05, dark(), 0, 0.45, 0.1, 12); box(g, 0.03, 0.02, 0.14, dark(), 0, 0.49, 0.13); rod(g, [0.02, 0.45, 0.1], [0.1, 0.36, 0.12], 0.01, dark()); rod(g, [0.1, 0.36, 0.12], [0.1, 0.1, 0.12], 0.01, dark());
    },
    /** Pipes from floor to ceiling with valves on them. */
    valves(x: number, z: number, yaw: number, h: number, pipe: string, wheels: string[]) {
      const g = spot(x, 0, z, yaw), m = paint('iron', pipe);
      wheels.forEach((c, i) => {
        const px = (i - (wheels.length - 1) / 2) * 0.34, y = 1.05 + (i % 2) * 0.38, w = paint('iron', c, { worn: 0.6 }); rod(g, [px, 0, 0.1], [px, h, 0.1], 0.04, m); for (const b of [0.3, h - 0.4]) { box(g, 0.13, 0.05, 0.11, dark(), px, b, 0.06); }
        for (const b of [-0.09, 0.09]) cyl(g, 0.062, 0.062, 0.03, brass(), px, y + b, 0.1, 18); ball(g, 0.062, brass(), px, y, 0.1); rod(g, [px, y, 0.1], [px, y, 0.24], 0.012, steel());
        add(g, new THREE.TorusGeometry(0.095, 0.014, 8, 28), w, px, y, 0.24); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + i; rod(g, [px - Math.cos(a) * 0.09, y - Math.sin(a) * 0.09, 0.24], [px + Math.cos(a) * 0.09, y + Math.sin(a) * 0.09, 0.24], 0.008, w); }
      });
      const long = wheels.length * 0.34; rod(g, [-long / 2, h * 0.76, 0.1], [long / 2, h * 0.76, 0.1], 0.03, m); for (const s of [-1, 1]) ball(g, 0.04, m, s * long / 2, h * 0.76, 0.1);
    },
    lockers(x: number, z: number, yaw: number, n: number, color: string) {
      const g = spot(x, 0, z, yaw), m = paint('iron', color, { foot: 0.25 }), lid = paint('iron', `#${new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.13).getHexString()}`, { foot: 0.25 });
      box(g, n * 0.42, 1.78, 0.4, m, 0, 0.95, 0.2); box(g, n * 0.42 - 0.04, 0.06, 0.34, dark(), 0, 0.03, 0.2);
      for (let i = 0; i < n; i++) { const lx = (i - (n - 1) / 2) * 0.42; box(g, 0.385, 1.7, 0.02, lid, lx, 0.95, 0.405); for (let k = 0; k < 4; k++) box(g, 0.2, 0.012, 0.012, dark(), lx, 1.58 - k * 0.04, 0.416); box(g, 0.025, 0.12, 0.03, brass(), lx + 0.14, 0.98, 0.425); }
    },
    bucket(x: number, z: number, color: string) { const g = spot(x, 0, z); add(g, new THREE.CylinderGeometry(0.15, 0.11, 0.27, 24, 1, true), paint('iron', color, { side: THREE.DoubleSide }), 0, 0.135, 0); cyl(g, 0.135, 0.12, 0.02, dark(), 0, 0.17, 0); add(g, new THREE.TorusGeometry(0.15, 0.008, 6, 24), steel(), 0, 0.27, 0).rotation.x = Math.PI / 2; const h = add(g, new THREE.TorusGeometry(0.15, 0.006, 6, 24, Math.PI), steel(), 0, 0.27, 0); h.rotation.x = 1.25; },
    /** Long things standing in a tub: rolled drawings, posters. */
    rolls(x: number, z: number, tub: string, colors: string[]) { const g = spot(x, 0, z); add(g, new THREE.CylinderGeometry(0.2, 0.17, 0.42, 24, 1, true), paint('iron', tub, { side: THREE.DoubleSide }), 0, 0.21, 0); cyl(g, 0.17, 0.17, 0.02, dark(), 0, 0.02, 0); colors.forEach((c, i) => { const a = i * 2.4, r = 0.09, h = 0.7 + (i * 7 % 5) * 0.07; rod(g, [Math.sin(a) * r * 0.6, 0.03, Math.cos(a) * r * 0.6], [Math.sin(a) * r * 2, h, Math.cos(a) * r * 2], 0.032, paint('plain', c)); }); },
    broom(x: number, z: number, yaw: number) { const g = spot(x, 0, z, yaw); rod(g, [0, 0.16, 0.16], [0, 1.4, 0.03], 0.014, paint('wood', '#a57a4c')); box(g, 0.3, 0.05, 0.06, paint('wood', '#a57a4c'), 0, 0.16, 0.165); box(g, 0.29, 0.14, 0.05, paint('cloth', '#c9a860'), 0, 0.07, 0.175); },
    fan(x: number, z: number, yaw: number, color: string) {
      const g = spot(x, 0, z, yaw), m = paint('iron', color); cyl(g, 0.17, 0.19, 0.04, m, 0, 0.02, 0); rod(g, [0, 0.03, 0], [0, 1.05, 0], 0.018, steel()); ball(g, 0.08, m, 0, 1.1, -0.04).scale.z = 1.4;
      for (const zz of [0.03, 0.11]) for (const r of [0.25, 0.17, 0.09]) add(g, new THREE.TorusGeometry(r, 0.006, 6, 32), steel(), 0, 1.1, zz); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; rod(g, [0, 1.1, 0.12], [Math.cos(a) * 0.25, 1.1 + Math.sin(a) * 0.25, 0.1], 0.004, steel()); }
      for (let i = 0; i < 4; i++) { const b = add(g, new THREE.CircleGeometry(0.095, 18), paint('iron', '#cfd9d6', { side: THREE.DoubleSide }), Math.cos(i * 1.571) * 0.11, 1.1 + Math.sin(i * 1.571) * 0.11, 0.07); b.rotation.set(0.35, 0.35, i); }
    },
    /** A glass case with a claw in it. */
    claw(x: number, z: number, yaw: number, body: string, glow: string) {
      const g = spot(x, 0, z, yaw), m = paint('painted', body, { roughness: 0.5, relief: 0.3, under: '#8a8478', foot: 0.2 }), lit = kit.glow({ color: glow, emissive: glow, emissiveIntensity: 0.9 }); box(g, 0.86, 0.78, 0.72, m, 0, 0.39, 0.38); box(g, 0.86, 0.2, 0.72, m, 0, 1.92, 0.38); box(g, 0.7, 0.1, 0.012, lit, 0, 1.92, 0.745).castShadow = false; box(g, 0.8, 0.02, 0.66, lit, 0, 1.81, 0.38).castShadow = false;
      for (const s of [-1, 1]) for (const zz of [0.05, 0.71]) box(g, 0.035, 1.04, 0.035, steel(), s * 0.41, 1.3, zz); box(g, 0.8, 1.04, 0.02, paint('plain', '#2b2350'), 0, 1.3, 0.04);
      const toys = ['#e58aa5', '#7fc4d6', '#e9c84f', '#9ad07c', '#d9d2ec', '#e0704e']; for (let i = 0; i < 24; i++) { const s = ball(g, 0.075 + (i % 3) * 0.012, paint('cloth', toys[i % 6]!), -0.31 + (i % 6) * 0.124, 0.84 + Math.floor(i / 12) * 0.1, 0.16 + (Math.floor(i / 6) % 2) * 0.2 + (i % 2) * 0.09); s.castShadow = false; if (i > 11 && i % 3 === 0) for (const e of [-1, 1]) ball(g, 0.028, paint('cloth', toys[i % 6]!), s.position.x + e * 0.055, s.position.y + 0.075, s.position.z).castShadow = false; }
      rod(g, [0.1, 1.8, 0.36], [0.1, 1.46, 0.36], 0.012, steel()); cyl(g, 0.05, 0.035, 0.07, steel(), 0.1, 1.43, 0.36, 16); for (let i = 0; i < 3; i++) { const a = i * 2.094; rod(g, [0.1, 1.41, 0.36], [0.1 + Math.cos(a) * 0.09, 1.33, 0.36 + Math.sin(a) * 0.09], 0.01, steel()); rod(g, [0.1 + Math.cos(a) * 0.09, 1.33, 0.36 + Math.sin(a) * 0.09], [0.1 + Math.cos(a) * 0.04, 1.24, 0.36 + Math.sin(a) * 0.04], 0.009, steel()); }
      box(g, 0.8, 0.05, 0.16, paint('plain', '#1f1b33'), 0, 0.78, 0.8); rod(g, [-0.2, 0.8, 0.8], [-0.2, 0.92, 0.8], 0.01, steel()); ball(g, 0.036, paint('plain', '#d2412f', { roughness: 0.3 }), -0.2, 0.94, 0.8); cyl(g, 0.035, 0.035, 0.03, lit, 0.12, 0.815, 0.8, 18); box(g, 0.3, 0.26, 0.02, paint('plain', '#1f1b33'), 0.2, 0.3, 0.745); box(g, 0.26, 0.03, 0.03, brass(), 0.2, 0.4, 0.76);
    },
    /** Wooden blocks of different depths, as on the back wall of a studio. */
    blocks(x: number, y: number, z: number, yaw: number, cols: number, rows: number, tones: string[]) { const g = spot(x, y, z, yaw), S = 0.115; box(g, cols * S + 0.06, rows * S + 0.06, 0.03, dark(), 0, 0, 0.015); for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) { const d = 0.03 + ((i * 7 + k * 5 + i * k) % 5) * 0.026; box(g, S - 0.006, S - 0.006, d, paint('wood', tones[(i * 3 + k * 5) % tones.length]!), (i - (cols - 1) / 2) * S, (k - (rows - 1) / 2) * S, 0.03 + d / 2).castShadow = false; } },
    /** Puts it all in the room. */
    done() { mergeInto(kit.scene, root); },
  };
}

/** Some water, a sky and one low sun, for a frame on a wall. */
export const seascape = (kit: Kit, sky: string, sea: string, sun: string): Draw => (g, w, h) => {
  kit.strokes(sky, [sky, '#d9b48a', sun], 60, 90)(g, w, h); g.fillStyle = sun; g.beginPath(); g.arc(w * 0.62, h * 0.4, w * 0.09, 0, 7); g.fill();
  g.fillStyle = sea; g.fillRect(0, h * 0.56, w, h); g.globalAlpha = 0.6; for (let i = 0; i < 34; i++) { g.fillStyle = i % 4 ? '#1c3844' : sun; const y = h * (0.58 + kit.rnd() * 0.4); g.fillRect(w * (i % 4 ? kit.rnd() : 0.52 + kit.rnd() * 0.16), y, 14 + kit.rnd() * 36, 3); } g.globalAlpha = 1;
};
/** Rings and bars that mean nothing in particular. */
export const abstract = (ground: string, tones: string[]): Draw => (g, w, h) => {
  g.fillStyle = ground; g.fillRect(0, 0, w, h); tones.forEach((c, i) => { g.strokeStyle = g.fillStyle = c; g.lineWidth = 12; if (i % 2) g.fillRect(w * (0.16 + i * 0.13), h * 0.2, w * 0.07, h * 0.6); else { g.beginPath(); g.arc(w * 0.45, h * 0.46, w * (0.12 + i * 0.07), 0.4 * i, 4.6 + i * 0.3); g.stroke(); } });
};
export type { P3 };
