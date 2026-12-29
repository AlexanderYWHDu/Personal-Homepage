// The eight rooms, worked out from the same content the game is made of.
import type { Keeper, Lang, Line, Place, ShelfEntry, Site, Track, Work } from '../content/types.ts';
import { PAPERS, type Colours } from '../rooms/papers.ts';
import { articles, type Article } from './articles.ts';

export interface RoomInfo { place: Place; keeper: Keeper; /** the first thing its keeper says to a visitor */ hello: Line; works: Work[]; /** in the cabinets, by name only */ shelf: ShelfEntry[]; tracks: Track[]; /** the owner's short pieces, in the one room that keeps them */ thoughts: Article[]; related: Article[] }

const TRACKS_ROOM = 'composition-room';

/** The ones above ground, then the ones below in the same order. */
export function rooms(site: Site): RoomInfo[] {
  const all = site.places.filter((p) => p.open && p.key), above = all.filter((p) => p.level === 'ground');
  const below = above.flatMap((p) => all.find((o) => o.over === p.id) ?? []), written = articles(site);
  return [...above, ...below].map((place) => {
    const keeper = site.keepers.find((k) => k.place === place.id)!, hello = site.talks[`${place.id}:keeper`]!.start!.lines.find((l) => l.who === keeper.id)!;
    const works = site.works.filter((w) => w.room === place.id);
    return {
      place, keeper, hello, works: [...works.filter((w) => w.featured), ...works.filter((w) => !w.featured)],
      shelf: place.walls.flatMap((w) => site.shelves[`${place.id}:${w.browse}`] ?? []), tracks: place.id === TRACKS_ROOM ? site.tracks : [],
      thoughts: written.filter((o) => o.room === place.id && o.kind === 'thought'), related: written.filter((o) => o.room === place.id && o.kind !== 'paper' && o.kind !== 'thought'),
    };
  });
}

/** “3 张”, “1 record”; nothing at all for an empty room. */
export function count(r: RoomInfo, lang: Lang, site: Site): string {
  const n = r.works.length || r.tracks.length, key = `count-${r.works[0]?.kind ?? 'track'}`, t = site.copy[key];
  if (!n) return '';
  if (!t) throw new Error(`ashore.yaml: 缺少 ${key}`);
  const [one, more] = t[lang].split('|');
  return (n > 1 && more ? more : one!).replace('{n}', String(n));
}

/** Who made it. A name without a single letter in it, such as “……”, is nobody's. */
export const maker = (w: Work, lang: Lang): string => (w.by && /[\p{L}\p{N}]/u.test(w.by[lang]) ? w.by[lang] : '');

/** Who made it and when. */
export function byline(w: Work, lang: Lang): string {
  return [maker(w, lang), w.year ? String(w.year) : ''].filter(Boolean).join(lang === 'zh' ? '　' : ', ');
}

export interface Part { name: 'start' | 'how' | 'state'; lines: Line[] }
/** What is said about a thing here: the first passage of its talk; of a project, how it works and how far it has got as well. */
export function parts(site: Site, w: Work): Part[] {
  const talk = site.talks[`work:${w.id}`]!, names: Part['name'][] = w.kind === 'project' ? ['start', 'how', 'state'] : ['start'];
  return names.flatMap((name) => (talk[name] ? [{ name, lines: talk[name].lines }] : []));
}
export const passages = (site: Site, w: Work): Line[][] => parts(site, w).map((p) => p.lines);

/** The colours of its paper cover: on the wall the same as in the game, and round again for the rest. */
export function paperOf(site: Site, w: Work): Colours {
  const papers = PAPERS[`${w.room}:${w.wall}`] ?? PAPERS['record-shop:west']!, wall = site.works.filter((o) => o.room === w.room && o.wall === w.wall);
  const order = [...wall.filter((o) => o.featured), ...wall.filter((o) => !o.featured)];
  return papers[Math.max(0, order.findIndex((o) => o.id === w.id)) % papers.length]!;
}
