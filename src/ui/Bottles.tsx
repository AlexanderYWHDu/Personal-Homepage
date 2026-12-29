import type { Game } from '../game.ts';
import { Letter, Pile } from './Letter.tsx';
import { say } from './names.ts';
import { Panel } from './Panel.tsx';

/** Everything the sea has brought so far: the heap, or the one being read. */
export function Bottles({ game }: { game: Game }) {
  const { content: c } = game, lang = game.lang.value, p = game.progress.value, t = (key: string) => say(c, key, lang);
  const here = p.bottles.flatMap((id) => c.bottles.find((b) => b.id === id) ?? []), open = here.find((b) => b.id === game.bottle.value);
  return (
    <Panel game={game} testid="bottles" title={t('bottles')}>
      <Pile open={open?.id} back={t('bottlesBack')} onBack={() => { game.bottle.value = null; }}
        list={here.map((b) => ({ id: b.id, title: b.title[lang], date: b.date, fresh: !p.read.includes(b.id) && t('bottleNew'), onOpen: () => game.openBottles(b.id) }))}>
        {open && <div data-testid="bottle"><Letter content={c} lang={lang} {...open} /></div>}
      </Pile>
    </Panel>
  );
}
