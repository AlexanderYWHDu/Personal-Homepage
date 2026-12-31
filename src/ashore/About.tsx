// Whose place this is, a few things of theirs, and how the pages were made.
import { say } from '../ui/names.ts';
import { word, type View } from './Document.tsx';
import { Says } from './parts.tsx';
import { Prose, Tabletop } from './Writing.tsx';

export function AboutPage({ view: v }: { view: View }) {
  const { site, lang } = v, { about } = site, out = { target: '_blank', rel: 'noopener' };
  return (
    <main id="main">
      <Tabletop view={v} />
      <article class="letter">
        <h1>{site.me.name}</h1>
        {about.who && <p class="by">{about.who[lang]}</p>}
        <Prose parts={[{ text: about.text[lang], lang }]} />
        <p class="links">
          {site.contact.map((o) => <a key={o.url} href={o.url} {...out}>{o.name[lang]}<span aria-hidden="true"> ↗</span></a>)}
          {site.me.repo && <a href={site.me.repo} {...out}>{say(site, 'source', lang)}<span aria-hidden="true"> ↗</span></a>}
        </p>
      </article>
      {site.items.length > 0 && (
        <section class="kept"><h2>{word(v, 'things')}</h2>
          <ul>{site.items.map((o) => <li key={o.id}><img src={`${v.root}ashore/img/item-${o.id}.webp`} alt="" loading="lazy" /><div><h3>{o.name[lang]}</h3>{o.plain && <p><Says view={v} item={o} /></p>}</div></li>)}</ul>
        </section>
      )}
      <section class="beside" data-site><h2>{word(v, 'site')}</h2><p>{word(v, 'siteText')}</p><p><a href={`${v.root}?lang=${lang}`}>{word(v, 'island')}</a></p></section>
    </main>
  );
}
