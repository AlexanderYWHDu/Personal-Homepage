import '@fontsource-variable/noto-serif-sc';
import '@fontsource-variable/source-serif-4';
import '@fontsource-variable/source-serif-4/wght-italic.css';
import './ui/styles.css';
import { effect } from '@preact/signals';
import { render } from 'preact';
import raw from 'virtual:content';
import type { Content } from './content/types.ts';
import { createPlayer, follow } from './audio/player.ts';
import { createTide } from './audio/tide.ts';
import { createGame } from './game.ts';
import { letsIn } from './state/progress.ts';
import { App } from './ui/App.tsx';

const content: Content = raw;

function storage(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}

const game = createGame(content, storage(), (w) => {
  const link = w.links[0];
  if (link) window.open(link.url, '_blank', 'noopener');
}, navigator.language);

// ?lang=zh|en and ?place=<id> open the page somewhere particular, without the title screen.
const query = new URLSearchParams(location.search);
const lang = query.get('lang'), place = query.get('place');
if (lang === 'zh' || lang === 'en') game.setLang(lang);
if (place && letsIn(content, game.progress.value, place)) game.arrive(place);        // a link may not lead past a door that is still shut

effect(() => {
  document.documentElement.lang = game.lang.value === 'zh' ? 'zh-CN' : 'en';
  document.title = `${content.ui.title![game.lang.value]} · ${content.me.name}`;
});
const tide = createTide();
effect(() => tide.set(game.progress.value.sound && !game.track.value?.on));   // the sea steps aside while a track is on
const player = createPlayer({ done: (ok) => game.silence(ok), outside: (on) => { const now = game.track.value; if (now) game.track.value = { ...now, on }; } });
follow(game.track, (id) => `${import.meta.env.BASE_URL}songs/${content.tracks.find((o) => o.id === id)!.file}`, player);

function hasWebgl(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return gl !== null;
}
render(<App game={game} player={player} webgl={hasWebgl()} />, document.getElementById('app')!);
