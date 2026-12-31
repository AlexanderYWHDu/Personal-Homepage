// Records: sleeves leaning on each other, the chosen one in front with its record half out, and what is printed inside it.
import type { SiteWork } from '../content/types.ts';
import { word } from './Document.tsx';
import { About, Cover, Pick } from './parts.tsx';
import type { Look } from './Room.tsx';
import { maker, paperOf } from './rooms.ts';

export const recordShop: Look = {
  picker: ({ view: v, works }) => {
    const hung = works.filter((w) => w.featured), rest = works.filter((w) => !w.featured), both = hung.length > 0 && rest.length > 0;
    const strip = (w: SiteWork) => { const { paper, ink } = paperOf(v.site, w); return <Pick work={w} first={w === works[0]}><span class="strip" style={{ background: paper, color: ink }}><b>{w.title[v.lang]}</b> {maker(w, v.lang)}</span></Pick>; };
    return (
      <>
        {both && (
          <div class="tabs" role="tablist" aria-label={word(v, 'pick')}>
            {([['wall', 'onWall'], ['crate', 'crate']] as const).map(([id, key], i) => <button key={id} type="button" role="tab" id={`tab-${id}`} aria-controls={id} aria-selected={i === 0} tabIndex={i ? -1 : 0}>{word(v, key)}</button>)}
          </div>
        )}
        {hung.length > 0 && <div id="wall"><ul class="wall">{hung.map((w) => <li key={w.id}><Pick work={w} first={w === works[0]}><Cover view={v} work={w} />{!w.image && <span class="hush">{w.title[v.lang]}</span>}</Pick></li>)}</ul></div>}
        {rest.length > 0 && <><h2 class={both ? 'untabbed' : ''}>{word(v, 'crate')}</h2><div id="crate"><ul class="crate">{rest.map((w) => <li key={w.id}>{strip(w)}</li>)}</ul></div></>}
      </>
    );
  },
  detail: ({ view: v, work: w }) => (
    <>
      <div class="sleeve" style={{ '--label': paperOf(v.site, w).tint }}><span class="disc" aria-hidden="true" /><Cover view={v} work={w} /></div>
      <div class="sheet"><About view={v} work={w} /></div>
    </>
  ),
};
