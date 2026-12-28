import * as THREE from 'three';
import { buildKeyScene } from '../rooms/key.ts';
import { createPaint } from './paint.ts';
import { LEVELS } from './quality.ts';

/** A small painting of a key that sways and can be turned by dragging. Null when the browser cannot draw it. */
export function createKeyView(canvas: HTMLCanvasElement, o: { calm: boolean; painted: boolean }): { dispose(): void } | null {
  let renderer: THREE.WebGLRenderer;
  try {
    const context = canvas.getContext('webgl2', { antialias: false, alpha: false });
    if (!context) return null;
    renderer = new THREE.WebGLRenderer({ canvas, context });
  } catch { return null; }
  renderer.shadowMap.enabled = true;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const paint = createPaint(renderer), key = buildKeyScene();

  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const r = Math.min(window.devicePixelRatio, 2);              // small enough to paint at full sharpness
    renderer.setPixelRatio(r); renderer.setSize(w, h, false);
    paint.setSize(Math.round(w * r), Math.round(h * r)); paint.set(LEVELS[0]!, o.painted);
    key.camera.aspect = w / h; key.camera.updateProjectionMatrix();
  };
  const watch = new ResizeObserver(size);
  watch.observe(canvas); size();

  let turned = 0, grabbed: number | null = null;
  const down = (e: PointerEvent) => { grabbed = e.clientX; canvas.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => { if (grabbed === null) return; turned += (e.clientX - grabbed) * 0.015; grabbed = e.clientX; };
  const up = () => { grabbed = null; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  renderer.setAnimationLoop((now: number) => {
    if (!canvas.clientWidth || renderer.getContext().isContextLost()) return;
    key.update(now / 1000, o.calm, turned);
    paint.render(key.scene, key.camera);
    canvas.dataset.ready = '';
  });
  return {
    dispose() {
      renderer.setAnimationLoop(null); watch.disconnect();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up);
      key.dispose(); paint.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
