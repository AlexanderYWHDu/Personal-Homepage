// Everything there is to read, washed up on the sand, and one sheet of paper for each of them.
import type { VNode } from 'preact';
import type { Lang, Text } from '../content/types.ts';
import { letter } from '../state/bottles.ts';
import { blocks } from '../ui/Letter.tsx';
import { say } from '../ui/names.ts';
import type { Article, Kind } from './articles.ts';
import { HTML_LANG, link, word, type View } from './Document.tsx';
import { plain, toHtml } from './markdown.ts';

const KINDS: Kind[] = ['bottle', 'thought', 'paper', 'post'];
/** A bottle, a slip of paper, sheets held by a clip, a letter. */
const DRAWN: Record<Kind, VNode> = {
  bottle: <g transform="rotate(38 20 20)"><path d="M17 3h6v8c5 2 7 5 7 9v13a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V20c0-4 2-7 7-9z" /><path d="M16.5 1h7v4h-7z" fill="currentColor" /><path d="M15 21l9-2 1 11-9 2z" fill="currentColor" stroke="none" opacity=".55" /></g>,
  thought: <><path d="M6 12l25-5 3 17-25 6z" /><path d="M12 17l16-3M13 22l11-2" /></>,
  paper: <><path d="M12 8h20v28H12z" /><path d="M8 4h20v28H8z" fill="var(--sand)" /><path d="M13 13h10M13 18h10M13 23h6" /><path d="M10 2v7h4V2z" fill="currentColor" /></>,
  post: <><path d="M4 10h32v21H4z" /><path d="M4 10l16 12 16-12" /></>,
};

/** The edge of the water, at the top of every page that lies on the sand. */
export function Shore({ view: v }: { view: View }) {
  return (
    <div class="shore" aria-hidden="true"><img src={`${v.root}ashore/img/sea.webp`} alt="" />
      <svg viewBox="0 0 1200 40" preserveAspectRatio="none"><path class="foam" d="M0 16C120 2 230 30 380 18S640 4 780 20s260 12 420-6v26H0z" /><path class="dry" d="M0 24c130-12 240 12 390 2S650 14 790 28s250 8 410-8v20H0z" /></svg>
    </div>
  );
}

export function WritingPage({ view: v, articles }: { view: View; articles: Article[] }) {
  const there = KINDS.filter((k) => articles.some((o) => o.kind === k));
  return (
    <main id="main">
      <Shore view={v} />
      <div class="sand">
        <h1>{word(v, 'writing')}</h1>
        {there.length > 1 && (
          <nav class="kinds" data-kinds aria-label={word(v, 'which')}>
            <a href={link(v, v.route)} data-kind="" aria-current="true">{word(v, 'all')}</a>
            {there.map((k) => <a key={k} href={`#${k}`} data-kind={k}>{word(v, `kind-${k}`)}</a>)}
          </nav>
        )}
        {articles.length ? (
          <ul class="heap">
            {articles.map((o) => (
              <li key={o.id} data-kind-of={o.kind}>
                <a href={link(v, { kind: 'article', id: o.id })}>
                  <svg viewBox="0 0 40 40" aria-hidden="true">{DRAWN[o.kind]}</svg>
                  <b>{o.title[v.lang]}</b> <small>{word(v, `one-${o.kind}`)}{o.date && <> · {o.date}</>}</small>
                </a>
              </li>
            ))}
          </ul>
        ) : <p>{word(v, 'empty')}</p>}
      </div>
    </main>
  );
}

/** What was typed, set as paragraphs; several pieces in one language run on as one. */
export function Prose({ parts }: { parts: { text: string; lang: Lang }[] }) {
  const whole: typeof parts = [];
  for (const o of parts) { const last = whole.at(-1); if (last?.lang === o.lang) last.text += `\n\n${o.text}`; else whole.push({ ...o }); }
  return <>{whole.map((o, n) => (
    <div key={n} class="text" lang={HTML_LANG[o.lang]}>
      {blocks(o.text).map(({ head, runs }, i) => { const inside = runs.map((r, k) => (r.italic ? <em key={k}>{r.text}</em> : r.text)); return head ? <h2 key={i}>{inside}</h2> : <p key={i}>{inside}</p>; })}
    </div>
  ))}</>;
}

/** The first words of something written, for search engines and link previews. */
export function opening(body: Partial<Text>, lang: Lang): string {
  const o = letter({ body }, lang), all = [...plain(o.text)], most = o.lang === 'zh' ? 80 : 160;
  return all.length > most ? `${all.slice(0, most).join('').trimEnd()}…` : all.join('');
}

export function ArticlePage({ view: v, article: a, newer, older }: { view: View; article: Article; newer?: Article | undefined; older?: Article | undefined }) {
  const { text, lang, only } = letter(a, v.lang), room = v.site.places.find((p) => p.id === a.room);
  return (
    <main id="main">
      <Shore view={v} />
      <article class="letter">
        <h1>{a.title[v.lang]}</h1>
        <p class="by">{word(v, `one-${a.kind}`)}{a.date && <> · {a.date}</>}</p>
        {only && <p class="by">{say(v.site, lang === 'zh' ? 'onlyZh' : 'onlyEn', v.lang)}</p>}
        {a.image && <img src={`${v.root}${a.kind === 'post' ? 'posts' : 'bottles'}/${a.image}`} alt="" />}
        {a.kind === 'post' ? <div class="text" lang={HTML_LANG[lang]} dangerouslySetInnerHTML={{ __html: toHtml(text, v.root) }} /> : <Prose parts={[{ text, lang }]} />}
      </article>
      <footer class="beside">
        {room && <p data-belongs>{word(v, 'belongs')} <a href={link(v, { kind: 'room', id: room.id })}>{room.name[v.lang]}</a></p>}
        <nav aria-label={word(v, 'around')}>
          {newer && <a rel="prev" href={link(v, { kind: 'article', id: newer.id })}><small>{word(v, 'newer')}</small> {newer.title[v.lang]}</a>}
          {older && <a rel="next" href={link(v, { kind: 'article', id: older.id })}><small>{word(v, 'older')}</small> {older.title[v.lang]}</a>}
        </nav>
      </footer>
    </main>
  );
}
