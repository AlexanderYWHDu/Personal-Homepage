import type { Choice, Content, Node, Text } from '../content/types.ts';
import { meets, type Progress } from '../state/progress.ts';

/** Where a conversation stands. References only, so changing language never loses the place. */
export interface Session { talk: string; node: string; shown: number }
export type Entry = { run: number; talk: string; node: string } & ({ line: number } | { choice: number });

const nodeOf = (c: Content, at: { talk: string; node: string }): Node => {
  const n = c.talks[at.talk]?.[at.node];
  if (!n) throw new Error(`没有这段对话：${at.talk}.${at.node}`);
  return n;
};

/** Starts a passage, or the one that stands in for it by now. */
export function enter(c: Content, p: Progress, talk: string, node = 'start'): Session {
  const other = nodeOf(c, { talk, node }).instead?.find((o) => meets(c, p, o.needs));
  return { talk, node: other?.go ?? node, shown: 1 };
}
export const atEnd = (c: Content, s: Session): boolean => s.shown >= nodeOf(c, s).lines.length;
export const advance = (c: Content, s: Session): Session => (atEnd(c, s) ? s : { ...s, shown: s.shown + 1 });

/** Choices on offer once the last line is showing; index is the position in the content file. */
export function options(c: Content, p: Progress, s: Session): { index: number; choice: Choice }[] {
  if (!atEnd(c, s)) return [];
  return nodeOf(c, s).choices.map((choice, index) => ({ index, choice })).filter((o) => meets(c, p, o.choice.needs));
}

export function entryText(c: Content, e: Entry): { who: string; text: Text } {
  const n = nodeOf(c, e);
  if ('line' in e) { const l = n.lines[e.line]!; return { who: l.who, text: { zh: l.zh, en: l.en } }; }
  const o = n.choices[e.choice]!;
  return { who: 'you', text: { zh: o.zh, en: o.en } };
}
