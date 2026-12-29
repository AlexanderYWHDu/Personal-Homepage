import type { Bottle, Content, Lang } from '../content/types.ts';
import { meets, type Progress } from './progress.ts';

const ON_SAND = 6;

/** Brings in every bottle that is due and not here yet, in the order of their files. */
export function receive(c: Content, p: Progress): { progress: Progress; fresh: string[] } {
  const fresh = c.bottles.filter((b) => !p.bottles.includes(b.id) && meets(c, p, b.needs)).map((b) => b.id);
  return { progress: fresh.length ? { ...p, bottles: [...p.bottles, ...fresh] } : p, fresh };
}

export const readBottle = (p: Progress, id: string): Progress =>
  p.bottles.includes(id) && !p.read.includes(id) ? { ...p, read: [...p.read, id] } : p;

export const unread = (p: Progress): number => p.bottles.length - p.read.length;

/** What lies on the beach: true for a bottle nobody has opened. Those come first; the empties stay. */
export const onSand = (p: Progress, max = ON_SAND): boolean[] =>
  p.bottles.map((id) => !p.read.includes(id)).sort((a, b) => Number(b) - Number(a)).slice(0, max);

/** The letter inside, in the reader's language if it was written in it; `only` when it wasn't. */
export function letter(b: Pick<Bottle, 'body'>, lang: Lang): { text: string; lang: Lang; only: boolean } {
  const other: Lang = lang === 'zh' ? 'en' : 'zh', written = b.body[lang] !== undefined ? lang : other;
  return { text: b.body[written] ?? '', lang: written, only: written !== lang };
}
