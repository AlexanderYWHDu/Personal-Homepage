// Whose place this is: the two halves of the introduction put together, the voices, four things worth keeping.
import type { Stat } from '../content/types.ts';
import { letter } from '../state/bottles.ts';
import { say } from '../ui/names.ts';
import { introduction } from './articles.ts';
import { word, type View } from './Document.tsx';
import { Prose, Shore } from './Writing.tsx';

const STATS: Stat[] = ['mind', 'spirit', 'body', 'hands'], MOST = 5;

export function AboutPage({ view: v }: { view: View }) {
  const { site, lang } = v, t = (key: string) => say(site, key, lang), out = { target: '_blank', rel: 'noopener' };
  return (
    <main id="main">
      <Shore view={v} />
      <article class="letter">
        <h1>{site.me.name}</h1>
        <Prose parts={introduction(site).map((b) => letter(b, lang))} />
        <p class="links">
          {site.contact.map((o) => <a key={o.url} href={o.url} {...out}>{o.name[lang]}<span aria-hidden="true"> ↗</span></a>)}
          {site.me.repo && <a href={site.me.repo} {...out}>{t('source')}<span aria-hidden="true"> ↗</span></a>}
        </p>
      </article>
      <section class="voices"><h2>{word(v, 'voices')}</h2>
        <div>{STATS.map((stat) => (
          <section key={stat} class={stat}><h3>{t(stat)} <b>{site.stats[stat]}</b></h3>
            {site.skills.filter((s) => s.stat === stat).map((s) => (
              <details key={s.id} data-skill={s.id}>
                <summary>{s.name[lang]} <span class="hush">{s.value} / {MOST}</span><span class="dots" aria-hidden="true">{Array.from({ length: MOST }, (_, i) => <i key={i} class={i < s.value ? 'on' : ''} />)}</span></summary>
                <p>{s.intro[lang]}</p><p>{s.cares[lang]}</p>
              </details>
            ))}
          </section>
        ))}</div>
      </section>
      <section class="kept"><h2>{t('things')}</h2>
        <ul>{site.items.map((o) => <li key={o.id}><img src={`${v.root}ashore/img/item-${o.id}.webp`} alt="" loading="lazy" /><div><h3>{o.name[lang]}</h3><p>{o.memory[lang]}</p></div></li>)}</ul>
      </section>
      <section class="beside" data-site><h2>{word(v, 'site')}</h2><p>{word(v, 'siteText')}</p><p><a href={`${v.root}?lang=${lang}`}>{word(v, 'island')}</a></p></section>
    </main>
  );
}
