import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Game } from '../game.ts';
import { home, takeFocus } from './keys.ts';
import { say } from './names.ts';

/** A modal sheet. The browser's own dialog keeps focus inside, closes on Esc and gives focus back. `bare` leaves out the close button; `wide` gives it more room; `page` is as wide as a line of print is comfortable; `testid` is the panel's name in game.panel. */
export function Panel({ game, title, testid, bare, wide, page, children }: { game: Game; title: string; testid: string; bare?: boolean; wide?: boolean; page?: boolean; children: ComponentChildren }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => {
      d.close();
      takeFocus(home());                                           // what opened it may be gone by now
    };
  }, []);
  return (
    <dialog class={`panel${wide ? ' wide' : ''}${page ? ' page' : ''}`} data-testid={testid} ref={dialog} aria-label={title} onClose={() => { if (game.panel.value === testid) game.panel.value = null; }}
      onClick={(e) => { if (e.target === dialog.current) dialog.current!.close(); }}>
      <div class="sheet">
        <header><h2>{title}</h2>{!bare && <button type="button" onClick={() => dialog.current!.close()}>{say(game.content, 'close', game.lang.value)}</button>}</header>
        {children}
      </div>
    </dialog>
  );
}
