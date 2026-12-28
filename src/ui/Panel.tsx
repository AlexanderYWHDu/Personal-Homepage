import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Game } from '../game.ts';
import { say } from './names.ts';

/** A modal sheet. The browser's own dialog keeps focus inside, closes on Esc and gives focus back. */
export function Panel({ game, title, testid, children }: { game: Game; title: string; testid: string; children: ComponentChildren }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog class="panel" data-testid={testid} ref={dialog} aria-label={title} onClose={() => { game.panel.value = null; }}
      onClick={(e) => { if (e.target === dialog.current) dialog.current!.close(); }}>
      <div class="sheet">
        <header><h2>{title}</h2><button type="button" onClick={() => dialog.current!.close()}>{say(game.content, 'close', game.lang.value)}</button></header>
        {children}
      </div>
    </dialog>
  );
}
