import * as THREE from 'three';
import type { Room } from '../rooms/types.ts';
import { createRig, type Rig } from './camera.ts';
import type { Studio } from './studio.ts';
import { landing, walk, WAY_MS, type Step, type Way } from './ways.ts';
import { createGovernor, forPhone, LEVELS, renderSize, TARGET } from './quality.ts';

export interface Hover { talk: string; x: number; y: number }
export interface Stage {
  readonly view: number;
  /** Puts a line round one of the things in front of you, and says where to write its name; `null` takes it away. */
  point(talk: string | null): Hover | null;
  /** Facing `view`; if you left the last room through something, you come in the way it brought you. */
  setRoom(r: Room, view?: number): void; turn(dir: -1 | 1): void;
  /** Goes out through one of the things in the room and calls back at the other end. False when there is nothing to be shown. */
  leave(talk: string, done: () => void): boolean;
  /** Skips to the end of it. */
  hurry(): void;
  setPaint(on: boolean): void; setTalking(on: boolean): void;
  /** While a panel lies over the picture it is drawn every other frame, which leaves time for the models on the panel;
   *  and slow frames may be the panel's doing, so they don't count against the room. */
  setCovered(on: boolean): void;
  onPick(cb: (talk: string | null) => void): void; onHover(cb: (h: Hover | null) => void): void;
  dispose(): void;
}

const TURN_MS = 1000;
const KINDLE_MS = 130;                              // how long the line takes to come up
const RISE_MS = 700;                                // how long the light takes to come up in the room you have come out in
const HINT_MS = 1700;                               // how long everything is shown to somebody who has no mouse to look with

