import { useLayoutEffect, useRef } from 'preact/hooks';
import { atEnd, options } from '../dialogue/engine.ts';
import type { Game } from '../game.ts';

/** Space and Enter go on, digits choose, arrows turn. A focused button or link keeps its own keys. */
export function useKeys(game: Game, turn?: (dir: -1 | 1) => void): void {
  const latest = useRef(turn);
  latest.current = turn;
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || game.panel.value) return;
      const s = game.session.value;
      if (e.key === 'ArrowLeft') latest.current?.(-1);
      else if (e.key === 'ArrowRight') latest.current?.(1);
      else if (/^[1-9]$/.test(e.key)) {
        const o = s && atEnd(game.content, s) ? options(game.content, game.progress.value, s)[Number(e.key) - 1] : undefined;
        if (o) game.choose(o.index);
      } else if ((e.key === ' ' || e.key === 'Enter') && !(e.target as Element).closest?.('button, a')) {
        e.preventDefault(); game.next();
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [game]);
}
