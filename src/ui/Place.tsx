import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Game } from '../game.ts';
import { isLit, isReady } from '../state/progress.ts';
import { expectRoom, loadRoom } from '../rooms/index.ts';
import type { Outside, Room } from '../rooms/types.ts';
import { onSand } from '../state/bottles.ts';
import type { Hover, Stage } from '../stage/stage.ts';
import { knowsWebgl, patiently } from '../stage/patience.ts';
import type { Studio } from '../stage/studio.ts';
import { Collection } from './Collection.tsx';
import { takeFocus, useKeys } from './keys.ts';
import { Log } from './Log.tsx';
import { Menu } from './Menu.tsx';
import { placeName, say, thingName } from './names.ts';

const EYES_OPEN = 'wake';                                         // the opening's node from which the shore can be seen

/** A room: the painting, the things in front of you, and the conversation beside it. */
export function Place({ game, onNoWebgl }: { game: Game; onNoWebgl: (lost: boolean) => void }) {
  const { content: c } = game;
  const lang = game.lang.value, place = game.place.value, intro = game.screen.value === 'intro', view = game.view.value;
  const frame = useRef<HTMLDivElement>(null), here = useRef<{ st: Studio; unwatch: () => void } | null>(null), stage = useRef<Stage | null>(null), nearby = useRef<HTMLElement>(null);
  const held = useRef(false);                                    // whether one of the things nearby had the focus when you turned
  const waiting = useRef(0);                                     // turns asked for while the room was still loading
  const [loaded, setLoaded] = useState<{ at: string; room: Room } | null>(null), [hover, setHover] = useState<Hover | null>(null);
  const room = loaded?.at === place ? loaded.room : null;           // not the one you have just left
  const [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);

  const outside = (): Outside => { const p = game.progress.value; return { fresh: game.fresh(), lit: c.places.filter((o) => isLit(c, p, o.id)).map((o) => o.id), bottles: onSand(p), holes: c.places.filter((o) => o.open && o.key).map((o) => isLit(c, p, o.id)), playing: game.track.value?.on ?? false, ready: c.places.filter((o) => isReady(c, p, o.id)).map((o) => o.id), been: p.visited }; };
  const turn = (dir: -1 | 1) => {
    if (game.going.value) return;
    if (!stage.current || !room) { waiting.current += dir; return; }
    held.current = nearby.current?.contains(document.activeElement) ?? false;
    stage.current.turn(dir);
    game.view.value = stage.current.view;
  };
  useKeys(game, turn);

  // The way out: which of the things in this room leads there, and the walk through it.
  const going = game.going.value;
  useEffect(() => {
    game.way = (to, done) => {
      expectRoom(to);
      const at = game.place.value, from = c.places.find((o) => o.id === at), next = c.places.find((o) => o.id === to);
      return [next?.over === at && `${at}:hatch`, from?.over === to && `${at}:ladder`, `place:${to}`, `corridor:${to}`, `${at}:door`].some((talk) => talk && stage.current?.leave(talk, done));
    };
    return () => { game.way = null; };
  }, []);
  useEffect(() => {
    if (!going) return;
    const hurry = (e: KeyboardEvent) => { if ([' ', 'Enter', 'Escape'].includes(e.key) && !e.repeat) stage.current?.hurry(); };
    addEventListener('keydown', hurry); return () => removeEventListener('keydown', hurry);
  }, [going]);

  useEffect(() => {
    let live = true;
    setFailed(false);
    void (async () => {
      const [{ studio }, { createStage }, next] = await Promise.all([import('../stage/studio.ts'), import('../stage/stage.ts'), loadRoom(place, c.works, outside())]);
      if (!live) { next.dispose(); return; }
      const work = await patiently(studio, knowsWebgl());
      if (!live) { next.dispose(); return; }
      if (!work) { next.dispose(); onNoWebgl(false); return; }
      here.current ??= { st: work, unwatch: work.watch(() => { work.end(); onNoWebgl(true); }) };
      if (work.canvas.parentNode !== frame.current) frame.current!.append(work.canvas);
      await work.ready(next.where);
      if (!live || work.ended) { next.dispose(); return; }            // gone elsewhere while the paints were being got ready
      stage.current ??= createStage(work, {
        calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
        mobile: matchMedia('(pointer: coarse)').matches,
      });
      const st = stage.current;
      st.setPaint(game.progress.value.paint);
      st.setRoom(next, game.view.peek());
      st.onHover((h) => setHover(game.screen.value === 'place' ? h : null));
      st.onPick((talk) => { if (game.going.value) st.hurry(); else if (talk && game.screen.value === 'place') game.touch(talk); else game.next(); });
      for (; waiting.current; waiting.current -= Math.sign(waiting.current)) st.turn(waiting.current > 0 ? 1 : -1);
      game.view.value = st.view;
      setLoaded({ at: place, room: next });
    })().catch((e: unknown) => { console.warn(e); if (live) setFailed(true); });
    return () => { live = false; setLoaded(null); };
  }, [place, attempt]);
  useEffect(() => () => { stage.current?.dispose(); stage.current = null; here.current?.unwatch(); here.current?.st.canvas.remove(); here.current = null; }, []);

  const turns = game.turns.value, turned = useRef(turns);
  useEffect(() => { if (turns !== turned.current) { turned.current = turns; turn(1); } }, [turns]);

  const paint = game.progress.value.paint, s = game.session.value;
  const who = s && c.talks[s.talk]?.[s.node]?.lines[s.shown - 1]?.who;
  const talking = c.keepers.some((k) => k.place === place && k.id === who);
  useEffect(() => stage.current?.setPaint(paint), [paint]);
  useEffect(() => stage.current?.setTalking(talking), [talking, room]);
  const progress = game.progress.value, playing = game.track.value?.on;
  useEffect(() => { room?.sync?.(outside()); room?.redraw(); }, [progress, playing, room]);
  const covered = game.panel.value !== null;
  useEffect(() => stage.current?.setCovered(covered), [covered, room]);

  // When a conversation ends, focus goes back to the thing it was about; if it was about nothing in particular, to the name of the place.
  const last = useRef<string | null>(null), title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (s) { last.current = s.talk; return; }
    const lost = !document.activeElement || document.activeElement === document.body || document.activeElement.closest('.log');
    const about = last.current && nearby.current?.querySelector<HTMLElement>(`[data-talk="${CSS.escape(last.current)}"]`);
    if (about && lost) about.focus(); else if (last.current) takeFocus(title.current);
    last.current = null;
  }, [s]);

  // Whatever was pressed to get here is gone. Unless somebody is already talking, the name of the place takes the focus.
  useLayoutEffect(() => { if (!intro) takeFocus(title.current); }, [place, intro, room]);

  useLayoutEffect(() => { if (held.current) takeFocus(title.current); held.current = false; }, [view]);

  const blind = intro && s?.node !== EYES_OPEN;                      // still asleep
  const things = room && !going ? room.hotspots.filter((h) => h.userData.view === view).map((h) => h.userData.talk as string) : [];
  return (
    <div class={`place${blind || (intro && !room) ? ' dark' : ''}`}>
      <main class="stage" data-testid="stage">
        <div class="picture" ref={frame} aria-hidden="true" />
        <header>
          <h1 ref={title} tabIndex={-1}>{placeName(c, progress, place, lang)}{room && <small>{say(c, `${place}.${room.views[view]!.name}`, lang)}</small>}</h1>
          <Menu game={game} />
        </header>
        {!room && !blind && (
          <div class="loading" role="status">
            <p>{say(c, failed ? 'failed' : 'loading', lang)}</p>
            {failed && <button type="button" onClick={() => setAttempt(attempt + 1)}>{say(c, 'retry', lang)}</button>}
          </div>
        )}
        {room && !going && room.views.length > 1 && <>
          <button type="button" class="turn left" data-testid="turn-left" aria-label={say(c, 'left', lang)} onClick={() => turn(-1)}><svg viewBox="0 0 24 40"><path d="M19 3 5 20l14 17" /></svg></button>
          <button type="button" class="turn right" data-testid="turn-right" aria-label={say(c, 'right', lang)} onClick={() => turn(1)}><svg viewBox="0 0 24 40"><path d="m5 3 14 17L5 37" /></svg></button>
        </>}
        {hover && !going && <p class="tag" aria-hidden="true" style={{ transform: `translate(min(${hover.x + 16}px, calc(100cqw - 100% - 8px)), ${Math.max(hover.y - 30, 6)}px)` }}>{thingName(c, progress, hover.talk, lang)}</p>}
        {/* Nothing to see: the things themselves are what the mouse finds. These are for keys and for screen readers, and light the thing up when they have the focus. */}
        {!intro && <nav class="near" data-testid="near" aria-label={say(c, 'near', lang)} ref={nearby}>
          {things.map((talk) => (
            <button key={talk} type="button" data-talk={talk} onClick={() => game.touch(talk)}
              onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setHover(stage.current?.point(talk) ?? null); }} onBlur={() => { stage.current?.point(null); setHover(null); }}>{thingName(c, progress, talk, lang)}</button>
          ))}
        </nav>}
      </main>
      <Log game={game} />
      {game.panel.value === 'collection' && <Collection game={game} />}
    </div>
  );
}
