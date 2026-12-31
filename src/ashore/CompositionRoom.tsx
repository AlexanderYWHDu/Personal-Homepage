// My music: a window on an old computer with the tracks in it, and what they were made with.
import { word, type View } from './Document.tsx';
import { Belonging, Tracks } from './parts.tsx';
import { plain } from './plain.tsx';
import type { Look } from './Room.tsx';

const MADE_WITH = ['midi', 'headphones'];

function Instruments({ view: v }: { view: View }) {
  const there = v.site.items.filter((o) => MADE_WITH.includes(o.id));
  return there.length ? <div class="instruments">{there.map((o) => <figure key={o.id} id={o.id}><Belonging view={v} id={o.id} /><figcaption>{(o.plain ?? o.name)[v.lang]}</figcaption></figure>)}</div> : null;
}

export const compositionRoom: Look = {
  ...plain,          // for any works that may be put in here
  tracks: ({ view: v, tracks }) => (
    <section class="window" aria-labelledby="window-name">
      <h2 id="window-name">{word(v, 'tracks')}</h2>
      <div class="inside"><Tracks view={v} tracks={tracks} /></div>
    </section>
  ),
  beside: Instruments,
};
