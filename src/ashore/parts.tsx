// What the rooms' pages are put together from, however a room shows its things.
import type { ComponentChildren } from 'preact';
import type { Line, Track, Work } from '../content/types.ts';
import { say, speaker } from '../ui/names.ts';
import { link, word, type View } from './Document.tsx';
import { byline, maker, paperOf, passages } from './rooms.ts';

/** A number that is always the same for the same thing, for what should look put there by hand. */
export const lot = (id: string): number => [...id].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7);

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

/** The picture of one of the owner's own things, if it is (still) among them. */
export function Belonging({ view: v, id }: { view: View; id: string }) {
  const item = v.site.items.find((o) => o.id === id);
  return item ? <img class="belonging" src={`${v.root}ashore/img/item-${id}.webp`} width="480" height="600" alt={item.name[v.lang]} loading="lazy" /> : null;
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

/** Title, maker, note, links. */
export function Facts({ view: v, work: w }: { view: View; work: Work }) {
  const by = byline(w, v.lang);
  return (
    <>
      <h2 tabIndex={-1}>{w.title[v.lang]}</h2>
      {by && <p class="by">{by}</p>}
      <p class="note">{w.note[v.lang]}</p>
      <Links view={v} work={w} />
    </>
  );
}

export function Abstract({ view: v, work: w }: { view: View; work: Work }) {
  return w.abstract ? <p class="abstract"><b>{word(v, 'abstract')}</b> {w.abstract[v.lang]}</p> : null;
}

/** The facts, and what is said about it. */
export function About({ view: v, work: w }: { view: View; work: Work }) {
  return (
    <>
      <Facts view={v} work={w} />
      <Abstract view={v} work={w} />
      {passages(v.site, w).map((lines, i) => <div key={i} class="passage"><Passage view={v} lines={lines} /></div>)}
    </>
  );
}

/** One of the things to pick from; `first` is the one that shows to begin with. */
export function Pick({ work: w, first, children }: { work: Work; first: boolean; children: ComponentChildren }) {
  return <a href={`#${w.id}`} data-pick={w.id} {...(first ? { 'aria-current': 'true' as const } : {})}>{children}</a>;
}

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
