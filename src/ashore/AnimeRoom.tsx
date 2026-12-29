// The anime room: a pile of tapes, the television one of them is in, and who sits beside it.
import { word, type View } from './Document.tsx';
import { Belonging, Links, lot, Passage, Pick } from './parts.tsx';
import type { Look } from './Room.tsx';
import { byline, paperOf, passages } from './rooms.ts';

const DOLL = 'kotori';

function Doll({ view: v }: { view: View }) {
  const doll = v.site.items.find((o) => o.id === DOLL);
  return doll ? <details class="doll"><summary><Belonging view={v} id={DOLL} /><b>{doll.name[v.lang]}</b></summary><p>{doll.memory[v.lang]}</p></details> : null;
}

export const animeRoom: Look = {
  picker: ({ view: v, works }) => (
    <ul class="tapes">
      {works.map((w, i) => <li key={w.id}><Pick work={w} first={i === 0}><span class="tape" style={{ rotate: `${(lot(w.id) % 5) * 0.35 - 0.7}deg`, '--stripe': paperOf(v.site, w).paper }}><b>{w.title[v.lang]}</b></span></Pick></li>)}
    </ul>
  ),
  detail: ({ view: v, work: w }) => {
    const by = byline(w, v.lang), { paper, ink } = paperOf(v.site, w);
    return (
      <div class="tv"><div class="tube">
        <div class="title-card" style={{ background: paper, color: ink }}><h2 tabIndex={-1}>{w.title[v.lang]}</h2></div>
        <div class="credits">{w.image && <img class="cover anime" src={`${v.root}covers/${w.image}`} alt="" loading="lazy" />}<div>{by && <p class="by">{by}</p>}<p>{w.note[v.lang]}</p><Links view={v} work={w} /></div></div>
        <section class="next-time"><h3>{word(v, 'nextTime')}</h3>{v.lang === 'zh' && <span class="lettering" lang="en" aria-hidden="true">NEXT TIME</span>}<Passage view={v} lines={passages(v.site, w).flat()} /></section>
      </div></div>
    );
  },
  beside: Doll,
};
