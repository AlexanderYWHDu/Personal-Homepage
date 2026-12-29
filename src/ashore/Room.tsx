// A room's page: what its keeper says, what there is to pick from, the one that was picked, and the ways on.
// All the things are in the page from the start, one under the other; the script then shows one at a time.
import type { ComponentChildren, VNode } from 'preact';
import type { Line, Track, Work } from '../content/types.ts';
import { say, speaker } from '../ui/names.ts';
import { link, word, type View } from './Document.tsx';
import { byline, maker, paperOf, passages, type RoomInfo } from './rooms.ts';

/** How a room shows its things. The picker has to hold one `data-pick` link for each of them. */
export interface Look { picker(p: { view: View; works: Work[] }): VNode; detail(p: { view: View; work: Work }): VNode }

export function Passage({ view: v, lines }: { view: View; lines: Line[] }) {
  return <>{lines.map((l, i) => {
    const s = speaker(v.site, l.who, v.lang);
    return <p key={i} class={`line ${s.kind}`}>{s.name && <><b>{s.name[v.lang]}</b>{' '}</>}{l[v.lang]}</p>;
  })}</>;
}

/** The real cover, whole; a sheet of the game's own coloured paper until there is one. */
export function Cover({ view: v, work: w }: { view: View; work: Work }) {
  if (w.image) return <img class={`cover ${w.kind}`} src={`${v.root}covers/${w.image}`} alt={w.title[v.lang]} loading="lazy" />;
  const { paper, ink } = paperOf(v.site, w);
  return <span class={`cover plain ${w.kind}`} style={{ background: paper, color: ink }} aria-hidden="true"><b lang="en">{w.title.en}</b><small>{maker(w, 'en')}</small></span>;
}

/** Where else it can be found, and the whole of it if it is here to read. */
export function Links({ view: v, work: w }: { view: View; work: Work }) {
  if (!w.links.length && !w.text) return null;
  return (
    <p class="links">
      {w.text && <a href={link(v, { kind: 'article', id: w.id })}>{word(v, 'readAll')}</a>}
      {w.links.map((o) => <a key={o.url} href={o.url} target="_blank" rel="noopener">{o.name}<span aria-hidden="true"> ↗</span></a>)}
    </p>
  );
}

/** Title, maker, note, links, and what is said about it. */
export function About({ view: v, work: w }: { view: View; work: Work }) {
  const by = byline(w, v.lang);
  return (
    <>
      <h2 tabIndex={-1}>{w.title[v.lang]}</h2>
      {by && <p class="by">{by}</p>}
      <p class="note">{w.note[v.lang]}</p>
      <Links view={v} work={w} />
      {w.abstract && <p class="abstract"><b>{word(v, 'abstract')}</b> {w.abstract[v.lang]}</p>}
      {passages(v.site, w).map((lines, i) => <div key={i} class="passage"><Passage view={v} lines={lines} /></div>)}
    </>
  );
}

const plain: Look = {
  picker: ({ view: v, works }) => {
    const hung = works.filter((w) => w.featured), rest = works.filter((w) => !w.featured);
    const list = (some: Work[]) => <ul>{some.map((w) => <li key={w.id}><Pick work={w} first={w === works[0]}><b>{w.title[v.lang]}</b><small>{byline(w, v.lang)}</small></Pick></li>)}</ul>;
    return <>{hung.length > 0 && rest.length > 0 && <h2>{word(v, 'onWall')}</h2>}{hung.length > 0 && list(hung)}{rest.length > 0 && <><h2>{word(v, 'others')}</h2>{list(rest)}</>}</>;
  },
  detail: ({ view: v, work: w }) => <><Cover view={v} work={w} /><div class="sheet"><About view={v} work={w} /></div></>,
};

export function Pick({ work: w, first, children }: { work: Work; first: boolean; children: ComponentChildren }) {
  return <a href={`#${w.id}`} data-pick={w.id} {...(first ? { 'aria-current': 'true' as const } : {})}>{children}</a>;
}

/** Room id → its own way of showing things; the others share the plain one. */
export const LOOKS: Partial<Record<string, Look>> = {};

/** Everything the script has to say is written here, so that it needs no wording of its own. */
export function Tracks({ view: v, tracks, one = false }: { view: View; tracks: Track[]; /** only the first is showing */ one?: boolean }) {
  const t = (key: string) => say(v.site, key, v.lang);
  return (
    <ul class="tracks" data-tracks data-play={t('trackPlay')} data-pause={t('trackPause')} data-loading={t('trackLoading')} data-failed={t('trackFailed')} data-span={t('trackSpan')}>
      {tracks.map((o, i) => {
        const src = `${v.root}songs/${o.file}`;
        return (
          <li key={o.id} data-track={o.id} data-src={src} hidden={one && i > 0}>
            <button type="button" aria-label={`${t('trackPlay')} ${o.title[v.lang]}`}><svg viewBox="0 0 20 20" aria-hidden="true"><path class="go" d="M5 2.5v15L17 10z" /><path class="halt" d="M4 3h4v14H4zM12 3h4v14h-4z" /></svg></button>
            <b>{o.title[v.lang]}</b>{o.length && <small>{o.length}</small>}
            <div class="far" hidden><input type="range" min="0" max="1" step="1" value="0" aria-label={`${o.title[v.lang]} ${t('trackAt')}`} /><span aria-hidden="true">0:00</span></div>
            <p role="status" />
            <noscript><audio controls preload="none" src={src} /></noscript>
          </li>
        );
      })}
    </ul>
  );
}

export function RoomPage({ view: v, room: r, all }: { view: View; room: RoomInfo; all: RoomInfo[] }) {
  const { id } = r.place, look = LOOKS[id] ?? plain, at = all.findIndex((o) => o.place.id === id), next = (by: number) => all[(at + by + all.length) % all.length]!;
  const Picker = look.picker, Detail = look.detail;
  return (
    <main id="main">
      <img class="back" src={`${v.root}ashore/img/${id}.webp`} alt="" />
      <header class="hello"><h1>{r.place.name[v.lang]}</h1><p><b>{r.keeper.name[v.lang]}</b> {r.hello[v.lang]}</p></header>
      {r.works.length > 0 && (
        <div class="desk">
          <nav class="picker" data-picker aria-label={word(v, 'pick')}><Picker view={v} works={r.works} /></nav>
          <div class="details">{r.works.map((w, i) => <article key={w.id} id={w.id} data-work={w.id} class={i ? 'work' : 'work on'}><Detail view={v} work={w} /></article>)}</div>
        </div>
      )}
      {r.tracks.length > 0 && <div class="sheet alone"><Tracks view={v} tracks={r.tracks} /></div>}
      {!r.works.length && !r.tracks.length && <p class="sheet alone">{word(v, 'empty')}</p>}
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
