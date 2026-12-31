// Books: spines on a shelf, and the one taken down lying open, with the library card still in the back of it.
import type { ComponentChildren } from 'preact';
import type { SiteWork } from '../content/types.ts';
import { word, type View } from './Document.tsx';
import { Cover, Heading, lot, Pick, Sentences } from './parts.tsx';
import type { Look } from './Room.tsx';
import { paperOf } from './rooms.ts';

/** Thick or thin, tall or short: the same book is always the same size. */
function size(id: string): { width: string; height: string } {
  const n = lot(id);
  return { width: `${42 + (n % 17)}px`, height: `${76 + (n % 7) * 3}%` };
}

/** What is known about it, a line for each; no card where there is nothing to put on it. */
function Card({ view: v, work: w }: { view: View; work: SiteWork }) {
  const rows: [string, ComponentChildren][] = [
    ...(w.facts ?? []).map((o): [string, ComponentChildren] => [o.label[v.lang], o.text[v.lang]]),
    ...(w.about?.length ? [[word(v, 'subject'), <Sentences view={v} list={w.about} />] as [string, ComponentChildren]] : []),
    ...(w.mine ? [[word(v, 'mine'), w.mine[v.lang]] as [string, ComponentChildren]] : []),
  ];
  return rows.length ? <table class="card"><caption>{word(v, 'card')}</caption><tbody>{rows.map(([label, text]) => <tr key={label}><th scope="row">{label}</th><td>{text}</td></tr>)}</tbody></table> : null;
}

export const bookshop: Look = {
  picker: ({ view: v, works }) => (
    <ul class="shelves">
      {works.map((w, i) => { const { paper, ink } = paperOf(v.site, w); return <li key={w.id}><Pick work={w} first={i === 0}><span class="spine" style={{ background: paper, color: ink, ...size(w.id) }}><b>{w.title[v.lang]}</b></span></Pick></li>; })}
    </ul>
  ),
  detail: ({ view: v, work: w }) => (
    <div class="open-book">
      <div class="left"><Cover view={v} work={w} /></div>
      <div class="right"><Heading view={v} work={w} /><Card view={v} work={w} /></div>
    </div>
  ),
};
