import type { Player } from '../audio/player.ts';
import type { Track } from '../content/types.ts';
import type { Game } from '../game.ts';
import { say } from './names.ts';
import { Panel } from './Panel.tsx';

const clockTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** How far the track has got; the only part that is drawn again as it plays. */
function Progress({ game, player }: { game: Game; player: Player }) {
  const { at, length: exact } = player.clock.value, length = Math.round(exact), lang = game.lang.value, t = (key: string) => say(game.content, key, lang);
  if (!exact) return <p class="wait">{t('trackLoading')}</p>;
  return (
    <div class="bar">
      <input type="range" min={0} max={length} step={1} value={Math.min(Math.floor(at), length)} aria-label={t('trackAt')}
        aria-valuetext={t('trackSpan').replace('{at}', clockTime(at)).replace('{length}', clockTime(length))} onInput={(e) => player.seek(Number(e.currentTarget.value))} />
      <span aria-hidden="true">{clockTime(at)}</span>
    </div>
  );
}

function Row({ game, player, track: o }: { game: Game; player: Player; track: Track }) {
  const lang = game.lang.value, t = (key: string) => say(game.content, key, lang);
  const now = game.track.value?.id === o.id ? game.track.value : null, broken = game.failed.value === o.id;
  return (
    <li class={now ? 'on' : ''}>
      <button type="button" aria-label={`${t(now?.on ? 'trackPause' : 'trackPlay')} ${o.title[lang]}`} onClick={() => game.play(o.id)}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d={now?.on ? 'M4 3h4v14H4zM12 3h4v14h-4z' : 'M5 2.5v15L17 10z'} /></svg>
      </button>
      <b>{o.title[lang]}</b>
      {o.length && <small>{o.length}</small>}
      <div class="under">{now ? <Progress game={game} player={player} /> : broken && <p class="wait" role="alert">{t('trackFailed')}</p>}</div>
    </li>
  );
}

/** The old computer's one open window. Closing it leaves the music on. */
export function Tracks({ game, player }: { game: Game; player: Player }) {
  const { tracks } = game.content, t = (key: string) => say(game.content, key, game.lang.value);
  return (
    <Panel game={game} testid="tracks" title={t('composition-room:computer')}>
      <div class="window">
        <p class="top" aria-hidden="true"><span>{t('tracks')}</span><i /><i /><i /></p>
        {tracks.length === 0 ? <p class="hint">{t('cabinetEmpty')}</p> : <ul>{tracks.map((o) => <Row key={o.id} game={game} player={player} track={o} />)}</ul>}
      </div>
    </Panel>
  );
}
