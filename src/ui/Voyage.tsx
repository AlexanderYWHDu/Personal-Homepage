import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Game } from '../game.ts';
import { say } from './names.ts';
import { Panel } from './Panel.tsx';

/** The last page of the log. The first time, the name takes a moment to come through. */
export function Voyage({ game }: { game: Game }) {
  const { content: c } = game, lang = game.lang.value, t = (key: string) => say(c, `voyage.${key}`, lang);
  const first = useRef(!game.progress.value.ended).current;
  useLayoutEffect(() => game.finish(), []);                      // at once, in case the page is closed while the name is still coming
  const washed = <span class="washed"><svg viewBox="0 0 120 30" aria-hidden="true"><path d="M4 17C10 5 27 9 40 7s22-5 37-1 33 1 38 9-9 11-24 10-21 4-39 2-23 1-34-1S0 24 4 17z" /><path d="M18 17c8-5 20-3 31-4s29-2 45 2-6 7-22 6-30 3-41 1-18-3-13-5z" /></svg>{t('washed')}</span>;
  return (
    <Panel game={game} testid="voyage" page title={t('title')}>
      <dl class="voyage">
        <div><dt>{t('from')}</dt><dd>{c.me.from?.[lang] ?? washed}</dd></div>
        <div><dt>{t('date')}</dt><dd>{c.me.date ?? washed}</dd></div>
        <div><dt>{t('fuel')}</dt><dd>{t('burned')}</dd></div>
        <div><dt>{t('captain')}</dt><dd class="signed"><span class={first ? 'rising' : ''}>{c.me.name}</span></dd></div>
        <div><dt>{t('to')}</dt><dd><span class="hush">{t('blank')}</span></dd></div>
      </dl>
    </Panel>
  );
}
