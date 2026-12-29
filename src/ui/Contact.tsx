import type { Game } from '../game.ts';
import { ashoreFrom } from './ashore.ts';
import { say } from './names.ts';
import { Panel } from './Panel.tsx';

export function ContactList({ game }: { game: Game }) {
  const { contact, me } = game.content, lang = game.lang.value;
  return <>
    <p class="by">{me.name}</p>
    {contact.length ? <ul class="works">{contact.map((o) => <li key={o.url}><a href={o.url} target="_blank" rel="noopener">{o.name[lang]}</a></li>)}</ul> : <p>{say(game.content, 'contactEmpty', lang)}</p>}
  </>;
}

export const Contact = ({ game }: { game: Game }) => (
  <Panel game={game} testid="contact" title={say(game.content, 'contact', game.lang.value)}><ContactList game={game} /></Panel>
);

/** What there is instead of the island in a browser without WebGL 2, or once the graphics card has given up (`lost`). */
export function NoWebgl({ game, lost = false }: { game: Game; lost?: boolean }) {
  const lang = game.lang.value, t = (key: string) => say(game.content, key, lang);
  return (
    <main class="nogl" data-testid="contact">
      <h1>{t('title')}</h1>
      {lost ? <p role="alert">{t('lostGl')}</p> : <p>{t('noWebgl')}</p>}
      <div class="instead"><a href={ashoreFrom(game)}>{t('ashoreNoGl')}</a>{lost && <button type="button" onClick={() => location.reload()}>{t('retry')}</button>}</div>
      <h2>{t('contact')}</h2>
      <ContactList game={game} />
      <button type="button" data-testid="lang" onClick={() => game.setLang(lang === 'zh' ? 'en' : 'zh')}>{t('otherLang')}</button>
    </main>
  );
}
