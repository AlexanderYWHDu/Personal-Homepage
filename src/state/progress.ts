import type { Content, Lang, Needs } from '../content/types.ts';

export interface Progress {
  v: 1; started: boolean; seen: string[]; keys: string[];
  lang: Lang | null; sound: boolean; paint: boolean;
}

export const fresh = (): Progress => ({ v: 1, started: false, seen: [], keys: [], lang: null, sound: false, paint: true });

const withItem = (list: string[], item: string) => (list.includes(item) ? list : [...list, item]);
export const markSeen = (p: Progress, talkId: string): Progress => ({ ...p, seen: withItem(p.seen, talkId) });
export const takeKey = (p: Progress, keyId: string): Progress => ({ ...p, keys: withItem(p.keys, keyId) });

export function isLit(c: Content, p: Progress, placeId: string): boolean {
  const key = c.places.find((o) => o.id === placeId)?.key;
  return key !== undefined && p.keys.includes(key);
}

const worksSeen = (c: Content, p: Progress, placeId: string) =>
  c.works.filter((w) => w.room === placeId && p.seen.includes(`work:${w.id}`)).length;

/** Not things to look at: people, doors, and scripted moments. */
const NOT_THINGS = ['keeper', 'door', 'lit', 'intro'];
const STUCK_AFTER = 3;

export function isStuck(c: Content, p: Progress, placeId: string): boolean {
  if (isLit(c, p, placeId)) return false;
  const things = p.seen.filter((s) => s.startsWith(`${placeId}:`) && !NOT_THINGS.includes(s.slice(placeId.length + 1))).length;
  return things + worksSeen(c, p, placeId) >= STUCK_AFTER;
}

export function meets(c: Content, p: Progress, needs?: Needs): boolean {
  if (!needs) return true;
  if (needs.anyWork !== undefined && worksSeen(c, p, needs.anyWork) === 0) return false;
  if (needs.stuck !== undefined && !isStuck(c, p, needs.stuck)) return false;
  if (needs.lacksKey !== undefined && p.keys.includes(needs.lacksKey)) return false;
  if (needs.hasKey !== undefined && !p.keys.includes(needs.hasKey)) return false;
  if (needs.seen !== undefined && !p.seen.includes(needs.seen)) return false;
  return true;
}
