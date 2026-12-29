// A room's page: what its keeper says, what there is to pick from, the one that was picked, and the ways on.
// All the things are in the page from the start, one under the other; the script then shows one at a time.
import type { VNode } from 'preact';
import type { Track, Work } from '../content/types.ts';
import { animeRoom } from './AnimeRoom.tsx';
import { arcade } from './Arcade.tsx';
import { bookshop } from './Bookshop.tsx';
import { link, word, type View } from './Document.tsx';
import { About, Cover, Pick, Tracks } from './parts.tsx';
import { contemplation } from './Contemplation.tsx';
import { recordShop } from './RecordShop.tsx';
import { byline, type RoomInfo } from './rooms.ts';
import { screeningRoom } from './ScreeningRoom.tsx';
import { workshop } from './Workshop.tsx';

/** How a room shows its things. The picker has to hold one `data-pick` link for each of them. */
export interface Look {
  picker(p: { view: View; works: Work[] }): VNode;
  detail(p: { view: View; work: Work }): VNode;
  /** the picker comes below what was picked */
  after?: true;
  /** another order than the wall first and then the rest */
  sort?(works: Work[]): Work[];
  /** what else is in the room, below the things themselves */
  beside?(p: { view: View; room: RoomInfo }): VNode | null;
  tracks?(p: { view: View; tracks: Track[] }): VNode;
}

const plain: Look = {
  picker: ({ view: v, works }) => {
    const hung = works.filter((w) => w.featured), rest = works.filter((w) => !w.featured);
    const list = (some: Work[]) => <ul>{some.map((w) => <li key={w.id}><Pick work={w} first={w === works[0]}><b>{w.title[v.lang]}</b><small>{byline(w, v.lang)}</small></Pick></li>)}</ul>;
    return <>{hung.length > 0 && rest.length > 0 && <h2>{word(v, 'onWall')}</h2>}{hung.length > 0 && list(hung)}{rest.length > 0 && <><h2>{word(v, 'others')}</h2>{list(rest)}</>}</>;
  },
  detail: ({ view: v, work: w }) => <><Cover view={v} work={w} /><div class="sheet"><About view={v} work={w} /></div></>,
};

/** Room id → its own way of showing things; the others share the plain one. */
export const LOOKS: Partial<Record<string, Look>> = { 'record-shop': recordShop, bookshop, 'screening-room': screeningRoom, workshop, arcade, contemplation, 'anime-room': animeRoom };

export function RoomPage({ view: v, room: r, all }: { view: View; room: RoomInfo; all: RoomInfo[] }) {
  const { id } = r.place, look = LOOKS[id] ?? plain, at = all.findIndex((o) => o.place.id === id), next = (by: number) => all[(at + by + all.length) % all.length]!;
  const Picker = look.picker, Detail = look.detail, Beside = look.beside, Player = look.tracks, works = look.sort?.(r.works) ?? r.works;
  const picker = <nav class="picker" data-picker aria-label={word(v, 'pick')}><Picker view={v} works={works} /></nav>;
  return (
    <main id="main">
      <img class="back" src={`${v.root}ashore/img/${id}.webp`} alt="" />
      <header class="hello"><h1>{r.place.name[v.lang]}</h1><p><b>{r.keeper.name[v.lang]}</b> {r.hello[v.lang]}</p></header>
      {r.works.length > 0 && (
        <div class="desk">
          {!look.after && picker}
          <div class="details">{works.map((w, i) => <article key={w.id} id={w.id} data-work={w.id} class={i ? 'work' : 'work on'}><Detail view={v} work={w} /></article>)}</div>
          {look.after && picker}
        </div>
      )}
      {r.tracks.length > 0 && (Player ? <Player view={v} tracks={r.tracks} /> : <div class="sheet alone"><Tracks view={v} tracks={r.tracks} /></div>)}
      {!r.works.length && !r.tracks.length && <p class="sheet alone">{word(v, 'empty')}</p>}
      {Beside && <Beside view={v} room={r} />}
      {r.shelf.length > 0 && (
        <section class="shelf"><h2>{word(v, 'also')}</h2>
          <ul>{r.shelf.map((o) => <li key={o.name.zh}>{o.image && <img src={`${v.root}shelves/${o.image}`} alt="" loading="lazy" />}{o.name[v.lang]}</li>)}</ul>
        </section>
      )}
      <footer class="ways">
        {r.related.length > 0 && (
          <section><h2>{word(v, 'related')}</h2>
            <ul>{r.related.map((o) => <li key={o.id}><a href={link(v, { kind: 'article', id: o.id })}>{o.title[v.lang]}</a></li>)}</ul>
          </section>
        )}
        <nav aria-label={word(v, 'neighbours')}>
          {([['prev-room', -1], ['next-room', 1]] as const).map(([key, by]) => <a key={key} href={link(v, { kind: 'room', id: next(by).place.id })}><small>{word(v, key)}</small> {next(by).place.name[v.lang]}</a>)}
        </nav>
      </footer>
    </main>
  );
}
