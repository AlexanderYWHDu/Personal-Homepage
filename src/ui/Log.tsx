import { useLayoutEffect, useRef } from 'preact/hooks';
import { atEnd, entryText, options } from '../dialogue/engine.ts';
import type { Game } from '../game.ts';
import { say, speaker } from './names.ts';

const NEAR_END = 40;
const SETTLE = 400;   // ms the mouse must pause before a choice that has just appeared under it can be picked

/** Everything said so far, and what can be said next. */
export function Log({ game }: { game: Game }) {
  const { content: c } = game;
  const lang = game.lang.value, history = game.history.value, s = game.session.value;
  const lines = useRef<HTMLDivElement>(null), choices = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const done = s !== null && atEnd(c, s);
  const run = history.at(-1)?.run ?? 0;

  useLayoutEffect(() => {                                        // a new conversation: listen to it from its first word
    following.current = true;
    if (s) lines.current!.focus({ preventScroll: true });
  }, [run]);
  useLayoutEffect(() => {
    if (following.current) lines.current!.scrollTop = lines.current!.scrollHeight;
  }, [history, lang]);
  useLayoutEffect(() => {                                        // the button just pressed may be gone
    if (s && (!document.activeElement || document.activeElement === document.body)) lines.current!.focus({ preventScroll: true });
  }, [s]);

  const appeared = useRef(0);
  useLayoutEffect(() => { appeared.current = performance.now(); }, [s?.talk, s?.node, done]);
  const pick = (e: MouseEvent, index: number) => {
    const now = performance.now(), hurried = e.detail > 0 && now - appeared.current < SETTLE;   // detail 0 = keyboard
    if (hurried) appeared.current = now;
    else game.choose(index);
  };
  const onScroll = () => {
    const e = lines.current!;
    following.current = e.scrollHeight - e.scrollTop - e.clientHeight < NEAR_END;
  };

  const offered = done ? options(c, game.progress.value, s) : [];
  const work = s ? c.works.find((w) => `work:${w.id}` === s.talk) : undefined;
  return (
    <aside class="log" data-testid="log" aria-label={say(c, 'log', lang)}>
      <div class="lines" data-testid="lines" ref={lines} onScroll={onScroll} tabIndex={0} role="log" aria-label={say(c, 'log', lang)}>
        {history.map((e, i) => {
          const { who, text } = entryText(c, e), by = speaker(c, who, lang);
          return (
            <p key={i} class={`line ${by.kind}${e.run !== run ? ' old' : ''}`}>
              {by.name && <span class="who">{by.name[lang]}{by.note && <small>{by.note}</small>}</span>}
              <span class="said">{text[lang]}</span>
            </p>
          );
        })}
      </div>
      <div class="choices" data-testid="choices" ref={choices}>
        {!s && <p>{say(c, game.place.value === 'shore' ? 'idleShore' : 'idle', lang)}</p>}
        {s && !done && <button type="button" onClick={() => game.next()}><span aria-hidden="true">▸</span><span>{say(c, 'next', lang)}</span></button>}
        {offered.map(({ index, choice }, i) => (
          <button key={`${s!.node}.${index}`} type="button" onClick={(e) => pick(e, index)}><span aria-hidden="true">{i + 1}</span><span>{choice[lang]}</span></button>
        ))}
        {offered.some((o) => o.choice.links) && work && work.links.length > 1 && (
          <p>{work.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener">{l.name}</a>)}</p>
        )}
      </div>
    </aside>
  );
}
