// Essays: papers in frames, and the one that was taken down.
import { Abstract, FactList, Heading, Mine, Pick, Sentences } from './parts.tsx';
import type { Look } from './Room.tsx';
import { byline, paperOf } from './rooms.ts';

export const contemplation: Look = {
  picker: ({ view: v, works }) => (
    <ul class="frames">
      {works.map((w, i) => { const { paper, ink } = paperOf(v.site, w); return <li key={w.id}><Pick work={w} first={i === 0}><span class="frame"><span class="page" style={{ background: paper, color: ink }}><b>{w.title[v.lang]}</b><small>{byline(w, v.lang)}</small></span></span></Pick></li>; })}
    </ul>
  ),
  detail: ({ view: v, work: w }) => (
    <div class="sheet thesis">
      {w.image && <img class="cover paper" src={`${v.root}covers/${w.image}`} alt="" loading="lazy" />}
      <Heading view={v} work={w} /><Abstract view={v} work={w} /><Sentences view={v} list={w.about} /><FactList view={v} work={w} /><Mine view={v} work={w} />
    </div>
  ),
};
