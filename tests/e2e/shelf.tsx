// A page for tests only: one full cabinet, with nothing else around it. Built by shelf.config.ts, never with the site.
import '../../src/ui/styles.css';
import { render } from 'preact';
import { validate } from '../../src/content/validate.ts';
import { createGame } from '../../src/game.ts';
import { Collection } from '../../src/ui/Collection.tsx';
import { useKeys } from '../../src/ui/keys.ts';
import { files } from '../unit/fixture.ts';

const count = Number(new URLSearchParams(location.search).get('n') ?? 40), sizes = ['600x900', '900x600', '800x800'];
const f = files();
f['works/b.yaml'] = { ...files()['works/a.yaml'], id: 'b', featured: false, title: { zh: '乙', en: 'B' }, image: '800x800-b.svg' };
f['shelves/shop.yaml'] = { x: Array.from({ length: count - 1 }, (_, i) => ({ name: { zh: `第 ${i + 2} 件`, en: `No. ${i + 2}` }, ...(i === 2 ? {} : { image: `${sizes[i % 3]}-${i}.svg` }) })) };
Object.assign(f['ui.yaml'], { cardBack: { zh: '前一张', en: 'Previous' }, cardOn: { zh: '后一张', en: 'Next one' } });
const game = createGame(validate(f).content!, null, () => {}, 'zh');
game.place.value = 'shop'; game.cabinet.value = 'shop:x'; game.screen.value = 'place'; game.panel.value = 'collection';

let turned = 0;
function Page() {
  useKeys(game, () => { turned++; });
  return game.panel.value === 'collection' ? <Collection game={game} /> : null;
}
Object.assign(window, { shelf: { get turned() { return turned; }, get talk() { return game.session.value?.talk ?? null; } } });
render(<Page />, document.getElementById('app')!);
