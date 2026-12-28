import type { Game } from '../game.ts';
import { Place } from './Place.tsx';

export function App({ game }: { game: Game }) {
  return game.screen.value === 'place' ? <Place game={game} /> : null;
}
