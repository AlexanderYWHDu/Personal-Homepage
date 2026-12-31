import * as THREE from 'three';
import { buildModelScene } from '../rooms/model.ts';
import { createPaint } from './paint.ts';
import { forPhone, LEVELS } from './quality.ts';

let line = Promise.resolve();
/** They are built one to a frame, however many are asked for at once. */
const turn = () => (line = line.then(() => new Promise<void>((ok) => { const id = setTimeout(ok, 120); requestAnimationFrame(() => { clearTimeout(id); ok(); }); })));

export interface ModelView { setLive(on: boolean): void; dispose(): void }

/** A small painting of a key or a thing that can be turned by dragging. It sways while live; otherwise it is painted once and
 *  left alone, so a drawer full of them costs no more than one. Null when the browser cannot draw it, or when nobody
 *  wants it any more by the time it's its turn. */
export async function createModelView(canvas: HTMLCanvasElement, o: { id: string; calm: boolean; painted: boolean; live: boolean; wanted: () => boolean }): Promise<ModelView | null> {
  await turn(); if (!o.wanted()) return null;
  let renderer: THREE.WebGLRenderer;
  try {
    const context = canvas.getContext('webgl2', { antialias: false, alpha: false });
    if (!context) return null;
    renderer = new THREE.WebGLRenderer({ canvas, context });
  } catch { return null; }
  renderer.shadowMap.enabled = true;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const paint = createPaint(renderer), shown = buildModelScene(o.id), small = matchMedia('(pointer: coarse)').matches;
  let turned = 0, grabbed: number | null = null, live = o.live, stale = 0, ready = false, gone = false;

  const draw = (now: number) => {
    if (!canvas.clientWidth || renderer.getContext().isContextLost()) return;
    shown.update(now / 1000, o.calm, turned);
    paint.render(shown.scene, shown.camera);
    canvas.dataset.ready = '';
  };
  /** One more picture, for one that is lying still. */
  const redraw = () => { if (ready && !live && !stale) stale = requestAnimationFrame((now) => { stale = 0; draw(now); }); };
  const setLive = (on: boolean) => {
    live = on; if (!ready) return;
    canvas.toggleAttribute('data-live', on);
    renderer.setAnimationLoop(on ? draw : null);
    redraw();
  };

  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const r = Math.min(window.devicePixelRatio, 2);              // small enough to paint at full sharpness
    renderer.setPixelRatio(r); renderer.setSize(w, h, false);
    paint.setSize(Math.round(w * r), Math.round(h * r)); paint.set(small ? forPhone(LEVELS[0]!) : LEVELS[0]!, o.painted);
    shown.camera.aspect = w / h; shown.camera.updateProjectionMatrix();
    redraw();                                                    // resizing wipes the canvas
  };
  const watch = new ResizeObserver(size);
  watch.observe(canvas); size();

  const down = (e: PointerEvent) => { grabbed = e.clientX; canvas.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => { if (grabbed === null) return; turned += (e.clientX - grabbed) * 0.015; grabbed = e.clientX; redraw(); };
  const up = () => { grabbed = null; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  canvas.addEventListener('webglcontextrestored', redraw);
  void Promise.all([renderer.compileAsync(shown.scene, shown.camera), ...paint.tools().map((t) => renderer.compileAsync(t.object, t.camera, t.scene))])
    .then(() => { if (!gone) { ready = true; setLive(live); } });
  return {
    setLive,
    dispose() {
      gone = true;
      renderer.setAnimationLoop(null); cancelAnimationFrame(stale); watch.disconnect();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('webglcontextrestored', redraw);
      shown.dispose(); paint.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
