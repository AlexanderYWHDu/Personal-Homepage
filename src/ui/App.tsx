import { useState } from 'preact/hooks';
import type { Game } from '../game.ts';
import { Character } from './Character.tsx';
import { Contact, NoWebgl } from './Contact.tsx';
import { Items } from './Items.tsx';
import { KeyFound } from './KeyFound.tsx';
import { MapView } from './MapView.tsx';
import { Place } from './Place.tsx';
import { Title } from './Title.tsx';

export function App({ game, webgl }: { game: Game; webgl: boolean }) {
  const [canDraw, setCanDraw] = useState(webgl);
  if (!canDraw) return <NoWebgl game={game} />;
  const screen = game.screen.value, panel = game.panel.value;
  return <>
    {screen === 'title' ? <Title game={game} />
      : screen === 'map' ? <MapView game={game} />
      : <Place game={game} onNoWebgl={() => setCanDraw(false)} />}
    {panel === 'key' && <KeyFound game={game} />}
    {panel === 'items' && <Items game={game} />}
    {panel === 'character' && <Character game={game} />}
    {panel === 'contact' && <Contact game={game} />}
  </>;
}
