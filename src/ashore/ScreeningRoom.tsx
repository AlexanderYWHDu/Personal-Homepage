// The screening room: a screen, what is said about the film as its subtitles, in both languages, and a ticket for every film.
import type { Line } from '../content/types.ts';
import { speaker } from '../ui/names.ts';
import { HTML_LANG, otherLang, word, type View } from './Document.tsx';
import { Links, Pick } from './parts.tsx';
import type { Look } from './Room.tsx';
import { byline, passages } from './rooms.ts';

/** All the lines, for reading; the script takes the subtitles from here. */
function Script({ view: v, lines }: { view: View; lines: Line[] }) {
  const other = otherLang(v.lang);
  return (
    <details class="script" data-script open><summary>{word(v, 'script')}</summary>
      <ol>{lines.map((l, i) => {
        const s = speaker(v.site, l.who, v.lang);
        return <li key={i} class={s.kind}>{s.name && <><b>{s.name[v.lang]}</b>{' '}</>}<span class="first">{l[v.lang]}</span><span class="second" lang={HTML_LANG[other]}>{l[other]}</span></li>;
      })}</ol>
    </details>
  );
}

export const screeningRoom: Look = {
  after: true,
  picker: ({ view: v, works }) => (
    <ul class="tickets" data-showing={word(v, 'now')} data-upnext={word(v, 'next')}>
      {works.map((w, i) => <li key={w.id} class="ticket"><Pick work={w} first={i === 0}><small data-state>{i < 2 ? word(v, i ? 'next' : 'now') : ''}</small><b>{w.title[v.lang]}</b>{w.year && <small>{w.year}</small>}</Pick></li>)}
      <li class="ticket blank"><span><small>{word(v, 'tba')}</small><b>{word(v, 'tbaNote')}</b></span></li>
    </ul>
  ),
  detail: ({ view: v, work: w }) => (
    <>
      <div class="screen" data-screen>
        <div class="film">
          {w.image && <img src={`${v.root}covers/${w.image}`} alt="" loading="lazy" />}
          <div><h2 tabIndex={-1}>{w.title[v.lang]}</h2><p class="by">{byline(w, v.lang)}</p></div>
        </div>
        <p class="now" data-now aria-live="polite" hidden />
        <button type="button" data-next data-again={word(v, 'again')} hidden>{word(v, 'nextLine')}</button>
      </div>
      <div class="under"><p>{w.note[v.lang]}</p><Links view={v} work={w} /></div>
      <Script view={v} lines={passages(v.site, w).flat()} />
    </>
  ),
};
