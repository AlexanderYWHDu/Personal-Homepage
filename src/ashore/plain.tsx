// How things are shown in a room that has no way of its own.
import type { SiteWork } from '../content/types.ts';
import { word } from './Document.tsx';
import { About, Cover, Pick } from './parts.tsx';
import type { Look } from './Room.tsx';
import { byline } from './rooms.ts';

export const plain: Look = {
  picker: ({ view: v, works }) => {
    const hung = works.filter((w) => w.featured), rest = works.filter((w) => !w.featured);
    const list = (some: SiteWork[]) => <ul>{some.map((w) => <li key={w.id}><Pick work={w} first={w === works[0]}><b>{w.title[v.lang]}</b><small>{byline(w, v.lang)}</small></Pick></li>)}</ul>;
    return <>{hung.length > 0 && rest.length > 0 && <h2>{word(v, 'onWall')}</h2>}{hung.length > 0 && list(hung)}{rest.length > 0 && <><h2>{word(v, 'others')}</h2>{list(rest)}</>}</>;
  },
  detail: ({ view: v, work: w }) => <><Cover view={v} work={w} /><div class="sheet"><About view={v} work={w} /></div></>,
};
