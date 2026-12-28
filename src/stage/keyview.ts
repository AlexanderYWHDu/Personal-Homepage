import * as THREE from 'three';
import { buildKeyScene } from '../rooms/key.ts';
import { createPaint } from './paint.ts';
import { LEVELS } from './quality.ts';

export interface KeyView { setLive(on: boolean): void; dispose(): void }

/** A small painting of a key that can be turned by dragging. It sways while live; otherwise it is painted once and
 *  left alone, so a drawer full of keys costs no more than one. Null when the browser cannot draw it. */
export function createKeyView(canvas: HTMLCanvasElement, o: { id: string; calm: boolean; painted: boolean; live: boolean }): KeyView | null {
  let renderer: THREE.WebGLRenderer;
  try {
    const context = canvas.getContext('webgl2', { antialias: false, alpha: false });
    if (!context) return null;
    renderer = new THREE.WebGLRenderer({ canvas, context });
  } catch { return null; }
  renderer.shadowMap.enabled = true;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const paint = createPaint(renderer), key = buildKeyScene(o.id);
  let turned = 0, grabbed: number | null = null, live = false, stale = 0;

  const draw = (now: number) => {
    if (!canvas.clientWidth || renderer.getContext().isContextLost()) return;
    key.update(now / 1000, o.calm, turned);
    paint.render(key.scene, key.camera);
    canvas.dataset.ready = '';
  };
  /** One more picture, for a key that is lying still. */
  const redraw = () => { if (!live && !stale) stale = requestAnimationFrame((now) => { stale = 0; draw(now); }); };
  const setLive = (on: boolean) => {
    live = on; canvas.toggleAttribute('data-live', on);
    renderer.setAnimationLoop(on ? draw : null);
    redraw();
  };

  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const r = Math.min(window.devicePixelRatio, 2);              // small enough to paint at full sharpness
    renderer.setPixelRatio(r); renderer.setSize(w, h, false);
    paint.setSize(Math.round(w * r), Math.round(h * r)); paint.set(LEVELS[0]!, o.painted);
    key.camera.aspect = w / h; key.camera.updateProjectionMatrix();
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
  setLive(o.live);
  return {
    setLive,
    dispose() {
      renderer.setAnimationLoop(null); cancelAnimationFrame(stale); watch.disconnect();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('webglcontextrestored', redraw);
      key.dispose(); paint.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
