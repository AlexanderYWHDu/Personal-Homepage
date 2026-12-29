import { renderToString } from 'preact-render-to-string';
import { expect, test } from 'vitest';
import { pick, step } from '../../src/ashore/client/picker.ts';
import type { View } from '../../src/ashore/Document.tsx';
import { Cover, Passage } from '../../src/ashore/parts.tsx';
import { RoomPage } from '../../src/ashore/Room.tsx';
import { rooms } from '../../src/ashore/rooms.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Work } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';
import { PAPERS } from '../../src/rooms/papers.ts';

const site = validate(readContentDir('content')).content!, all = rooms(site), base: View = { site, lang: 'zh', route: { kind: 'room', id: 'record-shop' }, root: '../../' };

test('网址里的编号认得就是它，认不得就是第一件', () => {
  expect(pick(['a', 'b'], '#b')).toBe('b'); for (const h of ['#zzz', '', '#', '#%E0%A4%A']) expect(pick(['a', 'b'], h), h).toBe('a');
  expect(pick([], '#a')).toBeUndefined();
});
test('方向键一件一件换，到头就停', () => {
  const at = (now: string, key: string) => step(['a', 'b', 'c'], now, key);
  expect([at('a', 'ArrowRight'), at('a', 'ArrowDown'), at('b', 'ArrowLeft'), at('b', 'ArrowUp'), at('a', 'ArrowLeft'), at('c', 'ArrowDown'), at('b', 'Home'), at('b', 'End'), at('b', 'x')]).toEqual(['b', 'b', 'a', 'a', 'a', 'c', 'a', 'c', 'b']);
});
test('没有封面是写着标题的色块，有封面用真图', () => {
  const w: Work = { ...site.works[0]!, id: 'one', kind: 'album', room: 'record-shop', wall: 'west', featured: true, title: { zh: '一张', en: 'One Record' } }, view: View = { ...base, site: { ...site, works: [w] } }; delete w.image;
  const plain = renderToString(<Cover view={view} work={w} />); expect(plain).toContain('One Record'); expect(plain).toContain(PAPERS['record-shop:west']![0]!.paper);
  const real = renderToString(<Cover view={view} work={{ ...w, image: 'a.jpg' }} />); expect(real).toMatch(/<img[^>]+src="\.\.\/\.\.\/covers\/a\.jpg"/); expect(real).toContain('alt="一张"');
});
test('每段话都写明谁说的，旁白除外', () => {
  const html = renderToString(<Passage view={base} lines={[{ who: 'narr', zh: '旁', en: 'n' }, { who: 'jazzy', zh: '话', en: 't' }, { who: 'picky', zh: '想', en: 'p' }]} />);
  expect(html).toMatch(/class="line narr">旁/); expect(html).toMatch(/line keeper"><b>爵士<\/b>/); expect(html).toMatch(/line voice mind"><b>挑剔<\/b>/);
});
test('一件也没有时写“还空着”；展柜里只有名字的也列出来', () => {
  const html = renderToString(<RoomPage view={base} room={{ ...all[0]!, works: [], shelf: [{ name: { zh: '一张没封面的', en: 'one' } }] }} all={all} />);
  expect(html).toContain('还空着'); expect(html).toContain('一张没封面的');
});
