// A page for tests only: one full cabinet, with nothing else around it. Built by shelf.config.ts, never with the site.
import '../../src/ui/styles.css';
import { render } from 'preact';
import { validate } from '../../src/content/validate.ts';
import { createGame } from '../../src/game.ts';
import { Collection } from '../../src/ui/Collection.tsx';
import { useKeys } from '../../src/ui/keys.ts';
import { Voyage } from '../../src/ui/Voyage.tsx';
import { files } from '../unit/fixture.ts';

const asked = new URLSearchParams(location.search), voyage = asked.get('voyage'), count = Number(asked.get('n') ?? 40), sizes = ['600x900', '900x600', '800x800'];
const f = files();
f['works/b.yaml'] = { ...files()['works/a.yaml'], id: 'b', featured: false, title: { zh: '乙', en: 'B' }, image: '800x800-b.svg' };
f['shelves/shop.yaml'] = { x: Array.from({ length: count - 1 }, (_, i) => ({ name: { zh: `第 ${i + 2} 件`, en: `No. ${i + 2}` }, ...(i === 2 ? {} : { image: `${sizes[i % 3]}-${i}.svg` }) })) };
Object.assign(f['ui.yaml'], { cardBack: { zh: '前一张', en: 'Previous' }, cardOn: { zh: '后一张', en: 'Next one' } });
const LONG = { zh: '一个名字长到写不进一行的港口，在一条同样长的海岸线上，隔着三座桥和两个渡口，要转四趟车才到得了的那一边', en: 'A harbour with a name too long for one line, on a coast that is just as long, past three bridges and two ferries, on the far side' };
if (voyage) f['me.yaml'] = { name: 'N', ...(voyage === 'from' ? { from: LONG } : {}), ...(voyage === 'date' ? { date: '2026.10' } : {}) };
const game = createGame(validate(f).content!, null, () => {}, asked.get('lang') === 'en' ? 'en' : 'zh');
game.place.value = 'shop'; game.cabinet.value = 'shop:x'; game.screen.value = 'place'; game.panel.value = voyage ? 'voyage' : 'collection';

let turned = 0;
function Page() {
  useKeys(game, () => { turned++; });
  return game.panel.value === 'collection' ? <Collection game={game} /> : game.panel.value === 'voyage' ? <Voyage game={game} /> : null;
}
Object.assign(window, { shelf: { get turned() { return turned; }, get talk() { return game.session.value?.talk ?? null; } } });
render(<Page />, document.getElementById('app')!);
