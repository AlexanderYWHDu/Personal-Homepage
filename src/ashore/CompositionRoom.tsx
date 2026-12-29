// The composition room: the old computer with the tracks on it, and Rest beside it, who keeps time while one plays.
import { say } from '../ui/names.ts';
import { Tracks } from './parts.tsx';
import { plain } from './plain.tsx';
import type { Look } from './Room.tsx';

export const compositionRoom: Look = {
  ...plain,          // for any works that may be put in here
  tracks: ({ view: v, tracks }) => (
    <section class="window" aria-labelledby="window-name">
      <h2 id="window-name">{say(v.site, 'tracks', v.lang)}</h2>
      <div class="inside"><Tracks view={v} tracks={tracks} /></div>
    </section>
  ),
  beside: ({ view: v, room: r }) => <div class="rest-frame"><div class="rest" role="img" aria-label={r.keeper.name[v.lang]} /></div>,
};
