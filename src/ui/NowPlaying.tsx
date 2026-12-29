import type { Game } from '../game.ts';
import { say } from './names.ts';

/** What is still playing once the computer's window is closed. Never takes the focus. */
export function NowPlaying({ game }: { game: Game }) {
  const lang = game.lang.value, now = game.track.value, name = now?.on && game.panel.value === null ? game.content.tracks.find((o) => o.id === now.id)?.title[lang] : undefined;
  const stop = () => { game.silence(); document.querySelector<HTMLElement>('.near button')?.focus(); };   // the button goes away with the music
  return (
    <div class="playing" data-testid="playing" role="status">
      {name !== undefined && <p><span>{say(game.content, 'trackNow', lang)}<b>{name}</b></span><button type="button" onClick={stop}>{say(game.content, 'trackStop', lang)}</button></p>}
    </div>
  );
}
