import type { Player } from '../audio/player.ts';
import type { Game } from '../game.ts';
import { say } from './names.ts';

/** What the computer is up to once its window is closed: reading a track, playing it, or unable to. Never takes the focus. */
export function NowPlaying({ game, player }: { game: Game; player: Player }) {
  const lang = game.lang.value, now = game.track.value, broken = game.failed.value, t = (key: string) => say(game.content, key, lang);
  const id = game.panel.value !== null ? null : now ? (now.on ? now.id : null) : broken, name = game.content.tracks.find((o) => o.id === id)?.title[lang];
  const stop = () => { game.silence(); document.querySelector<HTMLElement>('.near button')?.focus(); };   // the button goes away with the music
  return (
    <div class="playing" data-testid="playing" role="status">
      {name !== undefined && <p><span>{t(!now ? 'trackFailedNow' : player.clock.value.length ? 'trackNow' : 'trackLoadingNow')}<b>{name}</b></span><button type="button" onClick={stop}>{t(now ? 'trackStop' : 'trackOk')}</button></p>}
    </div>
  );
}
