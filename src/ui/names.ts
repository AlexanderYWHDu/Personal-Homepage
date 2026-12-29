import type { Content, Lang, Text, Work } from '../content/types.ts';
import { meets, type Progress } from '../state/progress.ts';

export const say = (c: Content, key: string, lang: Lang): string => c.ui[key]?.[lang] ?? key;
export const workTitle = (w: Work, lang: Lang): string => (lang === 'zh' && w.kind !== 'project' && w.kind !== 'paper' ? `《${w.title.zh}》` : w.title[lang]);

/** What a place is called by now: some doors only say so once they have been opened. Nothing else may read a place's name. */
export function placeName(c: Content, p: Progress, placeId: string, lang: Lang): string {
  const o = c.places.find((x) => x.id === placeId);
  return o ? (o.before && !meets(c, p, o.before.until) ? o.before.name : o.name)[lang] : placeId;
}

/** What a clickable thing is called on its button and on the tag that follows the mouse. */
export function thingName(c: Content, p: Progress, talk: string, lang: Lang): string {
  const [place, id] = talk.split(':');
  if (place === 'work') { const w = c.works.find((o) => o.id === id); if (w) return workTitle(w, lang); }
  const door = c.places.find((o) => o.id === id);
  if (door && (place === 'place' || (place === 'corridor' && door.before && meets(c, p, door.before.until)))) return placeName(c, p, door.id, lang);
  if (id === 'keeper') { const k = c.keepers.find((o) => o.place === place); if (k) return k.name[lang]; }
  return say(c, talk, lang);
}

export interface Speaker { kind: string; name: Text | null; note?: string }
export function speaker(c: Content, who: string, lang: Lang): Speaker {
  if (who === 'narr') return { kind: 'narr', name: null };
  if (who === 'you') return { kind: 'you', name: c.ui.you! };
  const skill = c.skills.find((s) => s.id === who);
  if (skill) return { kind: `voice ${skill.stat}`, name: skill.name, note: `${say(c, skill.stat, lang)} ${skill.value}` };
  return { kind: 'keeper', name: c.keepers.find((k) => k.id === who)?.name ?? null };
}
