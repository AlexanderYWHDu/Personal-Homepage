import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Bottle } from '../content/types.ts';
import type { Game } from '../game.ts';
import { letter } from '../state/bottles.ts';
import { say } from './names.ts';
import { Panel } from './Panel.tsx';

function Letter({ game, b }: { game: Game; b: Bottle }) {
  const lang = game.lang.value, { text, lang: written, only } = letter(b, lang);
  return (
    <article data-testid="bottle" class="letter">
      <h3>{b.title[lang]}</h3>
      {b.date && <p class="date">{b.date}</p>}
      {b.image && <img src={`${import.meta.env.BASE_URL}bottles/${b.image}`} alt="" />}
      {only && <p class="date">{say(game.content, written === 'zh' ? 'onlyZh' : 'onlyEn', lang)}</p>}
      <div lang={written === 'zh' ? 'zh-CN' : 'en'}>{text.trim().split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</div>
    </article>
  );
}

/** Everything the sea has brought so far: the heap, or the one being read. */
export function Bottles({ game }: { game: Game }) {
  const { content: c } = game, lang = game.lang.value, p = game.progress.value, t = (key: string) => say(c, key, lang);
  const here = p.bottles.flatMap((id) => c.bottles.find((b) => b.id === id) ?? []), open = here.find((b) => b.id === game.bottle.value);
  const body = useRef<HTMLDivElement>(null), last = useRef(open?.id);
  useLayoutEffect(() => {                                        // the button just pressed is gone: go to what took its place
    if (last.current === open?.id) return;
    const to = open ? '.back' : `[data-bottle="${CSS.escape(last.current ?? '')}"]`;
    last.current = open?.id;
    body.current!.querySelector<HTMLElement>(to)?.focus();
  }, [open?.id]);
  return (
    <Panel game={game} testid="bottles" title={t('bottles')}>
      <div ref={body}>
        {open
          ? <><button type="button" class="back" onClick={() => { game.bottle.value = null; }}><span aria-hidden="true">← </span>{t('bottlesBack')}</button><Letter game={game} b={open} /></>
          : <ul class="heap">
              {here.map((b) => (
                <li key={b.id}>
                  <button type="button" data-bottle={b.id} class={p.read.includes(b.id) ? '' : 'new'} onClick={() => game.openBottles(b.id)}>
                    <span>{b.title[lang]}</span>{b.date && <small>{b.date}</small>}{!p.read.includes(b.id) && <em>{t('bottleNew')}</em>}
                  </button>
                </li>
              ))}
            </ul>}
      </div>
    </Panel>
  );
}
