import * as THREE from 'three';
import { buildModelScene } from '../rooms/model.ts';
import { createPaint, type Paint } from './paint.ts';
import { forPhone, LEVELS } from './quality.ts';

let line = Promise.resolve();
/** They are built one to a frame, however many are asked for at once. */
const turn = () => (line = line.then(() => new Promise<void>((ok) => { const id = setTimeout(ok, 120); requestAnimationFrame(() => { clearTimeout(id); ok(); }); })));

export interface ModelView { setLive(on: boolean): void; dispose(): void }

/** Where they are all painted, one after another, each to be copied to its own place. A browser keeps only so many pictures of this kind at
 *  once, on a phone as few as eight, and takes the oldest away for a new one: with one to each thing, a full drawer would cost you the island. */
interface Bench { renderer: THREE.WebGLRenderer; paint: Paint; fit(w: number, h: number, painted: boolean): void; users: number }
let bench: Bench | null = null;
function sit(): Bench | null {
  if (!bench) {
    const canvas = document.createElement('canvas'), small = matchMedia('(pointer: coarse)').matches; let renderer: THREE.WebGLRenderer, now = '';
    try {
      const context = canvas.getContext('webgl2', { antialias: false, alpha: false });
      if (!context) return null;
      renderer = new THREE.WebGLRenderer({ canvas, context });
    } catch { return null; }
    renderer.shadowMap.enabled = true;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    const paint = createPaint(renderer);
    bench = { renderer, paint, users: 0, fit(w, h, painted) { const next = `${w} ${h} ${painted}`; if (next === now) return; now = next; renderer.setSize(w, h, false); paint.setSize(w, h); paint.set(small ? forPhone(LEVELS[0]!) : LEVELS[0]!, painted); } };
  }
  bench.users++; return bench;
}
/** Whoever leaves last clears it away. */
function leave(b: Bench): void {
  if (--b.users) return;
  bench = null; b.paint.dispose(); b.renderer.dispose(); b.renderer.forceContextLoss();
}

/** A small painting of a key or a thing that can be turned by dragging. It sways while live; otherwise it is painted once and
 *  left alone, so a drawer full of them costs no more than one. Null when the browser cannot draw it, or when nobody
 *  wants it any more by the time it's its turn. */
export async function createModelView(canvas: HTMLCanvasElement, o: { id: string; calm: boolean; painted: boolean; live: boolean; wanted: () => boolean }): Promise<ModelView | null> {
  await turn(); if (!o.wanted()) return null;
  const pen = canvas.getContext('2d', { alpha: false }), b = pen && sit(); if (!pen || !b) return null;
  const { renderer, paint } = b, shown = buildModelScene(o.id);
  let turned = 0, grabbed: number | null = null, live = o.live, next = 0, ready = false, gone = false;

  const draw = (now: number) => {
    next = live ? requestAnimationFrame(draw) : 0;
    if (!canvas.clientWidth || renderer.getContext().isContextLost()) return;
    b.fit(canvas.width, canvas.height, o.painted);
    shown.update(now / 1000, o.calm, turned);
    paint.render(shown.scene, shown.camera); pen.drawImage(renderer.domElement, 0, 0);      // at once: afterwards the picture is no longer there
    canvas.dataset.ready = '';
  };
  /** One more picture, for one that is lying still; the others go on by themselves. */
  const redraw = () => { if (ready && !next) next = requestAnimationFrame(draw); };
  const setLive = (on: boolean) => {
    live = on; if (!ready) return;
    canvas.toggleAttribute('data-live', on);
    redraw();
  };

  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const r = Math.min(window.devicePixelRatio, 2);              // small enough to paint at full sharpness
    canvas.width = Math.round(w * r); canvas.height = Math.round(h * r);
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

  /** Once at first, and again if the picture was lost and has come back. */
  const prepare = () => Promise.all([renderer.compileAsync(shown.scene, shown.camera), ...paint.tools().map((t) => renderer.compileAsync(t.object, t.camera, t.scene))])
    .then(() => { if (!gone) { ready = true; setLive(live); } }).catch((e: unknown) => console.warn(e));
  renderer.domElement.addEventListener('webglcontextrestored', prepare);
  void prepare();
  return {
    setLive,
    dispose() {
      if (gone) return;
      gone = true; cancelAnimationFrame(next); watch.disconnect();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up);
      renderer.domElement.removeEventListener('webglcontextrestored', prepare);
      shown.dispose(); leave(b);
    },
  };
}
