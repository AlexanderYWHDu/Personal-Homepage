import type { Game } from '../game.ts';
import { Place } from './Place.tsx';
import { Title } from './Title.tsx';

export function App({ game }: { game: Game }) {
  switch (game.screen.value) {
    case 'title': return <Title game={game} />;
    case 'map': return <main class="map" data-testid="map" />;
    default: return <Place game={game} />;                       // the opening is the shore before you open your eyes
  }
}
