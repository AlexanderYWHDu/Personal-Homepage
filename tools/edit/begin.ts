import type { Content, Lang } from '../../src/content/types.ts';
import { createGame, type Game } from '../../src/game.ts';
import type { Progress } from '../../src/state/progress.ts';

/** The game, standing where a talk takes place, with one of its passages just begun. It keeps no save. `after`: as somebody who has been everywhere and seen everything. */
export function begin(c: Content, { talk, node, after, lang }: { talk: string; node: string; after: boolean; lang: Lang }): Game {
  const g = createGame(c, null, (w) => { const l = w.links[0]; if (l) window.open(l.url, '_blank', 'noopener'); }, lang), [from, id] = talk.split(':');
  if (after) g.progress.value = { ...g.progress.value, started: true, ended: true, seen: Object.keys(c.talks), keys: c.keys.map((k) => k.id), visited: c.places.map((p) => p.id), bottles: c.bottles.map((b) => b.id), read: c.bottles.map((b) => b.id) } satisfies Progress;
  const place = from === 'work' ? c.works.find((w) => w.id === id)?.room : from;
  g.arrive(c.places.some((p) => p.id === place) ? place! : 'shore'); g.notices.value = [];
  if (c.talks[talk]?.[node]) { g.session.value = { talk, node, shown: 1 }; g.history.value = [{ run: 0, talk, node, line: 0 }]; }
  return g;
}
