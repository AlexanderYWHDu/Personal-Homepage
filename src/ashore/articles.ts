// Everything there is to read, from four places, in one order.
import type { Needs, Site, Text } from '../content/types.ts';

export type Kind = 'note' | 'paper' | 'post';
export interface Article { id: string; kind: Kind; title: Text; date?: string; body: Partial<Text>; image?: string; draft?: true; /** the section it has to do with */ room?: string; /** the one thing in it, or the section, that it is about */ about?: { name: Text; room: string; hash: string } }

/** The game’s own introduction of the owner, and how to get round the island. */
const GAME_ONLY = ['introduction', 'rest', 'finder'];
/** What stands on a page under a name of its own; the car stands next to its project. */
const BESIDE: Partial<Record<string, string>> = { 'ros-car': 'learning-ros2' };
const READING_ROOM = 'contemplation';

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

/** What a piece is about, as far as that can be told from when it washes up. */
function aboutOf(site: Site, n: Needs | undefined): Pick<Article, 'room' | 'about'> {
  const room = roomOf(site, n);
  if (!room) return {};
  const work = n?.seen?.startsWith('work:') ? site.works.find((w) => w.id === n.seen!.slice('work:'.length)) : undefined, item = site.items.find((o) => o.id === n?.hasItem), name = site.copy[`in-${room}`] ?? site.places.find((p) => p.id === room)!.name;
  return { room, about: work ? { name: work.title, room, hash: work.id } : item ? { name: item.name, room, hash: BESIDE[item.id] ?? item.id } : { name, room, hash: '' } };
}

/** Dated pieces first, the newest on top; then the notes nobody has dated, the last file first. */
export function articles(site: Site): Article[] {
  const all: Article[] = [
    ...site.posts.map((o): Article => ({ ...o, kind: 'post' })).reverse(),
    ...site.bottles.filter((b) => !GAME_ONLY.includes(b.id)).map(({ needs, soot: _, ...b }): Article => ({ ...b, kind: 'note', ...aboutOf(site, needs) })).reverse(),
    ...site.thoughts.map(({ needs: _, soot: __, ...b }): Article => ({ ...b, kind: 'note', room: READING_ROOM })).reverse(),
    ...site.works.filter((w) => w.kind === 'paper' && w.text).map((w): Article => ({ id: w.id, kind: 'paper', title: w.title, body: w.text!, room: w.room, ...(w.year ? { date: String(w.year) } : {}) })).reverse(),
  ];
  const key = (o: Article) => dateKey(o.date) ?? [0, 0, 0];
  return all.sort((a, b) => { const x = key(a), y = key(b); return y[0]! - x[0]! || y[1]! - x[1]! || y[2]! - x[2]!; });
}
