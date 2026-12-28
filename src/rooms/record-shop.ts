// The record shop: one room, four fixed views. North is the bow, so the west lamp is red and the east one green.
import * as THREE from 'three';
import type { Work } from '../content/types.ts';
import { buildJazzy } from './jazzy.ts';
import { makeKit, type Draw } from './kit.ts';
import type { Room, View } from './types.ts';

const views: View[] = [
  { name: 'north', yaw: 0, eye: [0, 1.6, 2] },
  { name: 'east', yaw: -Math.PI / 2, eye: [-1.15, 1.6, 0] },
  { name: 'south', yaw: -Math.PI, eye: [0, 1.6, -1.15] },
  { name: 'west', yaw: -Math.PI * 1.5, eye: [-0.6, 1.6, 0] },
];
const SHELVES = 3;
const papers = [
  { paper: '#c9b896', tint: '#b0704c', ink: '#2b2320' },
  { paper: '#8fb0b8', tint: '#dfe6dc', ink: '#17272d' },
  { paper: '#39424a', tint: '#6f8f8a', ink: '#e4ddc6' },
];

export function buildRecordShop(works: Work[]): Room {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c1a20');
  const kit = makeKit(scene, 7);
  const { rnd, pick, mat, add, box, cyl, plane, hotspot, texture, picture, strokes, planks, sideLamp, pendant } = kit;

  const wood = mat('#6d4a35'), dark = mat('#2d2a2b'), brass = mat('#b58a45', { roughness: 0.4, metalness: 0.5 });
  const wallMat = mat('#ffffff', { map: texture(1024, 512, strokes('#3f6060', ['#2f4f54', '#4f7069', '#5f7f70', '#2b454b', '#6a6a58'], 900, 190)) });
  const floorMat = mat('#ffffff', { map: texture(1024, 1024, planks, [1.4, 1.4]) });
  const X = 3.6, Z = 3.4, H = 3.1;

  // shell (east wall is built around the round window)
  plane(X * 2, Z * 2, floorMat, [0, 0, 0], -Math.PI / 2, 0);
  plane(X * 2, Z * 2, mat('#33424a'), [0, H, 0], Math.PI / 2, 0);
  plane(X * 2, H, wallMat, [0, H / 2, -Z], 0, 0);
  plane(X * 2, H, wallMat, [0, H / 2, Z], 0, Math.PI);
  plane(Z * 2, H, wallMat, [-X, H / 2, 0], 0, Math.PI / 2);
  const R = 0.95, WY = 1.65;
  const shape = new THREE.Shape([[-Z, 0], [Z, 0], [Z, H], [-Z, H]].map(([a, b]) => new THREE.Vector2(a, b)));
  const hole = new THREE.Path(); hole.absarc(0, WY, R, 0, Math.PI * 2, true); shape.holes.push(hole);
  const eastGeo = new THREE.ShapeGeometry(shape, 48);
  const uv = eastGeo.attributes.uv!, pos = eastGeo.attributes.position!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + Z) / (Z * 2), pos.getY(i) / H);
  const east = new THREE.Mesh(eastGeo, wallMat);
  east.position.set(X, 0, 0); east.rotation.y = -Math.PI / 2; east.receiveShadow = true; scene.add(east);
  for (const y of [0.09, 2.2]) {        // skirting and picture rail
    box(scene, X * 2, y < 1 ? 0.18 : 0.05, 0.05, wood, 0, y, -Z + 0.03);
    box(scene, X * 2, y < 1 ? 0.18 : 0.05, 0.05, wood, 0, y, Z - 0.03);
    box(scene, 0.05, y < 1 ? 0.18 : 0.05, Z * 2, wood, -X + 0.03, y, 0);
  }
  for (const z of [-2.2, 0, 2.2]) box(scene, X * 2, 0.16, 0.2, wood, 0, H - 0.08, z);

  // sea outside
  const sea = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform float t;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){
        float hz=.5+sin(t*.45)*.006;
        vec3 c;
        if(v.y>hz){ float k=(v.y-hz)*2.4;
          c=mix(vec3(.95,.62,.34),vec3(.13,.27,.36),smoothstep(0.,.5,k));
          float cl=n(vec2(v.x*9.+t*.02,v.y*34.))*n(vec2(v.x*22.-t*.01,v.y*60.));
          c=mix(c,vec3(.86,.47,.36),smoothstep(.22,.6,cl)*(1.-k*.6));
        } else { float d=(hz-v.y)+.004;
          vec2 p=vec2((v.x-.5)/d*.6+t*.12,.5/d+t*.35);     // water slides past
          float w=n(p*vec2(1.2,1.))*.6+n(p*3.)*.4;
          c=mix(vec3(.02,.1,.14),vec3(.12,.34,.38),w);
          c+=vec3(.9,.5,.24)*smoothstep(.66,.85,w)*exp(-d*7.)*1.1;
        }
        gl_FragColor=vec4(pow(c,vec3(2.2))*1.1,1.); }`,
  });
  const seaMesh = new THREE.Mesh(new THREE.PlaneGeometry(26, 13), sea);
  seaMesh.position.set(X + 6, 1.6, 0); seaMesh.rotation.y = -Math.PI / 2; scene.add(seaMesh);

  const porthole = hotspot('record-shop:window', 1, [X - 0.04, WY, 0], -Math.PI / 2);
  add(porthole, new THREE.TorusGeometry(R + 0.04, 0.09, 12, 48), brass, 0, 0, 0);
  box(porthole, 0.05, R * 2, 0.05, brass, 0, 0, 0); box(porthole, R * 2, 0.05, 0.05, brass, 0, 0, 0);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.283 + 0.4;
    add(porthole, new THREE.SphereGeometry(0.035, 10, 8), brass, Math.cos(a) * (R + 0.04), Math.sin(a) * (R + 0.04), 0.09);
  }
  const hit = new THREE.Mesh(new THREE.CircleGeometry(R, 24), new THREE.MeshBasicMaterial({ visible: false }));
  porthole.add(hit);

  // NORTH: stock shelf, counter, turntable, keeper
  const spineColors = ['#a8492f', '#d8b46a', '#37585c', '#c9c4ae', '#7d8f6b', '#24343c', '#8a5a6a', '#d07f45', '#4f7480'];
  const spines = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.3), mat('#ffffff'), 900);
  let n = 0; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const shelf = (x0: number, x1: number, y: number, z: number) => {
    box(scene, x1 - x0 + 0.08, 0.05, 0.4, wood, (x0 + x1) / 2, y - 0.025, z);
    box(scene, x1 - x0 + 0.08, 0.03, 0.03, brass, (x0 + x1) / 2, y + 0.09, z + 0.2); // fiddle rail
    for (let x = x0; x < x1 - 0.03 && n < 900;) {
      if (rnd() < 0.03) { x += 0.12; continue; }
      const w = 0.014 + rnd() * 0.026, h = 0.32 + rnd() * 0.035;
      q.setFromEuler(e.set(0, 0, rnd() < 0.06 ? 0.14 : 0));
      m4.compose(new THREE.Vector3(x + w / 2, y + h / 2, z), q, new THREE.Vector3(w, h, 1));
      spines.setMatrixAt(n, m4);
      spines.setColorAt(n++, new THREE.Color(pick(spineColors)));
      x += w + 0.002;
    }
  };
  for (const y of [1.28, 1.74, 2.2]) { shelf(-3.1, -0.95, y, -Z + 0.24); shelf(0.95, 3.1, y, -Z + 0.24); }
  spines.count = n; spines.castShadow = spines.receiveShadow = true; scene.add(spines);

  box(scene, 4.3, 0.95, 0.62, wood, 0, 0.475, -2.1);
  box(scene, 4.5, 0.06, 0.78, mat('#8c6243'), 0, 0.98, -2.1);
  for (let i = -3; i <= 3; i++) box(scene, 0.04, 0.8, 0.02, dark, i * 0.6, 0.48, -1.78);

  const deck = hotspot('record-shop:turntable', 0, [1.15, 1.01, -2.05]);
  box(deck, 0.72, 0.12, 0.52, mat('#40302a'), 0, 0.06, 0);
  const platter = new THREE.Group(); platter.position.set(-0.08, 0.135, 0); deck.add(platter);
  cyl(platter, 0.21, 0.21, 0.02, mat('#15171a', { roughness: 0.35 }), 0, 0, 0, 48);
  cyl(platter, 0.07, 0.07, 0.024, mat('#d8a24a'), 0, 0, 0);
  box(platter, 0.03, 0.026, 0.05, mat('#a03d2c'), 0.04, 0, 0);
  box(deck, 0.018, 0.018, 0.3, brass, 0.2, 0.19, 0.03, 0.45);
  cyl(deck, 0.04, 0.04, 0.09, brass, 0.27, 0.16, -0.12);

  const jazzySpot = hotspot('record-shop:keeper', 0, [-0.78, 0, -1.05], 0.2);
  jazzySpot.scale.setScalar(0.92);
  const jazzy = buildJazzy(kit, jazzySpot);

  // WEST: the featured sleeves above browsing bins
  /** Plain paper sleeve with the title on it, shown until there is a real cover. */
  const sleeve = (w: Work, { paper, tint, ink }: (typeof papers)[number]): Draw => (g, width, height) => {
    strokes(paper, [tint, paper], 40, 260)(g, width, height);
    const size = w.title.en.length > 10 ? 54 : 92;
    g.fillStyle = ink; g.textBaseline = 'top';
    g.font = `700 ${size}px "Noto Serif SC Variable", "Songti SC", SimSun, serif`;
    let line = '', y = 60;
    for (const word of w.title.en.split(' ')) {
      if (g.measureText(line + word).width > 380) { g.fillText(line, 48, y); y += size * 1.15; line = ''; }
      line += word + ' ';
    }
    g.fillText(line, 48, y);
    g.font = '30px "Noto Serif SC Variable", SimSun, serif';
    g.fillText(w.by, 48, 420);
  };
  works.filter((w) => w.featured).slice(0, SHELVES).forEach((w, i) => {
    const g = hotspot(`work:${w.id}`, 3, [-X + 0.14, 1.72, 1.05 - i * 1.05], Math.PI / 2);
    // alpha .5 with NoBlending = "keep this sharp" for the paint filter
    const face = mat('#ffffff', { map: texture(512, 512, sleeve(w, papers[i]!)), transparent: true, opacity: 0.5, blending: THREE.NoBlending, roughness: 0.7 });
    add(g, new THREE.BoxGeometry(0.82, 0.82, 0.025), [dark, dark, dark, dark, face, dark], 0, 0, 0).rotation.x = -0.07;
    if (w.image) picture(`${import.meta.env.BASE_URL}covers/${w.image}`, face);
    box(g, 0.96, 0.04, 0.17, wood, 0, -0.44, 0.03);
    box(g, 0.96, 0.05, 0.02, brass, 0, -0.39, 0.12);
  });
  const bins = hotspot('record-shop:bins', 3, [-X + 0.36, 0, 0]);
  for (let i = 0; i < SHELVES; i++) {
    const z = 1.05 - i * 1.05;
    box(bins, 0.6, 0.42, 0.98, wood, 0, 0.52, z);
    for (let k = 0; k < 15; k++) box(bins, 0.42, 0.36, 0.018, mat(pick(spineColors)), 0, 0.72, z - 0.42 + k * 0.06).rotation.x = 0.16;
  }

  // EAST: listening chair and headphones
  const chair = hotspot('record-shop:chair', 1, [2.3, 0, 1.35], -2.25);
  const cloth = mat('#8a4a3a');
  box(chair, 0.8, 0.24, 0.76, cloth, 0, 0.36, 0);
  const back = box(chair, 0.8, 0.85, 0.18, cloth, 0, 0.82, -0.36); back.rotation.x = -0.16;
  for (const x of [-0.44, 0.44]) box(chair, 0.14, 0.42, 0.78, cloth, x, 0.5, 0);
  for (const x of [-0.36, 0.36]) for (const z of [-0.3, 0.3]) cyl(chair, 0.03, 0.02, 0.24, dark, x, 0.12, z, 10);
  const band = add(chair, new THREE.TorusGeometry(0.13, 0.016, 8, 24, Math.PI), dark, 0.44, 0.76, 0.1);
  band.rotation.y = 0.5;
  for (const x of [-0.12, 0.12]) add(chair, new THREE.SphereGeometry(0.055, 12, 10), brass, 0.44 + x, 0.76, 0.1 - x * 0.5);

  // SOUTH: door, clock
  const door = hotspot('record-shop:door', 2, [0.5, 0, Z - 0.06], Math.PI);
  box(door, 1.12, 2.16, 0.08, dark, 0, 1.08, 0);
  box(door, 0.98, 2.04, 0.1, mat('#7c3f2f'), 0, 1.02, 0.03);
  const glass = new THREE.MeshStandardMaterial({ color: '#1b3a44', emissive: '#2a5a66', emissiveIntensity: 0.7, roughness: 0.3 });
  const port = cyl(door, 0.2, 0.2, 0.04, glass, 0, 1.5, 0.08); port.rotation.x = Math.PI / 2;
  add(door, new THREE.TorusGeometry(0.2, 0.03, 10, 32), brass, 0, 1.5, 0.1);
  add(door, new THREE.SphereGeometry(0.05, 14, 10), brass, 0.38, 1.0, 0.13);
  box(door, 1.12, 0.16, 0.16, wood, 0, 0.08, 0.04);   // a raised sill, as on ships
  const clock = hotspot('record-shop:clock', 2, [-1.35, 1.75, Z - 0.08], Math.PI);
  const faceTex = texture(256, 256, (g, w) => {
    g.fillStyle = '#dcd6bf'; g.fillRect(0, 0, w, w);
    g.translate(128, 128); g.fillStyle = g.strokeStyle = '#20292c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 38px serif';
    for (let i = 1; i <= 8; i++) { const a = i / 8 * 6.283 - 1.571; g.fillText(String(i), Math.cos(a) * 92, Math.sin(a) * 92); }
    g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(42, 46); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(-20, -76); g.stroke();
  });
  const cf = add(clock, new THREE.CircleGeometry(0.29, 40), mat('#ffffff', { map: faceTex, transparent: true, opacity: 0.6, blending: THREE.NoBlending }), 0, 0, 0.06);
  cf.castShadow = false;
  add(clock, new THREE.TorusGeometry(0.3, 0.045, 12, 40), brass, 0, 0, 0.05);

  // light
  scene.add(new THREE.HemisphereLight('#8fb3bd', '#3a2a22', 0.85));
  const swing = pendant([0, H, -1.1]);
  sideLamp('west', hotspot('record-shop:redlamp', 3, [-X + 0.05, 2.5, 0], Math.PI / 2), 1.6);
  sideLamp('east', hotspot('record-shop:greenlamp', 1, [X - 0.05, 2.5, -1.75], -Math.PI / 2), 3.2);
  const dusk = new THREE.SpotLight('#ff9a5c', 26, 12, 0.5, 0.5, 1.2);
  dusk.position.set(X + 3, 2.6, 0.3); dusk.target.position.set(-1, 0.2, 0); scene.add(dusk, dusk.target);
  const wash = new THREE.SpotLight('#ffe2b8', 16, 6, 0.75, 0.8, 1.2);   // picture light on the sleeves
  wash.position.set(-0.9, 2.85, 0); wash.target.position.set(-X, 1.5, 0); scene.add(wash, wash.target);
  const fill = new THREE.PointLight('#d8a878', 4, 7, 1.5); fill.position.set(-0.6, 2.3, 1.6); scene.add(fill);

  return {
    scene, views, hotspots: kit.hotspots,
    update(t, mood) {
      const k = mood.calm ? 0 : 1;
      sea.uniforms.t!.value = t * k;
      platter.rotation.y = -t * 1.6 * k;
      swing(t, mood.calm);
      jazzy.update(t, mood);
    },
    dispose: kit.dispose,
  };
}
