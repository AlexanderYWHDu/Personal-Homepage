// The front page: the island, cut open down the middle. Every room is a door to its own page.
import { link, HTML_LANG, otherLang, word, type View } from './Document.tsx';
import type { Article } from './articles.ts';
import { Tracks } from './parts.tsx';
import { count, type RoomInfo } from './rooms.ts';

const LATEST = 3;

function Cell({ view: v, room: r }: { view: View; room: RoomInfo }) {
  const { id, name, key } = r.place;
  return (
    <li>
      <a class="cell" data-room={id} href={link(v, { kind: 'room', id })} aria-describedby={`says-${id}`}>
        <img src={`${v.root}ashore/img/${id}-small.webp`} width="640" height="420" alt="" />
        <span class="plate"><b>{name[v.lang]}</b> <small>{count(r, v.lang, v.site)}</small><i class="lamp" data-key={key} hidden><span class="hush">{word(v, 'lit')}</span></i></span>
        <span class="says" id={`says-${id}`} aria-hidden="true"><b>{r.keeper.name[v.lang]}</b> {r.hello[v.lang]}</span>
      </a>
    </li>
  );
}

export function HomePage({ view: v, rooms, articles }: { view: View; rooms: RoomInfo[]; articles: Article[] }) {
  const { site, lang } = v, other = otherLang(lang), latest = articles.filter((o) => o.kind !== 'paper').slice(0, LATEST), row = (level: string) => rooms.filter((r) => r.place.level === level).map((r) => <Cell key={r.place.id} view={v} room={r} />);
  return (
    <main id="main" class="island">
      <img class="sky" src={`${v.root}ashore/img/sky.webp`} alt="" />
      <header class="sign">
        <h1>{word(v, 'title')} <small lang={HTML_LANG[other]}>{site.copy.title![other]}</small></h1>
        <p><b>{site.me.name}</b> {word(v, 'tagline')}</p>
      </header>
      <nav aria-label={word(v, 'rooms')}>
        <ul class="row above">{row('ground')}</ul>
        <div class="below"><img class="sea" src={`${v.root}ashore/img/sea.webp`} alt="" /><ul class="row">{row('below')}</ul></div>
      </nav>
      <div class="foot">
        <section data-drifted><h2>{word(v, 'drifted')}</h2>
          {latest.length ? <ul>{latest.map((o) => <li key={o.id}><a href={link(v, { kind: 'article', id: o.id })}>{o.title[lang]}</a></li>)}</ul> : <p>{word(v, 'empty')}</p>}
          {articles.length > 0 && <p><a href={link(v, { kind: 'writing' })}>{word(v, 'allWriting')}</a></p>}
        </section>
        <section data-leaves><h2>{word(v, 'leaf')}</h2>
          {rooms.flatMap((r) => r.works).map((w, i) => <p key={w.id} data-leaf hidden={i > 0}><a href={link(v, { kind: 'room', id: w.room }, w.id)}>{w.title[lang]}</a> {w.note[lang]}</p>)}
        </section>
        {site.tracks.length > 0 && <section><h2>{word(v, 'computer')}</h2><Tracks view={v} tracks={site.tracks} one /></section>}
      </div>
    </main>
  );
}
