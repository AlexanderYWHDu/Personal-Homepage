import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Game, Notice } from '../game.ts';
import { home, takeFocus } from './keys.ts';
import { say } from './names.ts';

const STAYS = 7000;

function Note({ game, note }: { game: Game; note: Notice }) {
  const { content: c } = game, lang = game.lang.value;
  const [over, setOver] = useState(false), [inside, setInside] = useState(false), held = over || inside;
  useEffect(() => {
    if (held) return;
    const timer = setTimeout(() => game.dropNotice(), STAYS);
    return () => clearTimeout(timer);
  }, [held]);
  const what = note.kind === 'door' ? undefined : note.kind === 'bottle' ? c.bottles.find((b) => b.id === note.id)?.title : c.items.find((o) => o.id === note.id)?.name;
  return (
    <div class="note" onPointerEnter={() => setOver(true)} onPointerLeave={() => setOver(false)} onFocusIn={() => setInside(true)} onFocusOut={() => setInside(false)}>
      <button type="button" onClick={() => game.openNotice()}>{say(c, `${note.kind}Came`, lang)}{what && <b>{what[lang]}</b>}</button>
      <button type="button" class="drop" aria-label={say(c, 'dropNotice', lang)} onClick={() => game.dropNotice()}><span aria-hidden="true">×</span></button>
    </div>
  );
}

/** One piece of news at a time, in the corner. Waits while a panel is open and never takes the focus. */
export function Toast({ game }: { game: Game }) {
  const note = game.notices.value[0], screen = game.screen.value;
  const free = game.panel.value === null && (screen === 'place' || screen === 'map');
  // Pressing one of its buttons takes the button away: the focus goes on to the next piece of news, or back to the room
  const root = useRef<HTMLDivElement>(null), pressed = useRef(false);
  useLayoutEffect(() => { if (pressed.current && game.panel.value === null) takeFocus(root.current!.querySelector('button') ?? home()); pressed.current = false; }, [note]);
  return <div class="toast" data-testid="toast" role="status" ref={root} onClickCapture={() => { pressed.current = true; }}>{note && free && <Note key={`${note.kind}:${note.id}`} game={game} note={note} />}</div>;
}
