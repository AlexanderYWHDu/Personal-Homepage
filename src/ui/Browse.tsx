import type { Work } from '../content/types.ts';
import type { Game } from '../game.ts';
import { workTitle, say } from './names.ts';
import { Panel } from './Panel.tsx';

/** Works kept in this room that are not on the wall. */
export const kept = (game: Game): Work[] => game.content.works.filter((w) => w.room === game.place.value && !w.featured);

export function Browse({ game }: { game: Game }) {
  const lang = game.lang.value;
  return (
    <Panel game={game} testid="browse" title={say(game.content, 'browse', lang)}>
      <ul class="works">
        {kept(game).map((w) => (
          <li key={w.id}>
            {`work:${w.id}` in game.content.talks
              ? <button type="button" onClick={() => game.open(`work:${w.id}`)}>{workTitle(w, lang)}</button>
              : <strong>{workTitle(w, lang)}</strong>}
            <span>{w.by?.[lang]}{w.year ? `, ${w.year}` : ''}</span>
            <p>{w.note[lang]}</p>
            {w.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener">{l.name}</a>)}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