/** Draws one room at a time, with the studio's things: it borrows them and leaves them as they were. */
export function createStage(st: Studio, o: { calm: boolean; mobile: boolean }): Stage {
  const { canvas, renderer, paint, outline } = st;
  const cam = new THREE.PerspectiveCamera(58, 1, 0.05, 420);
  cam.rotation.order = 'YXZ';
  let room: Room | null = null, rig: Rig | null = null, painted = true, talking = false, lost = st.lost, covered = false, skip = false, frames = 0;
  let trip: { at: (k: number) => Step; way: Way; began: number; ms: number; done: (() => void) | null } | null = null, drop = 0, lit = 0;
  let pointed: string | null = null, since = 0, hint = 0;
  let pick: (talk: string | null) => void = () => {}, hover: (h: Hover | null) => void = () => {};

  const governor = createGovernor(o.mobile ? TARGET.mobile : TARGET.desktop, () => size());
  const quality = () => { const q = LEVELS[governor.level]!; return o.mobile ? forPhone(q) : q; };
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = window.devicePixelRatio;
    if (!w || !h) return;
    canvas.dataset.quality = String(governor.level);            // for measuring; nothing reads it
    const q = quality();
    renderer.setPixelRatio(Math.min(dpr, 2)); renderer.setSize(w, h, false);
    const [pw, ph] = renderSize(w, h, dpr, q.scale); outline.setSize(pw, ph); paint.setSize(pw, ph); paint.set(q, painted);
    skip = false;                                               // resizing wipes the canvas
    cam.aspect = w / h; cam.fov = cam.aspect < 1.1 ? 68 : 58; cam.updateProjectionMatrix();
  }
  const watch = new ResizeObserver(size);
  watch.observe(canvas); size();

  let last = 0;
  renderer.setAnimationLoop((now: number) => {
    if (last) governor.frame(now - last, !covered && !st.busy && document.visibilityState === 'visible');
    last = now;
    if (++frames % 20 === 0) { canvas.dataset.programs = String(renderer.info.programs!.length); canvas.dataset.textures = String(renderer.info.memory.textures); }
    if (lost || !room || !rig || !canvas.clientWidth || !canvas.clientHeight) return;
    if (covered && skip) { skip = false; return; }
    skip = covered;
    const t = now / 1000, k = o.calm ? 0 : 1, p = rig.at(now);
    let pitch = 0, dim = lit ? Math.max(0, 1 - (now - lit) / RISE_MS) : 0, pose = p;
    if (trip) {
      const s = trip.at(Math.min(1, (now - trip.began) / trip.ms)); pose = s; pitch = s.pitch; dim = s.dim; trip.way.open?.(s.open); room.redraw();
      if (now - trip.began >= trip.ms) { const { done } = trip; trip.done = null; done?.(); }       // and stay there in the dark until the next room is ready
    }
    cam.position.set(pose.eye[0], pose.eye[1] + Math.sin(t * 0.7) * 0.006 * k, pose.eye[2]);
    cam.rotation.set(-0.045 + pitch, pose.yaw, Math.sin(t * 0.45) * 0.006 * k);
    room.update(t, { calm: o.calm, talking, spare: !quality().waves, view: !trip && p === rig.at(Infinity) ? rig.view : -1, dim });
    paint.render(room.scene, cam, dim);
    if (canvas.style.visibility) canvas.style.visibility = '';
    if (hint && now > hint) { hint = 0; mark(); }
    if (pointed) outline.render(room.scene, cam, paint.depth, o.calm ? 1 : Math.min(1, (now - since) / KINDLE_MS));
    else if (hint) { const left = (hint - now) / HINT_MS; if (left < 1) outline.render(room.scene, cam, paint.depth, o.calm ? 0.8 : Math.sin(left * Math.PI) ** 0.6 * 0.9); }
  });

  const here = () => room && rig ? room.hotspots.filter((h) => h.userData.view === rig!.view) : [];
  const mark = () => outline.set(here().filter((h) => pointed ? h.userData.talk === pointed : hint > 0));
  /** On a screen with no mouse, everything within reach shows itself once, when you have stopped turning. */
  const beckon = (after: number) => { hint = o.mobile ? performance.now() + after + HINT_MS : 0; mark(); };
  const point = (talk: string | null) => { if (talk === pointed) return; pointed = talk; since = performance.now(); if (talk) hint = 0; mark(); };

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  const hit = (e: MouseEvent): string | null => {
    if (!room || !rig || trip) return null;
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
    point(talk);
    hover(talk ? { talk, x: e.offsetX, y: e.offsetY } : null);
  };
  const onLeave = () => { point(null); hover(null); };
  const onClick = (e: MouseEvent) => pick(hit(e));
  const onLost = () => { lost = true; };
  // What this room needs has to be made again before it can be seen again, and its shadows with it
  const onRestored = () => { if (room) st.ready(room.where).then(() => { lost = st.lost; if (!lost) { size(); room?.redraw(); } }, () => {}); else lost = false; };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('click', onClick);
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  return {
    get view() { return rig?.view ?? 0; },
    setRoom(r, view = 0) {
      const now = performance.now(), came = trip !== null; trip = null;
      room?.dispose(); room = r; rig = createRig(r.views, o.calm ? 0 : TURN_MS, came ? { view, drop, now } : { view, drop: 0, now: -Infinity }); lit = came ? now : 0; pointed = null; beckon(500); hover(null); },
    turn(dir) { rig?.turn(dir, performance.now()); pointed = null; beckon(o.calm ? 0 : TURN_MS); hover(null); },
    point(talk) {
      point(talk);
      const thing = here().find((h) => h.userData.talk === talk);
      if (!thing || !rig) return null;
      // where it will be once the room has stopped turning
      const eye = cam.clone(), to = rig.at(Infinity); eye.position.set(...to.eye); eye.rotation.set(-0.045, to.yaw, 0); eye.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(thing), v = new THREE.Vector3(); let left = 1, right = -1, top = -1;
      for (let i = 0; i < 8; i++) {
        v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(eye.matrixWorldInverse);
        if (v.z > -0.1) continue;
        v.applyMatrix4(eye.projectionMatrix); left = Math.min(left, v.x); right = Math.max(right, v.x); top = Math.max(top, v.y);
      }
      left = Math.max(left, -1); right = Math.min(right, 1);
      return { talk: talk!, x: ((left + right) / 2 + 1) / 2 * canvas.clientWidth - 45, y: Math.max((1 - Math.min(top, 0.8)) / 2 * canvas.clientHeight, 60) };
    },
    leave(talk, done) {
      const thing = here().find((h) => h.userData.talk === talk), way = thing?.userData.way as Way | undefined;
      if (o.calm || trip || !thing || !way || !rig) return false;
      const now = performance.now(), { x, y, z } = thing.position;
      hint = 0; point(null); hover(null); drop = landing(way);
      trip = { at: walk(way, [x, y, z], thing.rotation.y, rig.at(now)), way, began: now, ms: WAY_MS[way.kind], done };
      return true;
    },
    hurry() { if (trip) trip.began = -Infinity; },
    setPaint(on) { painted = on; paint.set(quality(), on); },
    setTalking(on) { talking = on; },
    setCovered(on) { covered = on; },
    onPick(cb) { pick = cb; },
    onHover(cb) { hover = cb; },
    dispose() {
      renderer.setAnimationLoop(null); watch.disconnect(); canvas.style.visibility = 'hidden'; canvas.style.cursor = '';
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      outline.set([]); room?.dispose();
    },
  };
}
