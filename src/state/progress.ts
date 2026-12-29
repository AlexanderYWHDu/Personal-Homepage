import type { Content, Item, Lang, Needs } from '../content/types.ts';

export interface Progress {
  v: 1; started: boolean; seen: string[]; keys: string[];
  /** Bottles washed up so far, in order, and those that have been opened. */
  bottles: string[]; read: string[];
  /** Places that have been stood in. */
  visited: string[];
  /** The last page of the log has been turned to. */
  ended: boolean;
  lang: Lang | null; sound: boolean; paint: boolean;
}

export const fresh = (): Progress => ({ v: 1, started: false, seen: [], keys: [], bottles: [], read: [], visited: [], ended: false, lang: null, sound: false, paint: true });

const withItem = (list: string[], item: string) => (list.includes(item) ? list : [...list, item]);
export const markSeen = (p: Progress, talkId: string): Progress => ({ ...p, seen: withItem(p.seen, talkId) });
export const takeKey = (p: Progress, keyId: string): Progress => ({ ...p, keys: withItem(p.keys, keyId) });

export function isLit(c: Content, p: Progress, placeId: string): boolean {
  const key = c.places.find((o) => o.id === placeId)?.key;
  return key !== undefined && p.keys.includes(key);
}

const CORRIDOR = 'corridor';
/** Has been under the island at least once. */
export const goneBelow = (c: Content, p: Progress): boolean => c.places.some((o) => o.level === 'below' && p.visited.includes(o.id));
/** Has a door of its own that can be opened by now. */
export const isReady = (c: Content, p: Progress, placeId: string): boolean => { const needs = c.places.find((o) => o.id === placeId)?.needs; return !!needs && meets(c, p, needs); };
/** Can be walked into: open, and nothing missing that it takes. */
export const letsIn = (c: Content, p: Progress, placeId: string): boolean => { const o = c.places.find((x) => x.id === placeId); return !!o?.open && meets(c, p, o.needs); };
/** Can be gone to straight from the map: anywhere open above ground; below, what has been found, a door that opens now, and from the corridor on, all of it. */
export function canGo(c: Content, p: Progress, placeId: string): boolean {
  const place = c.places.find((o) => o.id === placeId);
  return !!place && letsIn(c, p, placeId) && (place.level === 'ground' || p.visited.includes(placeId) || p.visited.includes(CORRIDOR) || isReady(c, p, placeId));
}
/** Every room that is open and has a key is lit (the key to a door that only needs one is nobody's lamp); false while there are none. */
export function allKeys(c: Content, p: Progress): boolean {
  const rooms = c.places.filter((o) => o.open && o.key);
  return rooms.length > 0 && rooms.every((o) => isLit(c, p, o.id));
}

const worksSeen = (c: Content, p: Progress, placeId: string) =>
  c.works.filter((w) => w.room === placeId && p.seen.includes(`work:${w.id}`)).length;

/** Every featured work of the place looked at; false where nothing hangs. */
export function wallSeen(c: Content, p: Progress, placeId: string): boolean {
  const wall = c.works.filter((w) => w.room === placeId && w.featured);
  return wall.length > 0 && wall.every((w) => p.seen.includes(`work:${w.id}`));
}

/** The things remembered so far, in the order of items.yaml. */
export const itemsHeld = (c: Content, p: Progress): Item[] => c.items.filter((o) => p.seen.includes(`${o.place}:${o.id}`));

/** Not things to look at: people, ways out, and scripted moments. A ladder is a way out only where there is somewhere above. */
const NOT_THINGS = ['keeper', 'door', 'lit', 'intro', 'hatch', 'arrive'];
const STUCK_AFTER = 3;

export function isStuck(c: Content, p: Progress, placeId: string): boolean {
  if (isLit(c, p, placeId)) return false;
  const not = c.places.find((o) => o.id === placeId)?.over ? [...NOT_THINGS, 'ladder'] : NOT_THINGS;
  const things = p.seen.filter((s) => s.startsWith(`${placeId}:`) && !not.includes(s.slice(placeId.length + 1))).length;
  return things + worksSeen(c, p, placeId) >= STUCK_AFTER;
}

export function meets(c: Content, p: Progress, needs?: Needs): boolean {
  if (!needs) return true;
  if (needs.anyWork !== undefined && worksSeen(c, p, needs.anyWork) === 0) return false;
  if (needs.stuck !== undefined && !isStuck(c, p, needs.stuck)) return false;
  if (needs.lacksKey !== undefined && p.keys.includes(needs.lacksKey)) return false;
  if (needs.hasKey !== undefined && !p.keys.includes(needs.hasKey)) return false;
  if (needs.seen !== undefined && !p.seen.includes(needs.seen)) return false;
  if (needs.wall !== undefined && !wallSeen(c, p, needs.wall)) return false;
  if (needs.hasItem !== undefined && !itemsHeld(c, p).some((o) => o.id === needs.hasItem)) return false;
  if (needs.allKeys && !allKeys(c, p)) return false;
  if (needs.been !== undefined && !p.visited.includes(needs.been)) return false;
  if (needs.ended && !p.ended) return false;
  return true;
}
