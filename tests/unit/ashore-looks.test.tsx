import { renderToString } from 'preact-render-to-string';
import { expect, test } from 'vitest';
import type { View } from '../../src/ashore/Document.tsx';
import { RoomPage } from '../../src/ashore/Room.tsx';
import { rooms } from '../../src/ashore/rooms.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Line, Site, Talk, Work } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';
import { PAPERS } from '../../src/rooms/papers.ts';

// The rooms as they are, with things of our own in them: what the owner puts there may change without a word here
const site = validate(readContentDir('content')).content!;
const LINES: Line[] = [{ who: 'narr', zh: '旁白的话', en: 'told' }, { who: 'picky', zh: '脑子里的话', en: 'thought' }];
const talk = (...names: string[]): Talk => Object.fromEntries(names.map((n) => [n, { lines: LINES.map((l) => ({ ...l, zh: `${l.zh}·${n}` })), choices: [] }]));
const thing = (kind: Work['kind'], room: string, id: string, more: Partial<Work> = {}): Work => ({ id, kind, room, wall: site.places.find((p) => p.id === room)!.walls[0]!.id, featured: true, title: { zh: `题${id}`, en: `T ${id}` }, by: { zh: '某人', en: 'Someone' }, links: [], note: { zh: '一句', en: 'a note' }, ...more });
/** That room's page, with these things in it and nothing else. */
function page(room: string, works: Work[], more: Partial<Site> = {}): string {
  const own: Site = { ...site, works, talks: { ...site.talks, ...Object.fromEntries(works.map((w) => [`work:${w.id}`, talk('start', 'how', 'state')])) }, ...more }, all = rooms(own);
  const view: View = { site: own, lang: 'zh', route: { kind: 'room', id: room }, root: '../../' };
  return renderToString(<RoomPage view={view} room={all.find((r) => r.place.id === room)!} all={all} />);
}
const times = (html: string, what: RegExp) => [...html.matchAll(new RegExp(what, 'g'))].length;

test('书店：每本一根书脊，写着书名，颜色是没有封面时的纸色', () => {
  const html = page('bookshop', [thing('book', 'bookshop', 'a'), thing('book', 'bookshop', 'b')]), papers = PAPERS['bookshop:west']!;
  expect(times(html, /data-pick="/)).toBe(2); expect(times(html, /class="spine"/)).toBe(2);
  papers.slice(0, 2).forEach((p, i) => expect(html).toMatch(new RegExp(`class="spine" style="[^"]*${p.paper}[^"]*"[^>]*><b>题${'ab'[i]}`)));
});
test('借书卡：借书人是说话的人，旁白占满一行；没有编出来的日期', () => {
  const html = page('bookshop', [thing('book', 'bookshop', 'a', { year: 1925 })]);
  expect(html).toMatch(/<caption>借书卡/); expect(times(html, /<th scope="col">(借书人|留言)</)).toBe(2);
  expect(html).toMatch(/<td colspan="2"[^>]*>旁白的话·start<\/td>/); expect(html).toMatch(/<th scope="row"[^>]*>挑剔<\/th><td>脑子里的话·start<\/td>/);
  expect(html.replace(/<footer.*/s, '').match(/(?<![#\d\w])\d{4}(?!\d)/g)).toEqual(['1925']); expect(html).not.toContain('·how');
});
