// Everything there is to read, from four places, in one order.
import type { Bottle, Needs, Site, Text } from '../content/types.ts';

export type Kind = 'bottle' | 'thought' | 'paper' | 'post';
export interface Article { id: string; kind: Kind; title: Text; date?: string; body: Partial<Text>; image?: string; draft?: true; soot?: true; /** the room it has to do with */ room?: string }

/** These two make up the page about the owner, in this order. */
const INTRODUCTION = ['introduction', 'rest'];
/** How to get round the island: of no use here. */
const ISLAND_ONLY = ['finder'];
const READING_ROOM = 'contemplation';

export const introduction = (site: Site): Bottle[] => INTRODUCTION.flatMap((id) => site.bottles.find((b) => b.id === id) ?? []);

/** Year, month and day, as far as the beginning of a date can be made out; what is missing is 0. */
export function dateKey(date?: string): [number, number, number] | null {
  const m = /^\s*(\d{4})(?!\d)(?:\s*[-./年]\s*(\d{1,2})(?!\d)(?:\s*[-./月]\s*(\d{1,2})(?!\d))?)?/.exec(date ?? '');
  if (!m) return null;
  const month = Number(m[2] ?? 0), day = Number(m[3] ?? 0);
  return month > 12 ? [Number(m[1]), 0, 0] : [Number(m[1]), month, day > 31 ? 0 : day];
}

/** The room a bottle has to do with: the one that sets it afloat. */
function roomOf(site: Site, n: Needs = {}): string | undefined {
  const [from, id] = n.seen?.split(':') ?? [];
  const place = site.keys.find((k) => k.id === n.hasKey)?.place ?? site.items.find((o) => o.id === n.hasItem)?.place ?? n.wall ?? n.been ?? n.anyWork ?? n.stuck
    ?? (from === 'work' ? site.works.find((w) => w.id === id)?.room : from);
  return site.places.some((p) => p.id === place && p.open && p.key) ? place : undefined;
}

/** Dated pieces first, the newest on top; then the bottles nobody has dated, then the short pieces, the last file first. */
export function articles(site: Site): Article[] {
  const plain = ({ needs: _, ...b }: Bottle) => b;
  const all: Article[] = [
    ...site.posts.map((o): Article => ({ ...o, kind: 'post' })).reverse(),
    ...site.bottles.filter((b) => ![...INTRODUCTION, ...ISLAND_ONLY].includes(b.id)).map((b): Article => { const room = roomOf(site, b.needs); return { ...plain(b), kind: 'bottle', ...(room ? { room } : {}) }; }).reverse(),
    ...site.thoughts.map((b): Article => ({ ...plain(b), kind: 'thought', room: READING_ROOM })).reverse(),
    ...site.works.filter((w) => w.kind === 'paper' && w.text).map((w): Article => ({ id: w.id, kind: 'paper', title: w.title, body: w.text!, room: w.room, ...(w.year ? { date: String(w.year) } : {}) })).reverse(),
  ];
  const key = (o: Article) => dateKey(o.date) ?? [0, 0, 0];
  return all.sort((a, b) => { const x = key(a), y = key(b); return y[0]! - x[0]! || y[1]! - x[1]! || y[2]! - x[2]!; });
}
