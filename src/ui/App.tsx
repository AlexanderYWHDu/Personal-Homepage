import { useState } from 'preact/hooks';
import type { Player } from '../audio/player.ts';
import type { Game } from '../game.ts';
import { Bottles } from './Bottles.tsx';
import { Character } from './Character.tsx';
import { Contact, NoWebgl } from './Contact.tsx';
import { Items } from './Items.tsx';
import { KeyFound } from './KeyFound.tsx';
import { MapView } from './MapView.tsx';
import { NowPlaying } from './NowPlaying.tsx';
import { Paper } from './Paper.tsx';
import { Place } from './Place.tsx';
import { Thoughts } from './Thoughts.tsx';
import { Title } from './Title.tsx';
import { Toast } from './Toast.tsx';
import { Tracks } from './Tracks.tsx';
import { Voyage } from './Voyage.tsx';

export function App({ game, player, webgl }: { game: Game; player: Player; webgl: boolean }) {
  const [draws, setDraws] = useState<'yes' | 'never' | 'no more'>(webgl ? 'yes' : 'never');
  if (draws !== 'yes') return <NoWebgl game={game} lost={draws === 'no more'} />;
  const screen = game.screen.value, panel = game.panel.value;
  return <>
    {screen === 'title' ? <Title game={game} />
      : screen === 'map' ? <MapView game={game} />
      : <Place game={game} onNoWebgl={(lost) => { game.silence(); setDraws(lost ? 'no more' : 'never'); }} />}
    {panel === 'key' && <KeyFound game={game} />}
    {panel === 'items' && <Items game={game} />}
    <Toast game={game} />
    <NowPlaying game={game} player={player} />
    {panel === 'bottles' && <Bottles game={game} />}
    {panel === 'thoughts' && <Thoughts game={game} />}
    {panel === 'paper' && <Paper game={game} />}
    {panel === 'tracks' && <Tracks game={game} player={player} />}
    {panel === 'voyage' && <Voyage game={game} />}
    {panel === 'character' && <Character game={game} />}
    {panel === 'contact' && <Contact game={game} />}
  </>;
}
