// The workshop: plans hung on clips, and the one that is unrolled, drawn on blue.
import { word } from './Document.tsx';
import { Belonging, Links, Passage, Pick } from './parts.tsx';
import type { Look } from './Room.tsx';
import { byline, paperOf, parts } from './rooms.ts';

/** What stands on the bench next to its plan. */
const MODELS: Partial<Record<string, string>> = { 'learning-ros2': 'ros-car' };

export const workshop: Look = {
  picker: ({ view: v, works }) => (
    <ul class="clips">
      {works.map((w, i) => { const { paper, ink, grid } = paperOf(v.site, w); return <li key={w.id}><Pick work={w} first={i === 0}><span class="plan" style={{ background: paper, color: ink, '--grid': grid ?? 'transparent' }}><b>{w.title[v.lang]}</b></span></Pick></li>; })}
    </ul>
  ),
  detail: ({ view: v, work: w }) => {
    const by = byline(w, v.lang), model = MODELS[w.id];
    return (
      <div class="blueprint">
        <h2 tabIndex={-1}>{w.title[v.lang]}</h2>
        <div class="block">
          {model && <Belonging view={v} id={model} />}
          <div>{by && <p class="by">{by}</p>}<p>{w.note[v.lang]}</p><Links view={v} work={w} /></div>
        </div>
        {/* A project may have a cover too, some day */}
        {w.image && <img class="cover project" src={`${v.root}covers/${w.image}`} alt="" loading="lazy" />}
        <div class="views">{parts(v.site, w).map((p) => <section key={p.name}><h3>{word(v, `part-${p.name}`)}</h3><Passage view={v} lines={p.lines} /></section>)}</div>
      </div>
    );
  },
};
