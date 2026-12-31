import { pathOf } from '../ashore/routes.ts';
import type { Game } from '../game.ts';
import { isLit } from '../state/progress.ts';
import { say } from './names.ts';
import { Panel } from './Panel.tsx';

/** Open water at dusk, a horizon that will not stay level, and the island's lamps along it. */
export function Title({ game }: { game: Game }) {
  const { content: c } = game;
  const lang = game.lang.value, p = game.progress.value, t = (key: string) => say(c, key, lang);
  return (
    <main class="title">
      <svg class="horizon" viewBox="-50 -10 100 40" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
        <defs><linearGradient id="deep" x2="0" y2="1"><stop stop-color="#1b434b" /><stop offset=".4" stop-color="#0c1a20" /></linearGradient></defs>
        <rect x="-70" width="140" height="60" fill="url(#deep)" />
        <path d="M2 0C8-.9 13-1.3 19-1.2S31-1 36 0z" fill="#0c1a20" />
        {c.places.filter((o) => o.level === 'ground' && o.id !== 'shore').map((o, i) => {
          const x = 9 + i * 6, foot = -1 + Math.abs(i - 1.5) * 0.2;
          return <g key={o.id}><path class="post" d={`M${x} ${foot}v-1.2`} /><circle cx={x} cy={foot - 1.4} r=".3" class={isLit(c, p, o.id) ? 'lamp on' : 'lamp'} /></g>;
        })}
        <g class="glints">{[[-6, 1.3, 7], [16, 1, 10], [9, 2.2, 6], [28, 2.6, 5], [14, 4.1, 8], [38, 1.6, 4], [24, 6.4, 6], [6, 8.6, 5]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry=".09" />)}</g>
      </svg>
      <div class="name"><h1>{t('title')}</h1><p lang={lang === 'zh' ? 'en' : 'zh-CN'}>{c.ui.title![lang === 'zh' ? 'en' : 'zh']}</p><p class="by">{c.me.name}</p></div>
      <nav>
        {p.started
          ? <><button type="button" onClick={() => game.resume()}>{t('resume')}</button><button type="button" onClick={() => { game.panel.value = 'restart'; }}>{t('restart')}</button></>
          : <button type="button" onClick={() => game.start()}>{t('wake')}</button>}
        <a href={pathOf({ kind: 'home' }, lang)}>{t('ashore')} <small>{t('ashoreTitle')}</small></a>
        <div class="quiet">
          <button type="button" data-testid="lang" onClick={() => game.setLang(lang === 'zh' ? 'en' : 'zh')}>{t('otherLang')}</button>
        </div>
      </nav>
      <div class="about">
        <p>{t('about')}</p>
        {c.me.repo && <a href={c.me.repo} target="_blank" rel="noopener">{t('source')}</a>}
      </div>
      {game.panel.value === 'restart' && (
        <Panel game={game} testid="restart" title={t('restart')} bare>
          <p>{t('restartAsk')}</p>
          <div class="answers">
            <button type="button" onClick={() => { game.panel.value = null; }}>{t('cancel')}</button>
            <button type="button" onClick={() => game.restart()}>{t('confirm')}</button>
          </div>
        </Panel>
      )}
    </main>
  );
}
