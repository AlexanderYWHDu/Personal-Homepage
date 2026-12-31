// Games: a screen to select one on, and then the game: what it is, a line at a time in a box.
import type { SiteWork } from '../content/types.ts';
import { word } from './Document.tsx';
import { Cover, FactList, Heading, Mine, Pick } from './parts.tsx';
import type { Look } from './Room.tsx';
import { lead, maker } from './rooms.ts';

const READING_WALL = 'novels';
const halves = (works: SiteWork[]) => [['novels', works.filter((w) => w.wall === READING_WALL)], ['otherGames', works.filter((w) => w.wall !== READING_WALL)]] as const;

export const arcade: Look = {
  sort: (works) => halves(works).flatMap(([, some]) => some),
  picker: ({ view: v, works }) => (
    <>
      <p class="select" lang="en" aria-hidden="true">SELECT GAME</p>
      {halves(works).map(([key, some]) => some.length > 0 && (
        <section key={key}><h2>{word(v, key)}</h2>
          <ul class="games">{some.map((w) => (
            <li key={w.id}><Pick work={w} first={w === works[0]}>
              <span class="no" aria-hidden="true">{works.indexOf(w) + 1}</span><b>{w.title[v.lang]}</b> <span class="who">{maker(w, v.lang)}</span> <span class="year">{w.year}</span> <span class="note">{lead(w, v.lang)}</span>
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
      <div class="about"><Heading view={v} work={w} /></div>
      {!!w.about?.length && <div class="box">
        <div data-screen><p class="now" data-now aria-live="polite" hidden /><button type="button" data-next data-again={word(v, 'again')} hidden>{word(v, 'nextLine')}</button></div>
        <details class="script" data-script open><summary>{word(v, 'everything')}</summary><ol>{w.about.map((l, i) => <li key={i}><span class="first">{l[v.lang]}</span></li>)}</ol></details>
      </div>}
      {(w.facts?.length || w.mine) && <div class="stats"><FactList view={v} work={w} /><Mine view={v} work={w} /></div>}
    </div>
  ),
};
