// Shapes, brushwork and lights shared by every room.
import * as THREE from 'three';

export type P3 = [number, number, number];
export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
type MatOptions = THREE.MeshStandardMaterialParameters;
type Parent = THREE.Object3D;

export type Kit = ReturnType<typeof makeKit>;

export function makeKit(scene: THREE.Scene, seed: number) {
  const hotspots: THREE.Object3D[] = [];
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)]!;
  let gone = false;

  const mat = (color: string, o: MatOptions = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
  const add = <M extends THREE.Material | THREE.Material[]>(p: Parent, geo: THREE.BufferGeometry, m: M, x: number, y: number, z: number, ry = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z); mesh.rotation.y = ry;
    mesh.castShadow = mesh.receiveShadow = true;
    p.add(mesh); return mesh;
  };
  const box = (p: Parent, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) =>
    add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z, ry);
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
  /** Puts an image on a material once it arrives; until then the material keeps what it has. */
  const picture = (url: string, m: THREE.MeshStandardMaterial) => {
    new THREE.TextureLoader().load(url, (t) => {
      if (gone) { t.dispose(); return; }
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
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
    const bulb = ball(parent, 0.1, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.1 }), 0, 0, 0.1);
    bulb.castShadow = false;
    const light = new THREE.PointLight(color, power, 5, 1.6);
    light.position.z = 0.5; parent.add(light);
  };
  /** A shaded lamp on a cord that swings with the floor. */
  const pendant = ([x, y, z]: P3) => {
    const swing = new THREE.Group(); swing.position.set(x, y, z); scene.add(swing);
    cyl(swing, 0.008, 0.008, 0.75, mat('#2d2a2b'), 0, -0.37, 0, 6);
    add(swing, new THREE.ConeGeometry(0.3, 0.22, 32, 1, true), mat('#24443f', { side: THREE.DoubleSide }), 0, -0.8, 0).castShadow = false;
    ball(swing, 0.07, new THREE.MeshStandardMaterial({ emissive: '#ffcf87', emissiveIntensity: 5 }), 0, -0.87, 0).castShadow = false;
    const lamp = new THREE.PointLight('#ffb25e', 13, 9, 1.7);
    lamp.position.y = -0.95; lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.003; lamp.shadow.radius = 5;
    swing.add(lamp);
    return (t: number, calm: boolean) => {
      const k = calm ? 0 : 1;
      swing.rotation.z = Math.sin(t * 0.9) * 0.07 * k;
      swing.rotation.x = Math.sin(t * 0.63 + 1) * 0.03 * k;
    };
  };

  /** Evening sky over water that never stops sliding past. The horizon sits at the middle of the picture; `open` is for a sky seen whole rather than through a window. */
  const sea = (w: number, h: number, [x, y, z]: P3, yaw: number, open = false) => {
    const m = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, open: { value: open ? 1 : 0 } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float t, open;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){
          float hz=.5+sin(t*.45)*.006;
          vec3 c;
          if(v.y>hz){ float k=(v.y-hz)*2.4;
            c=mix(vec3(.95,.62,.34),vec3(.13,.27,.36),smoothstep(0.,.5,k));
            float cl=n(vec2(v.x*9.+t*.02,v.y*34.))*n(vec2(v.x*22.-t*.01,v.y*60.));
            if(open>.5){                                         // a whole sky of them: longer, softer, broken up
            vec2 s=vec2(v.x*7.+t*.012,v.y*46.); s+=1.6*vec2(n(s*.7),n(s*.9+7.));
            cl=.62*n(s)+.28*n(s*2.3+3.)+.1*n(s*5.); cl=(cl-.44)*1.5;
          }
          c=mix(c,vec3(.86,.47,.36),smoothstep(.22,.6,cl)*(1.-k*.6));
          } else { float d=(hz-v.y)+.004;
            vec2 p=vec2((v.x-.5)/d*.6+t*.12,.5/d+t*.35);     // water slides past
            float w=n(p*vec2(1.2,1.))*.6+n(p*3.)*.4;
            c=mix(vec3(.02,.1,.14),vec3(.12,.34,.38),w);
            c+=vec3(.9,.5,.24)*smoothstep(.66,.85,w)*exp(-d*7.)*1.1;
          }
          gl_FragColor=vec4(pow(c,vec3(2.2))*1.1,1.); }`,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.position.set(x, y, z); mesh.rotation.y = yaw; scene.add(mesh);
    return (t: number) => { m.uniforms.t!.value = t; };
  };

  const dispose = () => {
    gone = true;
    scene.traverse((o) => {
      if (o instanceof THREE.Light) o.dispose();
      if (o instanceof THREE.InstancedMesh) o.dispose();
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) { m.map?.dispose(); m.dispose(); }
    });
  };

  return { scene, hotspots, rnd, pick, mat, add, box, cyl, ball, rod, plane, hotspot, texture, picture, strokes, planks, sideLamp, pendant, sea, dispose };
}
