// The arcade: a screen to select a game on, and then the game: what is said about it, a line at a time in a box.
import type { Work } from '../content/types.ts';
import { speaker } from '../ui/names.ts';
import { word } from './Document.tsx';
import { Cover, Facts, Pick } from './parts.tsx';
import type { Look } from './Room.tsx';
import { maker, passages } from './rooms.ts';

const READING_WALL = 'novels';
const halves = (works: Work[]) => [['toRead', works.filter((w) => w.wall === READING_WALL)], ['toPlay', works.filter((w) => w.wall !== READING_WALL)]] as const;

export const arcade: Look = {
  sort: (works) => halves(works).flatMap(([, some]) => some),
  picker: ({ view: v, works }) => (
    <>
      <p class="select" lang="en" aria-hidden="true">SELECT GAME</p>
      {halves(works).map(([key, some]) => some.length > 0 && (
        <section key={key}><h2>{word(v, key)}</h2>
          <ul class="games">{some.map((w) => (
            <li key={w.id}><Pick work={w} first={w === works[0]}>
              <span class="no" aria-hidden="true">{works.indexOf(w) + 1}</span><b>{w.title[v.lang]}</b> <span class="who">{maker(w, v.lang)}</span> <span class="year">{w.year}</span> <span class="note">{w.note[v.lang]}</span>
            </Pick></li>
          ))}</ul>
        </section>
      ))}
      <p class="keys"><span><kbd>↑↓</kbd> {word(v, 'keysPick')}</span> <span><kbd>ENTER</kbd> {word(v, 'keysOpen')}</span></p>
    </>
  ),
  detail: ({ view: v, work: w }) => (
    <div class="game">
      <button type="button" class="other-game" data-back hidden>{word(v, 'backToList')} <kbd aria-hidden="true">ESC</kbd></button>
      <Cover view={v} work={w} />
      <div class="about"><Facts view={v} work={w} /></div>
      <div class="box">
        <div data-screen><p class="now" data-now aria-live="polite" hidden /><button type="button" data-next data-again={word(v, 'again')} hidden>{word(v, 'nextLine')}</button></div>
        <details class="script" data-script open><summary>{word(v, 'everything')}</summary>
          <ol>{passages(v.site, w).flat().map((l, i) => { const s = speaker(v.site, l.who, v.lang); return <li key={i} class={s.kind}>{s.name && <><b>{s.name[v.lang]}</b>{' '}</>}<span class="first">{l[v.lang]}</span></li>; })}</ol>
        </details>
      </div>
    </div>
  ),
};
