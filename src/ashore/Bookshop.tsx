// The bookshop: spines on a shelf, and the one taken down lying open, with the library card still in the back of it.
import type { Line, Work } from '../content/types.ts';
import { speaker } from '../ui/names.ts';
import { word, type View } from './Document.tsx';
import { Cover, Facts, Pick } from './parts.tsx';
import type { Look } from './Room.tsx';
import { paperOf, passages } from './rooms.ts';

/** Thick or thin, tall or short: the same book is always the same size. */
function size(id: string): { width: string; height: string } {
  const n = [...id].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7);
  return { width: `${42 + (n % 17)}px`, height: `${76 + (n % 7) * 3}%` };
}

/** Whoever speaks has borrowed it, and what they say is what they wrote. The rest is written straight across. */
function Card({ view: v, lines }: { view: View; lines: Line[] }) {
  return (
    <table class="card">
      <caption>{word(v, 'card')}</caption>
      <thead><tr><th scope="col">{word(v, 'borrower')}</th><th scope="col">{word(v, 'remark')}</th></tr></thead>
      <tbody>{lines.map((l, i) => {
        const s = speaker(v.site, l.who, v.lang);
        return <tr key={i}>{s.name ? <><th scope="row" class={s.kind}>{s.name[v.lang]}</th><td>{l[v.lang]}</td></> : <td colSpan={2}>{l[v.lang]}</td>}</tr>;
      })}</tbody>
    </table>
  );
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
      <div class="right"><Facts view={v} work={w} /><Card view={v} lines={passages(v.site, w).flat()} /></div>
    </div>
  ),
};
