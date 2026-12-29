import type { Game } from '../game.ts';
import { Letter, Pile } from './Letter.tsx';
import { say } from './names.ts';
import { Panel } from './Panel.tsx';

/** The drawer marked “unanswered”: short pieces, always there to read. */
export function Thoughts({ game }: { game: Game }) {
  const { content: c } = game, lang = game.lang.value, t = (key: string) => say(c, key, lang), open = c.thoughts.find((b) => b.id === game.thought.value);
  return (
    <Panel game={game} testid="thoughts" title={t('contemplation:unanswered')}>
      {c.thoughts.length === 0 ? <p class="hint">{t('cabinetEmpty')}</p>
        : <Pile open={open?.id} back={t('thoughtsBack')} onBack={() => { game.thought.value = null; }}
            list={c.thoughts.map((b) => ({ id: b.id, title: b.title[lang], date: b.date, onOpen: () => { game.thought.value = b.id; } }))}>
            {open && <Letter content={c} lang={lang} {...open} />}
          </Pile>}
    </Panel>
  );
}
