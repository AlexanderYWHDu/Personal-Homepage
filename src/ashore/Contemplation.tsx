// The contemplation room: papers in frames, the one that was taken down, and a chest of three drawers.
import type { ComponentChildren } from 'preact';
import { say } from '../ui/names.ts';
import { link, word, type View } from './Document.tsx';
import { Abstract, Facts, Passage, Pick } from './parts.tsx';
import type { Look } from './Room.tsx';
import { byline, paperOf, passages, type RoomInfo } from './rooms.ts';

function Drawers({ view: v, room: r }: { view: View; room: RoomInfo }) {
  /** The labels are the island's own, where they stand in quotation marks. */
  const drawer = (name: string, inside: ComponentChildren) => <details class={`drawer ${name}`}><summary><b>{say(v.site, `contemplation:${name}`, v.lang).replace(/[“”]/g, '')}</b></summary><div class="inside">{inside}</div></details>;
  return (
    <section class="chest" aria-label={word(v, 'drawers')}>
      {drawer('answered', <p>{word(v, 'answeredEmpty')}</p>)}
      {drawer('unanswered', r.thoughts.length ? <ul>{r.thoughts.map((o) => <li key={o.id}><a href={link(v, { kind: 'article', id: o.id })}>{o.title[v.lang]}</a></li>)}</ul> : <p>{word(v, 'empty')}</p>)}
      {drawer('unasked', <p>{word(v, 'stuck')}</p>)}
    </section>
  );
}

export const contemplation: Look = {
  picker: ({ view: v, works }) => (
    <ul class="frames">
      {works.map((w, i) => { const { paper, ink } = paperOf(v.site, w); return <li key={w.id}><Pick work={w} first={i === 0}><span class="frame"><span class="page" style={{ background: paper, color: ink }}><b>{w.title[v.lang]}</b><small>{byline(w, v.lang)}</small></span></span></Pick></li>; })}
    </ul>
  ),
  detail: ({ view: v, work: w }) => {
    // Without a talk of its own a paper says its note, which stands under the title already
    const remarks = passages(v.site, w).map((lines) => lines.filter((l) => l[v.lang] !== w.note[v.lang])).filter((lines) => lines.length);
    return <div class="sheet thesis">
      <div>{w.image && <img class="cover paper" src={`${v.root}covers/${w.image}`} alt="" loading="lazy" />}<Facts view={v} work={w} /><Abstract view={v} work={w} /></div>
      {remarks.length > 0 && <div class="remarks">{remarks.map((lines, i) => <Passage key={i} view={v} lines={lines} />)}</div>}
    </div>;
  },
  beside: Drawers,
};
