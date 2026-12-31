// The front page: a desk with something on it for every section, and below it what is new.
import type { SiteWork } from '../content/types.ts';
import type { Spot } from '../desk/scene.ts';
import type { Article } from './articles.ts';
import desk from './desk.json';
import { link, sectionName, word, type View } from './Document.tsx';
import { Cover } from './parts.tsx';
import { month, recent } from './recent.ts';
import { lead, total, type RoomInfo } from './rooms.ts';

const RECENT = 6, LATEST = 3, INSIDE = 3;
type Things = Record<string, Spot>;
const WIDE = desk.wide.things as unknown as Things, TALL = desk.tall.things as unknown as Things;

/** Where it lies in one of the two paintings, for the stylesheet to choose between. */
const lies = (name: 'w' | 't', things: Things, id: string): Record<string, string | number> => {
  const { hit, tag } = things[id]!;
  return { [`--${name}-hit`]: `polygon(${hit.map(([x, y]) => `${x}% ${y}%`).join(',')})`, [`--${name}-x`]: `${tag[0]}%`, [`--${name}-y`]: `${tag[1]}%`, [`--${name}-z`]: Object.keys(things).indexOf(id) + 1 };
};

function Thing({ view: v, room: r }: { view: View; room: RoomInfo }) {
  const { id } = r.place, n = total(r), inside = [...r.works, ...r.tracks].slice(0, INSIDE).map((o) => o.title[v.lang]).join(v.lang === 'zh' ? '、' : ', ');
  return (
    <li>
      <a class="thing" data-room={id} href={link(v, { kind: 'room', id })} style={{ ...lies('w', WIDE, id), ...lies('t', TALL, id) }}>
        <span class="hit" /><span class="tag"><b>{sectionName(v, r.place)}</b>{n > 0 && <> <i>{n}</i></>}{inside && <small aria-hidden="true">{inside}</small>}</span>
      </a>
    </li>
  );
}

function New({ view: v, work: w }: { view: View; work: SiteWork }) {
  return (
    <li>
      <Cover view={v} work={w} />
      <div><small>{word(v, `one-${w.kind}`)} <span>{month(w.added!, v.lang)}</span></small><h3><a href={link(v, { kind: 'room', id: w.room }, w.id)}>{w.title[v.lang]}</a></h3><p>{lead(w, v.lang)}</p></div>
    </li>
  );
}

export function HomePage({ view: v, rooms, articles }: { view: View; rooms: RoomInfo[]; articles: Article[] }) {
  const { site, lang } = v, fresh = recent(site, RECENT), latest = articles.filter((o) => o.kind !== 'paper'), { now } = site;
  const anywhere = [
    ...rooms.flatMap((r) => [...r.works, ...r.tracks].map((o) => link(v, { kind: 'room', id: r.place.id }, o.id))),
    ...latest.map((o) => link(v, { kind: 'article', id: o.id })),
  ];
  return (
    <main id="main">
      <section class="desktop">
        <header class="hi"><h1>{word(v, 'hi')}{lang === 'en' && ' '}<br />{word(v, 'iAm')} {site.me.name}</h1>{site.about.who && <p class="who">{site.about.who[lang]}</p>}<p>{word(v, 'intro')}</p></header>
        <div class="painting">
          <picture><source media="(max-width: 700px)" srcset={`${v.root}ashore/img/desk-tall.webp`} width={desk.tall.width} height={desk.tall.height} /><img src={`${v.root}ashore/img/desk.webp`} width={desk.wide.width} height={desk.wide.height} alt="" /></picture>
          <nav aria-label={word(v, 'sections')}><ul>{rooms.filter((r) => WIDE[r.place.id] && TALL[r.place.id]).map((r) => <Thing key={r.place.id} view={v} room={r} />)}</ul></nav>
        </div>
      </section>
      <div class="lower">
        {fresh.length > 0 && <section class="fresh"><h2>{word(v, 'recent')}</h2><ul>{fresh.map((w) => <New key={w.id} view={v} work={w} />)}</ul></section>}
        <div class="side">
          {now && (
            <section id="now"><h2>{word(v, 'now')}</h2><p class="when">{word(v, 'updated').replace('{date}', month(now.updated, lang))}</p>
              <dl>{now.items.map((o) => <div key={o.label.zh}><dt>{o.label[lang]}</dt><dd>{o.text[lang]}</dd></div>)}</dl>
            </section>
          )}
          {articles.length > 0 && (
            <section class="latest"><h2>{word(v, 'writing')}</h2>
              <ul>{latest.slice(0, LATEST).map((o) => <li key={o.id}><a href={link(v, { kind: 'article', id: o.id })}>{o.title[lang]}</a>{o.date && <small>{o.date}</small>}</li>)}</ul>
              <p><a href={link(v, { kind: 'writing' })}>{word(v, 'allWriting')}</a></p>
            </section>
          )}
          {anywhere.length > 0 && <button type="button" data-random={anywhere.join(' ')} hidden>{word(v, 'random')}</button>}
        </div>
      </div>
    </main>
  );
}
