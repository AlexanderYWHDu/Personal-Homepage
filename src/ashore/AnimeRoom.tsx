// Anime: a pile of tapes, the television one of them is in, and who sits beside it.
import { word, type View } from './Document.tsx';
import { Belonging, FactList, Links, lot, Mine, Pick, Says, Sentences } from './parts.tsx';
import type { Look } from './Room.tsx';
import { byline, lead, paperOf } from './rooms.ts';

const DOLL = 'kotori';

function Doll({ view: v }: { view: View }) {
  const doll = v.site.items.find((o) => o.id === DOLL);
  return doll ? <figure class="doll" id={DOLL}><Belonging view={v} id={DOLL} /><figcaption><Says view={v} item={doll} /></figcaption></figure> : null;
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
        <div class="credits">{w.image && <img class="cover anime" src={`${v.root}covers/${w.image}`} alt="" loading="lazy" />}<div>{by && <p class="by">{by}</p>}<p>{lead(w, v.lang)}</p><Links view={v} work={w} /></div></div>
        {!!w.about?.length && <section class="synopsis"><h3>{word(v, 'synopsis')}</h3><Sentences view={v} list={w.about} /></section>}
        <FactList view={v} work={w} /><Mine view={v} work={w} />
      </div></div>
    );
  },
  beside: Doll,
};
