// The one canvas the rooms are painted on, and everything it takes to paint them. It outlives the rooms: programs are got ready once, a few at a
// time while nobody is waiting for them, and stay ready until the page is closed.
import * as THREE from 'three';
import type { Where } from '../rooms/rig.ts';
import { createOutline, type Outline } from './outline.ts';
import { createPaint, type Paint } from './paint.ts';
import { palette } from './palette.ts';

export interface Studio {
  readonly canvas: HTMLCanvasElement; readonly renderer: THREE.WebGLRenderer; readonly paint: Paint; readonly outline: Outline;
  /** Resolves once everything for rooms of this sort is ready. Asked again it does nothing, unless the picture has been lost since.
   *  `later`: nobody is waiting for it, so after a loss whatever somebody does wait for is made again first. */
  ready(where: Where, later?: boolean): Promise<void>;
  /** Something is being got ready: slow frames are not the picture's fault. */
  readonly busy: boolean;
  /** The graphics card has taken the picture away, or it has come back but isn't ready again yet. */
  readonly lost: boolean;
  /** Calls back once if it's gone and has not come back by itself after a few seconds of somebody looking. The result stops watching. */
  watch(gone: () => void): () => void;
  /** Closed for good; the next call of studio() opens another. */
  readonly ended: boolean;
  end(): void;
}

const PATIENCE = 4;                                  // how many seconds a lost picture has to come back in
const AT_ONCE = 8;                                   // how many programs are made side by side
const breath = () => new Promise<void>((ok) => { const id = setTimeout(ok, 120); requestAnimationFrame(() => { clearTimeout(id); ok(); }); });

let one: Studio | null = null;
/** The page's studio, opened the first time it's asked for. Null when the browser has no WebGL 2. */
export function studio(): Studio | null { return (one ??= open()); }

function open(): Studio | null {
  const canvas = document.createElement('canvas'); let renderer: THREE.WebGLRenderer;
  try {
    const context = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!context) return null;
    renderer = new THREE.WebGLRenderer({ canvas, context });
  } catch { return null; }
  renderer.shadowMap.enabled = true;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;      // the paint pass does tone and gamma
  canvas.style.visibility = 'hidden';                          // until there is something on it
  const paint = createPaint(renderer), outline = createOutline(renderer);

  const samples = new Map<Where, THREE.Scene>(), asked = new Map<Where, Promise<void>>(), waiting = new Set<() => void>(), watchers = new Set<() => void>();
  let queue = Promise.resolve(), front: Where | null = null, away = false, era = 0, busy = 0, seconds = 0, clock = 0, ended = false, tools = -1;
  const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  /** Draws a little of everything where nobody sees it: that is when the card really makes up its mind. Twice, because three.js draws the
   *  shadows before it has counted the lamps, so those of a scene's first picture need a program of their own. */
  const tryOut = (scene: THREE.Scene) => {
    const sheet = new THREE.WebGLRenderTarget(32, 32, { type: THREE.HalfFloatType, samples: 4 }), was = renderer.getRenderTarget(), fresh = new THREE.Scene().add(scene);
    renderer.setRenderTarget(sheet);
    for (let i = 0; i < 2; i++) { scene.traverse((o) => { const l = o as THREE.SpotLight; if (l.isLight && l.castShadow) l.shadow.needsUpdate = true; }); renderer.render(fresh, cam); }
    renderer.setRenderTarget(was); sheet.dispose(); fresh.remove(scene);
  };
  const make = async (all: { object: THREE.Object3D; camera: THREE.Camera; scene: THREE.Scene }[], now: number) => {
    for (let i = 0; i < all.length && now === era && !away && !ended; i += AT_ONCE) { await Promise.all(all.slice(i, i + AT_ONCE).map((o) => renderer.compileAsync(o.object, o.camera, o.scene))); await breath(); }
  };
  const prepare = async (where: Where) => {
    for (;;) {
      if (ended) return;
      if (away) await new Promise<void>((ok) => waiting.add(ok));
      const now = era; let scene = samples.get(where); if (!scene) samples.set(where, scene = palette(where));
      try {
        if (tools !== now) { await make([...paint.tools(), ...outline.tools()], now); tools = now; }
        await make(scene.children.filter((o) => o instanceof THREE.Mesh).map((object) => ({ object, camera: cam, scene })), now);
        if (now !== era || away || ended) continue;
        tryOut(scene);
      } catch (e) {                                            // half made when the picture was lost: that is no fault, it is made again
        if (now === era && !away && !renderer.getContext().isContextLost()) throw e;
        await breath(); continue;
      }
      await breath(); if (now === era && !away) { canvas.dataset.prepared = [...(canvas.dataset.prepared ?? '').split(' ').filter(Boolean), where].join(' '); return; }      // for the tests; nothing reads it
    }
  };
  const ready = (where: Where, later = false) => {
    if (!later) front = where;
    let p = asked.get(where);
    if (!p) {
      const mine = queue.then(() => prepare(where)).finally(() => { busy--; }); busy++; asked.set(where, p = mine);
      queue = mine.catch(() => { if (asked.get(where) === mine) asked.delete(where); });        // what went wrong once may be asked for again, and holds nobody else up
    }
    return p;
  };

  const onLost = (e: Event) => {
    e.preventDefault(); away = true; seconds = 0; clearInterval(clock);
    clock = window.setInterval(() => { if (watchers.size && document.visibilityState === 'visible' && ++seconds >= PATIENCE) { clearInterval(clock); for (const gone of [...watchers]) gone(); } }, 1000);
  };
  const onRestored = () => {
    clearInterval(clock); away = false; era++; delete canvas.dataset.prepared;
    const again = [...asked.keys()].sort((a, b) => Number(b === front) - Number(a === front)); asked.clear(); for (const where of again) ready(where, true).catch(() => { for (const gone of [...watchers]) gone(); });
    for (const go of [...waiting]) { waiting.delete(go); go(); }
  };
  canvas.addEventListener('webglcontextlost', onLost); canvas.addEventListener('webglcontextrestored', onRestored);

  return {
    canvas, renderer, paint, outline, ready,
    get busy() { return busy > 0; },
    get lost() { return away; },
    get ended() { return ended; },
    watch(gone) { watchers.add(gone); return () => watchers.delete(gone); },
    end() {
      ended = true; one = null; clearInterval(clock); renderer.setAnimationLoop(null);
      canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onRestored); for (const go of waiting) go();
      for (const s of samples.values()) s.traverse((o) => { if (o instanceof THREE.Light) o.dispose(); if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      outline.dispose(); paint.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
    },
  };
}
