// What the rooms' pages are put together from, however a room shows its things.
import type { ComponentChildren } from 'preact';
import type { SiteItem, SiteWork, Text, Track, Work } from '../content/types.ts';
import { say } from '../ui/names.ts';
import { link, word, type View } from './Document.tsx';
import { byline, clearer, lead, maker, paperOf } from './rooms.ts';

/** A number that is always the same for the same thing, for what should look put there by hand. */
export const lot = (id: string): number => [...id].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7);

/** A few sentences, run on as one paragraph. */
export function Sentences({ view: v, list }: { view: View; list?: Text[] | undefined }) {
  return list?.length ? <p class="said">{list.map((o) => o[v.lang]).join(v.lang === 'zh' ? '' : ' ')}</p> : null;
}

/** Length, first published, and so on. */
export function FactList({ view: v, work: w }: { view: View; work: SiteWork }) {
  return w.facts?.length ? <dl class="facts">{w.facts.map((o) => <div key={o.label.zh}><dt>{o.label[v.lang]}</dt><dd>{o.text[v.lang]}</dd></div>)}</dl> : null;
}

/** What the owner has to say about it themselves. */
export function Mine({ view: v, work: w }: { view: View; work: SiteWork }) {
  return w.mine ? <p class="mine"><b>{word(v, 'mine')}</b> {w.mine[v.lang]}</p> : null;
}

/** The real cover, whole; a sheet of the game's own coloured paper until there is one. */
export function Cover({ view: v, work: w }: { view: View; work: Work }) {
  if (w.image) return <img class={`cover ${w.kind}`} src={`${v.root}covers/${w.image}`} alt={w.title[v.lang]} loading="lazy" />;
  const { paper, ink } = paperOf(v.site, w);
  return <span class={`cover plain ${w.kind}`} style={{ background: paper, color: ink, '--small': clearer({ paper, ink }) }} aria-hidden="true"><b lang="en">{w.title.en}</b><small lang="en">{maker(w, 'en')}</small></span>;
}

/** The picture of one of the owner's own things, if it is (still) among them. */
export function Belonging({ view: v, id }: { view: View; id: string }) {
  const item = v.site.items.find((o) => o.id === id);
  return item ? <img class="belonging" src={`${v.root}ashore/img/item-${id}.webp`} width="480" height="600" alt={item.name[v.lang]} loading="lazy" /> : null;
}

/** The thing on the shelves that one of the owner's own things belongs to. */
const BELONGS: Partial<Record<string, string>> = { kotori: 'rewrite', 'ros-car': 'learning-ros2' };

/** What one of the owner's things is, in a line, with the way to what it belongs to. */
export function Says({ view: v, item }: { view: View; item: SiteItem }) {
  const says = (item.plain ?? item.name)[v.lang], to = v.site.works.find((w) => w.id === BELONGS[item.id]);
  return <>{to ? <a href={link(v, { kind: 'room', id: to.room }, to.id)}>{says}</a> : says}</>;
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

/** Title, maker, the one line, links. */
export function Heading({ view: v, work: w }: { view: View; work: SiteWork }) {
  const by = byline(w, v.lang);
  return (
    <>
      <h2 tabIndex={-1}>{w.title[v.lang]}</h2>
      {by && <p class="by">{by}</p>}
      <p class="note">{lead(w, v.lang)}</p>
      <Links view={v} work={w} />
    </>
  );
}

export function Abstract({ view: v, work: w }: { view: View; work: Work }) {
  return w.abstract ? <p class="abstract"><b>{word(v, 'abstract')}</b> {w.abstract[v.lang]}</p> : null;
}

/** Everything there is about a thing, one after the other. */
export function About({ view: v, work: w }: { view: View; work: SiteWork }) {
  return (
    <>
      <Heading view={v} work={w} />
      <Abstract view={v} work={w} />
      {[w.about, w.how, w.state].map((list, i) => <Sentences key={i} view={v} list={list} />)}
      <FactList view={v} work={w} />
      <Mine view={v} work={w} />
    </>
  );
}

/** One of the things to pick from; `first` is the one that shows to begin with. */
export function Pick({ work: w, first, children }: { work: Work; first: boolean; children: ComponentChildren }) {
  return <a href={`#${w.id}`} data-pick={w.id} {...(first ? { 'aria-current': 'true' as const } : {})}>{children}</a>;
}

/** Everything the script has to say is written here, so that it needs no wording of its own. */
export function Tracks({ view: v, tracks }: { view: View; tracks: Track[] }) {
  const t = (key: string) => say(v.site, key, v.lang);
  return (
    <ul class="tracks" data-tracks data-play={t('trackPlay')} data-pause={t('trackPause')} data-loading={t('trackLoading')} data-failed={t('trackFailed')} data-span={t('trackSpan')}>
      {tracks.map((o) => {
        const src = `${v.root}songs/${o.file}`;
        return (
          <li key={o.id} id={o.id} data-track={o.id} data-src={src}>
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
