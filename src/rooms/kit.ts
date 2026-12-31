// Shapes, brushwork and lights shared by every room.
import * as THREE from 'three';
import { fit } from './covers.ts';
import { noiseTexture } from './noise.ts';
import { chamfered, grained, surface, type Kind, type Tag, type Wear } from './surface.ts';

export type P3 = [number, number, number];
export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
type MatOptions = THREE.MeshStandardMaterialParameters;
type Parent = THREE.Object3D;

/** Where the evening sun stands: low, a little west of south. */
export const SUN = new THREE.Vector3(5, 4.4, -13);

export type Kit = ReturnType<typeof makeKit>;

export function makeKit(scene: THREE.Scene, seed: number) {
  const hotspots: THREE.Object3D[] = [];
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)]!;
  let gone = false;

  const nz = { value: noiseTexture() as THREE.Texture };
  const tagged = <M extends THREE.Material>(m: M, kind: Tag): M => { m.userData.kind = kind; return m; };
  /** Something made of this. */
  const stuff = (kind: Kind, color: string, o: MatOptions & Wear = {}) => surface(nz, kind, color, o);
  /** A picture, a page, a screen: shown as it was drawn, with no grain over it. */
  const print = (o: MatOptions) => tagged(new THREE.MeshStandardMaterial({ roughness: 0.85, ...o }), 'print');
  /** Something that gives light of its own. */
  const glow = (o: MatOptions) => tagged(new THREE.MeshStandardMaterial(o), 'glow');
  /** A colour no lamp changes: the spark in an eye, the dark behind a door. */
  const glint = (o: THREE.MeshBasicMaterialParameters) => tagged(new THREE.MeshBasicMaterial(o), 'glint');
  /** Nothing in particular. What is marked to be kept sharp (see paint.ts) is a picture. */
  const mat = (color: string, o: MatOptions & Wear = {}) => o.blending === THREE.NoBlending ? print({ color, ...o }) : stuff('plain', color, o);
  const add = <M extends THREE.Material | THREE.Material[]>(p: Parent, geo: THREE.BufferGeometry, m: M, x: number, y: number, z: number, ry = 0) => {
    if (!geo.attributes.grain) grained(geo);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z); mesh.rotation.y = ry;
    mesh.castShadow = mesh.receiveShadow = true;
    p.add(mesh); return mesh;
  };
  /** Anything big enough to see it on has its edges taken off. */
  const box = (p: Parent, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) =>
    add(p, Math.min(w, h, d) >= 0.04 && Math.max(w, h, d) >= 0.25 ? chamfered(w, h, d) : new THREE.BoxGeometry(w, h, d), m, x, y, z, ry);
  const cyl = (p: Parent, top: number, bottom: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 28) =>
    add(p, new THREE.CylinderGeometry(top, bottom, h, seg), m, x, y, z);
  const ball = (p: Parent, r: number, m: THREE.Material, x: number, y: number, z: number) =>
    add(p, new THREE.SphereGeometry(r, 18, 14), m, x, y, z);
  /** A round bar from a to b, optionally tapering to r2. */
  const rod = (p: Parent, a: P3, b: P3, r: number, m: THREE.Material, r2 = r) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const mesh = cyl(p, r2, r, d.length(), m, 0, 0, 0, 14);
    mesh.position.copy(A).add(B).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return mesh;
  };
  /** A flat surface that only receives shadow: floors, ceilings, walls. */
  const plane = (w: number, h: number, m: THREE.Material, [x, y, z]: P3, rx: number, ry: number) => {
    const mesh = add(scene, new THREE.PlaneGeometry(w, h), m, x, y, z, ry);
    mesh.rotation.x = rx; mesh.castShadow = false; return mesh;
  };
  /** A group visitors can click while facing `view`. */
  const hotspot = (talk: string, view: number, [x, y, z]: P3, yaw = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = yaw;
    g.userData = { talk, view }; hotspots.push(g); scene.add(g);
    return g;
  };

  const texture = (w: number, h: number, draw: Draw, repeat?: [number, number]) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d')!, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
  };
  /** Puts an image on a material once it arrives, cropped to `aspect` (width / height); until then the material keeps what it has. */
  const picture = (url: string, m: THREE.MeshStandardMaterial, aspect: number) => {
    new THREE.TextureLoader().load(url, (t) => {
      if (gone) { t.dispose(); return; }
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const part = fit(t.image.width, t.image.height, aspect);
      t.repeat.set(...part.repeat); t.offset.set(...part.offset);
      m.map?.dispose(); m.map = t; m.needsUpdate = true;
    }, undefined, () => {});
  };

  const strokes = (base: string, tones: readonly string[], n: number, len: number): Draw => (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() * h, L = len * (0.3 + rnd() * 0.5), wide = 10 + rnd() * 22;
      const a = Math.sin(x / w * 6.28 + 1) * 0.55 + Math.cos(y / h * 6.28) * 0.6 + (rnd() - 0.5) * 0.5;
      g.strokeStyle = pick(tones);
      for (let k = -3; k <= 3; k++) {                             // a dab is seven soft bristles
        const ox = -Math.sin(a) * k * wide / 7, oy = Math.cos(a) * k * wide / 7;
        g.globalAlpha = 0.05 + rnd() * 0.12; g.lineWidth = wide / 4;
        g.beginPath(); g.moveTo(x + ox, y + oy);
        g.quadraticCurveTo(x + ox + Math.cos(a) * L * 0.5, y + oy + Math.sin(a) * L * 0.5,
          x + ox + Math.cos(a + 0.35) * L, y + oy + Math.sin(a + 0.35) * L);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  };
  const planks: Draw = (g, w, h) => {
    const n = 8, pw = w / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = pick(['#5b4436', '#4d3a30', '#66503e', '#574539']);
      g.fillRect(i * pw, 0, pw, h);
      for (let k = 0; k < 26; k++) {
        g.globalAlpha = 0.18;
        g.fillStyle = pick(['#2b201b', '#8a6b4f', '#3c4a48']);
        g.fillRect(i * pw + rnd() * pw, rnd() * h, 1 + rnd() * 3, 60 + rnd() * 240);
      }
      g.globalAlpha = 1; g.fillStyle = '#1d1613';
      g.fillRect(i * pw, 0, 3, h);
      g.fillRect(i * pw, rnd() * h, pw, 4);
    }
  };

  /** The lamp every room hangs on its west (red) or east (green) wall. */
  const sideLamp = (side: 'west' | 'east', parent: Parent, power: number) => {
    const color = side === 'west' ? '#ff4a35' : '#2fd08a';
    box(parent, 0.2, 0.26, 0.08, mat('#2d2a2b'), 0, 0, 0);
    const bulb = ball(parent, 0.1, glow({ color, emissive: color, emissiveIntensity: 1.1 }), 0, 0, 0.1);
    bulb.castShadow = false;
    const light = new THREE.PointLight(color, power, 5, 1.6);
    light.position.z = 0.5; parent.add(light);
  };
  /** Makes this the lamp that throws the room's shadows. It lights the whole room, so they mean drawing everything six more times:
   *  every other frame is enough. Call the result once a frame. */
  const throwing = (lamp: THREE.PointLight) => {
    lamp.castShadow = true; lamp.shadow.autoUpdate = false;
    lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.003; lamp.shadow.radius = 5;
    let frame = 0;
    return () => { if (frame++ % 2 === 0) lamp.shadow.needsUpdate = true; };
  };
  /** A shaded lamp on a cord that swings with the floor. */
  const pendant = ([x, y, z]: P3, shade = '#24443f', power = 13, cord = 0.75) => {
    const swing = new THREE.Group(); swing.position.set(x, y, z); scene.add(swing);
    cyl(swing, 0.008, 0.008, cord, mat('#2d2a2b'), 0, -cord / 2, 0, 6);
    add(swing, new THREE.ConeGeometry(0.3, 0.22, 32, 1, true), mat(shade, { side: THREE.DoubleSide }), 0, -cord - 0.05, 0).castShadow = false;
    ball(swing, 0.07, glow({ emissive: '#ffcf87', emissiveIntensity: 5 }), 0, -cord - 0.12, 0).castShadow = false;
    const lamp = new THREE.PointLight('#ffb25e', power, 9, 1.7);
    lamp.position.y = -cord - 0.2;
    const tick = throwing(lamp);
    swing.add(lamp);
    return (t: number, calm: boolean) => {
      tick();
      const k = calm ? 0 : 1;
      swing.rotation.z = Math.sin(t * 0.9) * 0.07 * k;
      swing.rotation.x = Math.sin(t * 0.63 + 1) * 0.03 * k;
    };
  };

  /** Evening sky over water that never stops sliding past. The horizon sits at the middle of the picture. */
  const sea = (w: number, h: number, [x, y, z]: P3, yaw: number) => {
    const m = tagged(new THREE.ShaderMaterial({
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
    }), 'sea');
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.position.set(x, y, z); mesh.rotation.y = yaw; scene.add(mesh);
    return (t: number) => { m.uniforms.t!.value = t; };
  };

  /** The same evening seen from outdoors: sky and water all the way round. The water slides away towards the stern, which is at −z (−1) or +z (1),
   *  and the sun hangs a little to the west of it. */
  const openSea = (astern: 1 | -1 = -1) => {
    const m = tagged(new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: `varying vec3 w; uniform float t;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){
          vec3 r=w-cameraPosition; float len=length(r.xz), el=r.y/len+sin(t*.45)*.006; vec2 a=r.xz/len*${-astern}.;
          vec2 S=normalize(vec2(${SUN.x.toFixed(3)},${SUN.z.toFixed(3)}));
          float facing=dot(a,S), across=a.x*S.y-a.y*S.x, west=smoothstep(-.3,1.,facing);
          float sun=length(vec2(across,el-.075))+step(facing,0.)*9.;
          vec3 c;
          if(el>0.){
            c=mix(mix(vec3(.62,.5,.5),vec3(.95,.62,.34),west),vec3(.13,.27,.36),smoothstep(0.,.62,el));
            c+=vec3(.5,.26,.08)*exp(-sun*5.);
            vec2 s=a/(el+.16)*1.15+vec2(t*.01,0.); s+=.8*vec2(n(s*1.3),n(s*1.7+7.));
            float cl=.6*n(s*vec2(1.,2.2))+.28*n(s*vec2(2.3,4.6)+3.)+.12*n(s*6.);
            c=mix(c,mix(vec3(.55,.42,.47),vec3(.88,.47,.34),west),smoothstep(.5,.78,cl)*.8);
            c=mix(c,vec3(1.,.76,.4),smoothstep(.05,.043,sun));
          } else { float d=.012-el;
            vec2 p=a/d*.9+vec2(0.,t*.35);
            float v=mix(.5,n(p*vec2(.8,1.3))*.6+n(p*vec2(2.2,3.4))*.4,smoothstep(.012,.07,d));
            c=mix(vec3(.02,.1,.14),vec3(.12,.34,.38),v);
            c=mix(c,mix(vec3(.3,.36,.4),vec3(.62,.45,.32),west),exp(-d*16.)*.55);
            c+=vec3(.9,.5,.24)*smoothstep(.62,.82,v)*exp(-d*4.)*.6*west;
            float road=exp(-pow(across/(.045+d*.16),2.))*step(0.,facing);
            c+=vec3(1.,.62,.28)*road*mix(.55,smoothstep(.4,.72,v),smoothstep(.0,.08,d))*exp(-d*2.2);
          }
          gl_FragColor=vec4(pow(c,vec3(2.2))*1.1,1.); }`,
    }), 'sea');
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(45, 48, 24), m);
    mesh.renderOrder = -1; mesh.userData = { part: 'sea', astern }; scene.add(mesh);
    return (t: number) => { m.uniforms.t!.value = t; };
  };

  /** Small parts throw no shadow anyone could see, and drawing them again for the lamp costs more than they do. Call it last. */
  const dropSmallShadows = () => {
    const scale = new THREE.Vector3();
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.computeBoundingSphere();
      if (o.geometry.boundingSphere!.radius * o.getWorldScale(scale).x < 0.12) o.castShadow = false;
    });
  };

  const dispose = () => {
    gone = true;
    scene.traverse((o) => {
      if (o instanceof THREE.Light) o.dispose();
      if (o instanceof THREE.InstancedMesh) o.dispose();
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as THREE.Material[]) { for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose(); m.dispose(); }
    });
    nz.value.dispose();
  };

  return { scene, hotspots, rnd, pick, mat, stuff, print, glow, glint, add, box, cyl, ball, rod, plane, hotspot, texture, picture, strokes, planks, sideLamp, throwing, pendant, sea, openSea, dropSmallShadows, dispose };
}
