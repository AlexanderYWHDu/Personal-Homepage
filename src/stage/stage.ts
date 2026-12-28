import * as THREE from 'three';
import type { Room } from '../rooms/types.ts';
import { createRig, type Rig } from './camera.ts';
import { createPaint } from './paint.ts';
import { createGovernor, LEVELS, renderSize, TARGET } from './quality.ts';

export interface Hover { talk: string; x: number; y: number }
export interface Stage {
  readonly view: number;
  setRoom(r: Room): void; turn(dir: -1 | 1): void;
  setPaint(on: boolean): void; setTalking(on: boolean): void;
  /** While a panel lies over the picture it is drawn every other frame, which leaves time for the models on the panel;
   *  and slow frames may be the panel's doing, so they don't count against the room. */
  setCovered(on: boolean): void;
  onPick(cb: (talk: string | null) => void): void; onHover(cb: (h: Hover | null) => void): void;
  dispose(): void;
}

const TURN_MS = 1000;

/** Draws one room at a time. Returns null when the browser has no WebGL 2. */
export function createStage(canvas: HTMLCanvasElement, o: { calm: boolean; mobile: boolean }): Stage | null {
  let renderer: THREE.WebGLRenderer;
  try {
    const context = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!context) return null;
    renderer = new THREE.WebGLRenderer({ canvas, context });
  } catch { return null; }
  renderer.shadowMap.enabled = true;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;      // the paint pass does tone and gamma

  const paint = createPaint(renderer);
  const cam = new THREE.PerspectiveCamera(58, 1, 0.05, 60);
  cam.rotation.order = 'YXZ';
  let room: Room | null = null, rig: Rig | null = null, painted = true, talking = false, lost = false, covered = false, skip = false;
  let pick: (talk: string | null) => void = () => {}, hover: (h: Hover | null) => void = () => {};

  const governor = createGovernor(o.mobile ? TARGET.mobile : TARGET.desktop, () => size());
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = window.devicePixelRatio;
    if (!w || !h) return;
    canvas.dataset.quality = String(governor.level);            // for measuring; nothing reads it
    const q = LEVELS[governor.level]!;
    renderer.setPixelRatio(Math.min(dpr, 2)); renderer.setSize(w, h, false);
    paint.setSize(...renderSize(w, h, dpr, q.scale)); paint.set(q, painted);
    skip = false;                                               // resizing wipes the canvas
    cam.aspect = w / h; cam.fov = cam.aspect < 1.1 ? 68 : 58; cam.updateProjectionMatrix();
  }
  const watch = new ResizeObserver(size);
  watch.observe(canvas); size();

  let last = 0;
  renderer.setAnimationLoop((now: number) => {
    if (last) governor.frame(now - last, !covered && document.visibilityState === 'visible');
    last = now;
    if (lost || !room || !rig || !canvas.clientWidth || !canvas.clientHeight) return;
    if (covered && skip) { skip = false; return; }
    skip = covered;
    const t = now / 1000, k = o.calm ? 0 : 1, p = rig.at(now);
    cam.position.set(p.eye[0], p.eye[1] + Math.sin(t * 0.7) * 0.006 * k, p.eye[2]);
    cam.rotation.set(-0.045, p.yaw, Math.sin(t * 0.45) * 0.006 * k);
    room.update(t, { calm: o.calm, talking });
    paint.render(room.scene, cam);
  });

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  const hit = (e: MouseEvent): string | null => {
    if (!room || !rig) return null;
    const b = canvas.getBoundingClientRect();
    mouse.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
    ray.setFromCamera(mouse, cam);
    let obj: THREE.Object3D | null = ray.intersectObjects(room.hotspots, true)[0]?.object ?? null;
    while (obj && !obj.userData.talk) obj = obj.parent;
    return obj && obj.userData.view === rig.view ? obj.userData.talk as string : null;
  };
  const onMove = (e: PointerEvent) => {
    const talk = e.pointerType === 'touch' ? null : hit(e);
    canvas.style.cursor = talk ? 'pointer' : 'default';
    hover(talk ? { talk, x: e.offsetX, y: e.offsetY } : null);
  };
  const onLeave = () => hover(null);
  const onClick = (e: MouseEvent) => pick(hit(e));
  const onLost = (e: Event) => { e.preventDefault(); lost = true; };
  const onRestored = () => { lost = false; size(); };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('click', onClick);
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  return {
    get view() { return rig?.view ?? 0; },
    setRoom(r) { room?.dispose(); room = r; rig = createRig(r.views, o.calm ? 0 : TURN_MS); hover(null); },
    turn(dir) { rig?.turn(dir, performance.now()); hover(null); },
    setPaint(on) { painted = on; paint.set(LEVELS[governor.level]!, on); },
    setTalking(on) { talking = on; },
    setCovered(on) { covered = on; },
    onPick(cb) { pick = cb; },
    onHover(cb) { hover = cb; },
    dispose() {
      renderer.setAnimationLoop(null); watch.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      room?.dispose(); paint.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
