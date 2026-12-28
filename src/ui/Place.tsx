import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Game } from '../game.ts';
import { isLit } from '../state/progress.ts';
import { loadRoom } from '../rooms/index.ts';
import type { Room } from '../rooms/types.ts';
import type { Hover, Stage } from '../stage/stage.ts';
import { Browse, inBins } from './Browse.tsx';
import { useKeys } from './keys.ts';
import { Log } from './Log.tsx';
import { say, thingName } from './names.ts';

const EYES_OPEN = 'wake';                                         // the opening's node from which the shore can be seen

/** A room: the painting, the things in front of you, and the conversation beside it. */
export function Place({ game }: { game: Game }) {
  const { content: c } = game;
  const lang = game.lang.value, place = game.place.value, intro = game.screen.value === 'intro', view = game.view.value;
  const canvas = useRef<HTMLCanvasElement>(null), stage = useRef<Stage | null>(null), nearby = useRef<HTMLElement>(null);
  const waiting = useRef(0);                                     // turns asked for while the room was still loading
  const [room, setRoom] = useState<Room | null>(null), [hover, setHover] = useState<Hover | null>(null);

  const open = (talk: string) => {
    if (talk === `${place}:bins` && inBins(game).length) game.panel.value = 'browse';
    else game.open(talk);
  };
  const act = useRef(open);
  act.current = open;
  const turn = (dir: -1 | 1) => {
    if (!stage.current || !room) { waiting.current += dir; return; }
    stage.current.turn(dir);
    game.view.value = stage.current.view;
  };
  useKeys(game, turn);

  useEffect(() => {
    let live = true;
    void (async () => {
      const [{ createStage }, next] = await Promise.all([import('../stage/stage.ts'), loadRoom(place, c.works, c.places.filter((p) => isLit(c, game.progress.value, p.id)).map((p) => p.id))]);
      if (!live) { next.dispose(); return; }
      stage.current ??= createStage(canvas.current!, {
        calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
        mobile: matchMedia('(pointer: coarse)').matches,
      });
      const st = stage.current;
      if (!st) { next.dispose(); return; }
      st.setPaint(game.progress.value.paint);
      st.setRoom(next);
      st.onHover((h) => setHover(game.screen.value === 'place' ? h : null));
      st.onPick((talk) => { if (talk && game.screen.value === 'place') act.current(talk); else game.next(); });
      for (; waiting.current; waiting.current -= Math.sign(waiting.current)) st.turn(waiting.current > 0 ? 1 : -1);
      game.view.value = st.view;
      setRoom(next);
    })();
    return () => { live = false; setRoom(null); };
  }, [place]);
  useEffect(() => () => { stage.current?.dispose(); stage.current = null; }, []);

  const paint = game.progress.value.paint, s = game.session.value;
  const who = s && c.talks[s.talk]?.[s.node]?.lines[s.shown - 1]?.who;
  const talking = c.keepers.some((k) => k.place === place && k.id === who);
  useEffect(() => stage.current?.setPaint(paint), [paint]);
  useEffect(() => stage.current?.setTalking(talking), [talking, room]);

  // When a conversation ends, focus goes back to the thing it was about.
  const last = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (s) { last.current = s.talk; return; }
    const lost = !document.activeElement || document.activeElement === document.body || document.activeElement.closest('.log');
    if (last.current && lost) nearby.current?.querySelector<HTMLElement>(`[data-talk="${CSS.escape(last.current)}"]`)?.focus();
    last.current = null;
  }, [s]);

  const things = room ? room.hotspots.filter((h) => h.userData.view === view).map((h) => h.userData.talk as string) : [];
  return (
    <div class={`place${intro && s?.node !== EYES_OPEN ? ' dark' : ''}`}>
      <main class="stage" data-testid="stage">
        <canvas ref={canvas} aria-hidden="true" />
        <header>
          <h1>{c.places.find((p) => p.id === place)!.name[lang]}{room && <small>{say(c, `${place}.${room.views[view]!.name}`, lang)}</small>}</h1>
          <div class="tools">
            {intro && <button type="button" onClick={() => game.skipIntro()}>{say(c, 'skip', lang)}</button>}
            <button type="button" data-testid="lang" onClick={() => game.setLang(lang === 'zh' ? 'en' : 'zh')}>{say(c, 'otherLang', lang)}</button>
          </div>
        </header>
        {!room && !intro && <p class="loading" role="status">{say(c, 'loading', lang)}</p>}
        {room && room.views.length > 1 && <>
          <button type="button" class="turn left" data-testid="turn-left" aria-label={say(c, 'left', lang)} onClick={() => turn(-1)}><svg viewBox="0 0 24 40"><path d="M19 3 5 20l14 17" /></svg></button>
          <button type="button" class="turn right" data-testid="turn-right" aria-label={say(c, 'right', lang)} onClick={() => turn(1)}><svg viewBox="0 0 24 40"><path d="m5 3 14 17L5 37" /></svg></button>
        </>}
        {hover && <p class="tag" aria-hidden="true" style={{ transform: `translate(min(${hover.x + 16}px, calc(100cqw - 100% - 8px)), ${Math.max(hover.y - 30, 6)}px)` }}>{thingName(c, hover.talk, lang)}</p>}
        {!intro && <nav class="near" data-testid="near" aria-label={say(c, 'near', lang)} ref={nearby}>
          {things.map((talk) => (
            <button key={talk} type="button" data-talk={talk} class={hover?.talk === talk ? 'on' : ''} onClick={() => open(talk)}>{thingName(c, talk, lang)}</button>
          ))}
        </nav>}
      </main>
      <Log game={game} />
      {game.panel.value === 'browse' && <Browse game={game} />}
    </div>
  );
}
