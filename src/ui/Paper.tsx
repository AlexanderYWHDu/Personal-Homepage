import type { Game } from '../game.ts';
import { Letter } from './Letter.tsx';
import { say } from './names.ts';
import { Panel } from './Panel.tsx';

/** A whole paper, to read from the top. */
export function Paper({ game }: { game: Game }) {
  const { content: c } = game, lang = game.lang.value, w = c.works.find((o) => o.id === game.paper.value);
  if (!w?.text) return null;
  return (
    <Panel game={game} testid="paper" page title={say(c, 'paper', lang)}>
      <Letter content={c} lang={lang} title={w.title} date={[w.year, w.note[lang]].filter(Boolean).join(' · ')} body={w.text} />
    </Panel>
  );
}
