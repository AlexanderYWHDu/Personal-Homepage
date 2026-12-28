import type { Content, Lang } from '../content/types.ts';
import { workTitle } from './names.ts';

/** One thing in a cabinet. `image` is a full path; `talk` is what it has to say when picked up. */
export interface Card { name: string; image?: string; talk?: string }

const at = (folder: string, file: string | undefined) => (file ? { image: `${import.meta.env.BASE_URL}${folder}/${file}` } : {});

/** What the cabinet of `place` holds: works that are not on the wall first, then whatever its shelf file lists. */
export function cards(c: Content, place: string, lang: Lang): Card[] {
  const browse = c.places.find((p) => p.id === place)?.browse;
  if (!browse) return [];
  return [
    ...c.works.filter((w) => w.room === place && !w.featured).map((w) => ({ name: workTitle(w, lang), ...at('covers', w.image), ...(`work:${w.id}` in c.talks ? { talk: `work:${w.id}` } : {}) })),
    ...(c.shelves[`${place}:${browse}`] ?? []).map((s) => ({ name: s.name[lang], ...at('shelves', s.image) })),
  ];
}
