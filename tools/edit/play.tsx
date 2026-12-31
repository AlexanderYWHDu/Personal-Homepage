import '@fontsource-variable/noto-serif-sc';
import '@fontsource-variable/source-serif-4';
import '@fontsource-variable/source-serif-4/wght-italic.css';
import '../../src/ui/styles.css';
import { effect } from '@preact/signals';
import { render } from 'preact';
import raw from 'virtual:content';
import type { Content } from '../../src/content/types.ts';
import { createPlayer, follow } from '../../src/audio/player.ts';
import { readerLang } from '../../src/state/lang.ts';
import { App } from '../../src/ui/App.tsx';
import { begin } from './begin.ts';

// One passage of a talk, played from its first line, in a visit that nobody remembers
const content: Content = raw, query = new URLSearchParams(location.search), lang = query.get('lang') === 'en' ? 'en' : query.get('lang') === 'zh' ? 'zh' : readerLang(null);
const game = begin(content, { talk: query.get('talk') ?? '', node: query.get('node') ?? 'start', after: query.has('after'), lang });
const player = createPlayer({ done: (ok) => game.silence(ok), outside: (on) => { const now = game.track.value; if (now) game.track.value = { ...now, on }; } });
follow(game.track, (id) => `/songs/${content.tracks.find((o) => o.id === id)!.file}`, player);
effect(() => { document.documentElement.lang = game.lang.value === 'zh' ? 'zh-CN' : 'en'; document.title = '看效果'; });

const other = new URL(location.href);
if (query.has('after')) other.searchParams.delete('after'); else other.searchParams.set('after', '');
render(<>
  <App game={game} player={player} webgl />
  <a href={other.href} style="position: fixed; z-index: 50; left: 12px; bottom: 12px; padding: 5px 12px; background: #0c1a20; color: #f2ead6; border: 1px solid #ffbf6b; border-radius: 4px; font: 14px/1.6 var(--serif)">{query.has('after') ? '现在：什么都看过以后。换成第一次来' : '现在：第一次来。换成什么都看过以后'}</a>
</>, document.getElementById('app')!);
