import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Content, Lang, Text } from '../content/types.ts';
import { letter } from '../state/bottles.ts';
import { say } from './names.ts';

export type Block = { head: boolean; runs: { text: string; italic: boolean }[] };

/** A blank line starts a new paragraph, `## ` makes it a small heading, `*…*` is italic. Everything else stays as it was typed. */
export function blocks(text: string): Block[] {
  return text.replaceAll('\r\n', '\n').trim().split(/\n\s*\n/).filter(Boolean).map((part) => {
    const head = part.startsWith('## ');
    // Splitting on a pattern with a group leaves what the group caught at the odd places
    const runs = (head ? part.slice(3) : part).split(/\*(\S(?:[^*]*\S)?)\*/).map((s, i) => ({ text: s, italic: i % 2 === 1 }));
    return { head, runs: runs.filter((r) => r.text) };
  });
}

/** Something written: a bottle's letter, a short piece, or a whole paper. */
export function Letter({ content: c, lang, title, date, image, soot, body }: { content: Content; lang: Lang; title: Text; date?: string; image?: string; /** the bottle it came in is scorched */ soot?: true; body: Partial<Text> }) {
  const { text, lang: written, only } = letter({ body }, lang);
  return (
    <article class="letter">
      <h3>{title[lang]}</h3>
      {soot && <p class="date">{say(c, 'soot', lang)}</p>}
      {date && <p class="date">{date}</p>}
      {image && <img src={`${import.meta.env.BASE_URL}bottles/${image}`} alt="" />}
      {only && <p class="date">{say(c, written === 'zh' ? 'onlyZh' : 'onlyEn', lang)}</p>}
      <div lang={written === 'zh' ? 'zh-CN' : 'en'}>
        {blocks(text).map(({ head, runs }, i) => {
          const inside = runs.map((r, k) => (r.italic ? <em key={k}>{r.text}</em> : r.text));
          return head ? <h4 key={i}>{inside}</h4> : <p key={i}>{inside}</p>;
        })}
      </div>
    </article>
  );
}

/** A list of things to read, or the one that is open; going either way, focus follows. */
export function Pile({ open, back, onBack, list, children }: { open: string | undefined; back: string; onBack: () => void;
  list: { id: string; title: string; date?: string | undefined; /** what to call it while it is new */ fresh?: string | false; onOpen: () => void }[]; children: ComponentChildren }) {
  const body = useRef<HTMLDivElement>(null), last = useRef(open);
  useLayoutEffect(() => {                                        // the button just pressed is gone: go to what took its place
    if (last.current === open) return;
    const to = open ? '.back' : `[data-letter="${CSS.escape(last.current ?? '')}"]`;
    last.current = open;
    body.current!.querySelector<HTMLElement>(to)?.focus();
  }, [open]);
  return (
    <div ref={body}>
      {open
        ? <><button type="button" class="back" onClick={onBack}><span aria-hidden="true">← </span>{back}</button>{children}</>
        : <ul class="heap">
            {list.map((o) => (
              <li key={o.id}>
                <button type="button" data-letter={o.id} class={o.fresh ? 'new' : ''} onClick={o.onOpen}>
                  <span>{o.title}</span>{o.date && <small>{o.date}</small>}{o.fresh && <em>{o.fresh}</em>}
                </button>
              </li>
            ))}
          </ul>}
    </div>
  );
}
