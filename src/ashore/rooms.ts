// The eight sections, worked out from the same content the game is made of. There each of them is a room, and its id is still the address.
import type { Lang, Place, ShelfEntry, Site, SiteWork, Track, Work } from '../content/types.ts';
import { PAPERS, type Colours } from '../rooms/papers.ts';
import { articles, type Article } from './articles.ts';

export interface RoomInfo { place: Place; works: SiteWork[]; /** in the cabinets, by name only */ shelf: ShelfEntry[]; tracks: Track[]; related: Article[] }

const TRACKS_ROOM = 'composition-room';
/** What is liked first, then what was made. */
export const SECTIONS = ['record-shop', 'bookshop', 'screening-room', 'anime-room', 'arcade', 'workshop', 'contemplation', 'composition-room'];

/** In that order; a room opened since comes after them. */
export function rooms(site: Site): RoomInfo[] {
  const at = (p: Place) => { const i = SECTIONS.indexOf(p.id); return i < 0 ? SECTIONS.length : i; }, written = articles(site);
  return site.places.filter((p) => p.open && p.key).sort((a, b) => at(a) - at(b)).map((place) => {
    const works = site.works.filter((w) => w.room === place.id);
    return {
      place, works: [...works.filter((w) => w.featured), ...works.filter((w) => !w.featured)],
      shelf: place.walls.flatMap((w) => site.shelves[`${place.id}:${w.browse}`] ?? []), tracks: place.id === TRACKS_ROOM ? site.tracks : [],
      related: written.filter((o) => o.room === place.id && o.kind !== 'paper'),
    };
  });
}

/** How many things there are in it. */
export const total = (r: RoomInfo): number => r.works.length + r.tracks.length;

/** The one line about a thing: its note, unless that only makes sense in the game. */
export const lead = (w: SiteWork, lang: Lang): string => (w.plain ?? w.note)[lang];

/** Who made it. A name without a single letter in it, such as “……”, is nobody's. */
export const maker = (w: Work, lang: Lang): string => (w.by && /[\p{L}\p{N}]/u.test(w.by[lang]) ? w.by[lang] : '');

/** Who made it and when. */
export function byline(w: Work, lang: Lang): string {
  return [maker(w, lang), w.year ? String(w.year) : ''].filter(Boolean).join(lang === 'zh' ? '　' : ', ');
}

/** The colours of its paper cover: on the wall the same as in the game, and round again for the rest. */
export function paperOf(site: Site, w: Work): Colours {
  const papers = PAPERS[`${w.room}:${w.wall}`] ?? PAPERS['record-shop:west']!, wall = site.works.filter((o) => o.room === w.room && o.wall === w.wall);
  const order = [...wall.filter((o) => o.featured), ...wall.filter((o) => !o.featured)];
  return papers[Math.max(0, order.findIndex((o) => o.id === w.id)) % papers.length]!;
}

const parts = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** The same paper a little further from its ink, for lettering too small for the paper as it is. */
export function clearer({ paper, ink }: Pick<Colours, 'paper' | 'ink'>): string {
  const away = parts(ink).reduce((a, b) => a + b) > 382 ? 0 : 255;
  return `#${parts(paper).map((n) => Math.round(n + (away - n) * 0.13).toString(16).padStart(2, '0')).join('')}`;
}
