import { pathOf } from '../ashore/routes.ts';
import type { Game } from '../game.ts';

/** The page under ashore/ that goes with where you are: a room's own, or the front page for anywhere that has none. */
export function ashoreFrom(game: Game): string {
  const place = game.screen.value === 'place' ? game.content.places.find((p) => p.id === game.place.value && p.open && p.key) : undefined;
  return pathOf(place ? { kind: 'room', id: place.id } : { kind: 'home' }, game.lang.value);
}
