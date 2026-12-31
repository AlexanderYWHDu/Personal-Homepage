// Films: a screen, what the film is about as its subtitles, in both languages, and a ticket for every film.
import type { Text } from '../content/types.ts';
import { HTML_LANG, otherLang, word, type View } from './Document.tsx';
import { FactList, Links, Mine, Pick } from './parts.tsx';
import type { Look } from './Room.tsx';
import { byline, lead } from './rooms.ts';

/** All the lines, for reading; the script takes the subtitles from here. */
function Script({ view: v, lines }: { view: View; lines: Text[] }) {
  const other = otherLang(v.lang);
  return (
    <details class="script" data-script open><summary>{word(v, 'everything')}</summary>
      <ol>{lines.map((l, i) => <li key={i}><span class="first">{l[v.lang]}</span><span class="second" lang={HTML_LANG[other]}>{l[other]}</span></li>)}</ol>
    </details>
  );
}

export const screeningRoom: Look = {
  after: true,
  picker: ({ view: v, works }) => (
    <ul class="tickets" data-showing={word(v, 'showing')} data-upnext={word(v, 'upNext')}>
      {works.map((w, i) => <li key={w.id} class="ticket"><Pick work={w} first={i === 0}><small data-state>{i < 2 ? word(v, i ? 'upNext' : 'showing') : ''}</small><b>{w.title[v.lang]}</b>{w.year && <small>{w.year}</small>}</Pick></li>)}
    </ul>
  ),
  detail: ({ view: v, work: w }) => (
    <>
      <div class="screen" data-screen>
        <div class="film">
          {w.image && <img src={`${v.root}covers/${w.image}`} alt="" loading="lazy" />}
          <div><h2 tabIndex={-1}>{w.title[v.lang]}</h2><p class="by">{byline(w, v.lang)}</p></div>
        </div>
        {!!w.about?.length && <><p class="now" data-now aria-live="polite" hidden /><button type="button" data-next data-again={word(v, 'again')} hidden>{word(v, 'nextLine')}</button></>}
      </div>
      <div class="under"><p>{lead(w, v.lang)}</p><Links view={v} work={w} /></div>
      {!!w.about?.length && <Script view={v} lines={w.about} />}
      {(w.facts?.length || w.mine) && <div class="credits-roll"><FactList view={v} work={w} /><Mine view={v} work={w} /></div>}
    </>
  ),
};
