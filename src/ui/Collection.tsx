import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Game } from '../game.ts';
import { cards } from './cards.ts';
import { say, thingName } from './names.ts';
import { Panel } from './Panel.tsx';

/** A press that travels further than this is a drag, not a click. */
const SLOP = 6;

/** What a cabinet holds, in one long row: arrows, arrow keys, wheel, mouse drag or finger. */
export function Collection({ game }: { game: Game }) {
  const c = game.content, lang = game.lang.value, place = game.place.value;
  const all = cards(c, place, lang);
  const reel = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ first: true, last: true });
  const aim = useRef<number | null>(null), rest = useRef(0), drag = useRef<{ x: number; left: number; moved: boolean } | null>(null), dragged = useRef(false);

  const measure = () => {
    const r = reel.current;
    if (!r) return;
    const first = r.scrollLeft <= 1, last = r.scrollLeft >= r.scrollWidth - r.clientWidth - 1;
    setEnds((e) => (e.first === first && e.last === last ? e : { first, last }));
  };
  useLayoutEffect(() => {
    measure();
    const seen = new ResizeObserver(measure);
    if (reel.current) for (const el of [reel.current, ...reel.current.children]) seen.observe(el);   // pictures take their width as they load
    return () => { seen.disconnect(); clearTimeout(rest.current); };
  }, [all.length]);

  /** One card along. Counts from where the last press was heading, so that quick presses add up. */
  const step = (dir: -1 | 1) => {
    const r = reel.current;
    if (!r) return;
    const items = [...r.children] as HTMLElement[], now = aim.current ?? r.scrollLeft, end = r.scrollWidth - r.clientWidth;
    const starts = items.map((el) => Math.min(el.offsetLeft - items[0]!.offsetLeft, end));
    const next = dir > 0 ? starts.find((s) => s > now + 2) : starts.findLast((s) => s < now - 2);
    if (next === undefined) return;
    aim.current = next;
    r.scrollTo({ left: next, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const onScroll = () => { measure(); clearTimeout(rest.current); rest.current = window.setTimeout(() => { aim.current = null; }, 150); };
  const onWheel = (e: WheelEvent) => {
    const r = reel.current!, by = e.deltaY * (e.deltaMode ? 32 : 1);
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || (by < 0 ? ends.first : ends.last)) return;
    e.preventDefault(); aim.current = null; r.scrollLeft += by;
  };
  const onDown = (e: PointerEvent) => {
    dragged.current = false; aim.current = null;
    if (e.pointerType === 'mouse' && e.button === 0) drag.current = { x: e.clientX, left: reel.current!.scrollLeft, moved: false };
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current, r = reel.current!;
    if (!d) return;
    if (!(e.buttons & 1)) { drag.current = null; return; }                       // let go outside the window
    if (!d.moved && Math.abs(e.clientX - d.x) > SLOP) { d.moved = dragged.current = true; r.setPointerCapture(e.pointerId); }
    if (d.moved) r.scrollLeft = d.left + d.x - e.clientX;
  };
  const onUp = () => { drag.current = null; };
  /** The click that ends a drag is nobody's click; one made with the keyboard (detail 0) always counts. */
  const onClick = (e: MouseEvent) => { if (dragged.current && e.detail !== 0) { e.preventDefault(); e.stopPropagation(); } dragged.current = false; };

  const arrow = (dir: -1 | 1, off: boolean) => (
    <button type="button" class="flip" aria-disabled={off} aria-label={say(c, dir < 0 ? 'cardBack' : 'cardOn', lang)} onClick={() => step(dir)}>
      <svg viewBox="0 0 24 40" aria-hidden="true"><path d={dir < 0 ? 'M19 3 5 20l14 17' : 'm5 3 14 17L5 37'} /></svg>
    </button>
  );
  return (
    <Panel game={game} testid="collection" wide title={thingName(c, `${place}:${c.places.find((p) => p.id === place)?.browse}`, lang)}>
      {all.length === 0 ? <p class="hint">{say(c, 'cabinetEmpty', lang)}</p> : <>
        <ul class="reel" data-testid="reel" tabIndex={0} aria-label={say(c, 'cards', lang)} ref={reel}
          onScroll={onScroll} onWheel={onWheel} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClickCapture={onClick}>
          {all.map((o, i) => {
            const talk = o.talk, inside = o.image
              ? <><img src={o.image} alt="" loading="lazy" draggable={false} /><span>{o.name}</span></>
              : <span class="blank">{o.name}</span>;
            return <li key={i} data-testid="card">{talk ? <button type="button" onClick={() => game.open(talk)}>{inside}</button> : <div>{inside}</div>}</li>;
          })}
        </ul>
        {!(ends.first && ends.last) && <div class="flips">{arrow(-1, ends.first)}{arrow(1, ends.last)}</div>}
      </>}
    </Panel>
  );
}
