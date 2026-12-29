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

test('工作室：蓝图分三段，没写的那段连标题都没有；没有链接就没有链接那一格', () => {
  const works = [thing('project', 'workshop', 'a', { links: [{ name: 'GitHub', url: 'https://example.test/' }] }), thing('project', 'workshop', 'b')], heads = (html: string) => [...html.matchAll(/<h3[^>]*>(.*?)<\/h3>/g)].map((m) => m[1]);
  const html = page('workshop', works, { talks: { ...site.talks, 'work:a': talk('start', 'how', 'state'), 'work:b': talk('start', 'state', 'more') } }), [a, b] = html.split('<article').slice(1) as [string, string];
  expect(heads(a)).toEqual(['是什么', '怎么做', '做到哪一步']); expect(heads(b.split('</article>')[0]!)).toEqual(['是什么', '做到哪一步']); expect(b).not.toContain('·more');
  expect(a).toContain('https://example.test/'); expect(b).not.toContain('class="links"');
});
test('工作室：小车的画只跟着 ROS2 那张；没有这个项目，或者没有这件东西，就没有画', () => {
  const car = thing('project', 'workshop', 'learning-ros2'), other = thing('project', 'workshop', 'b'), html = page('workshop', [other, car]);
  expect(times(html, /item-ros-car\.webp/)).toBe(1); expect(html.split('id="learning-ros2"')[1]).toContain('item-ros-car.webp'); expect(html).toContain(`alt="${site.items.find((o) => o.id === 'ros-car')!.name.zh}"`);
  expect(page('workshop', [other])).not.toContain('item-ros-car'); expect(page('workshop', [car], { items: [] })).not.toContain('item-ros-car');
});

test('游戏厅：先读的后打的，各自先墙上后其余，编号连着排；空的一组没有标题', () => {
  const g = (id: string, wall: string, featured = true) => thing('game', 'arcade', id, { wall, featured }), html = page('arcade', [g('a', 'games'), g('b', 'novels', false), g('c', 'novels'), g('d', 'games', false)]);
  expect([...html.matchAll(/data-pick="(.)"/g)].map((m) => m[1])).toEqual(['c', 'b', 'a', 'd']); expect([...html.matchAll(/data-work="(.)"/g)].map((m) => m[1])).toEqual(['c', 'b', 'a', 'd']);
  expect([...html.matchAll(/class="no"[^>]*>(\d+)</g)].map((m) => m[1])).toEqual(['1', '2', '3', '4']); expect(html.indexOf('读的</h2>')).toBeLessThan(html.indexOf('打的</h2>')); expect(html).toContain('读的</h2>');
  const one = page('arcade', [g('a', 'games')]); expect(one).not.toContain('读的</h2>'); expect(one).toContain('打的</h2>');
});

test('沉思阁：三只抽屉，“未回答”里是全部短文，“已回答”是空的，“不该问”只有一句话；没有短文就写还空着', () => {
  const piece = (id: string) => ({ id, title: { zh: `短文${id}`, en: id }, body: { zh: '正文', en: 'words' } });
  for (const n of [0, 1, 20]) {
    const html = page('contemplation', [thing('paper', 'contemplation', 'a')], { thoughts: Array.from({ length: n }, (_, i) => piece(`t${i}`)) }), drawers = html.split('<details').slice(1).map((d) => d.split('</details>')[0]!);
    expect(drawers.map((d) => /<summary[^>]*>(?:<[^>]+>)*([^<]+)/.exec(d)![1])).toEqual(['已回答', '未回答', '不该问']); expect(drawers[0]).toContain('空的。'); expect(times(drawers[1]!, /<a href="[^"]*writing\/t\d+\/"/)).toBe(n);
    if (!n) expect(drawers[1]).toContain('还空着'); expect(drawers[2]).toContain('这只要到岛上才打得开。'); expect(times(html, /writing\/t0\//)).toBe(n ? 1 : 0);
  }
});
test('沉思阁：论文没写对话，简介只出现一次，右边那栏不留空', () => {
  const w = thing('paper', 'contemplation', 'a', { note: { zh: '只说一次', en: 'once' } }), own = { ...site.talks, 'work:a': { start: { lines: [{ who: 'narr', ...w.note }], choices: [] } } }, html = page('contemplation', [w], { talks: own });
  expect(times(html, /只说一次/)).toBe(1); expect(html).not.toContain('class="remarks"');
});
test('沉思阁：论文装在画框里，细看有摘要和对话；没写摘要就没有那一段', () => {
  const html = page('contemplation', [thing('paper', 'contemplation', 'a', { abstract: { zh: '摘要的话', en: 'x' }, text: { en: 'whole' } }), thing('paper', 'contemplation', 'b')]), [a, b] = html.split('<article').slice(1) as [string, string];
  expect(times(html, /class="frame"/)).toBe(2); expect(a).toContain('摘要的话'); expect(a).toMatch(/href="[^"]*writing\/a\/"/); expect(a).toContain('脑子里的话·start'); expect(b.split('</article>')[0]).not.toContain('class="abstract"');
});

test('动漫房：每部一盘带子；对话是“下集预告”', () => {
  const html = page('anime-room', [thing('anime', 'anime-room', 'a'), thing('anime', 'anime-room', 'b')]);
  expect(times(html, /class="tape"/)).toBe(2); expect(times(html, /下集预告<\/h3>/)).toBe(2); expect(html).toContain('脑子里的话·start');
});
test('动漫房：小鸟在电视旁边，点开是她在道具栏里的那句话；没有这件东西就没有她，一部动画也没有时她还在', () => {
  const doll = site.items.find((o) => o.id === 'kotori')!, a = thing('anime', 'anime-room', 'a');
  for (const works of [[a], []]) { const html = page('anime-room', works); expect(html).toMatch(new RegExp(`<details class="doll">.*item-kotori\\.webp.*${doll.name.zh}.*${doll.memory.zh}`)); }
  expect(page('anime-room', [a], { items: [] })).not.toMatch(/doll|kotori/);
});
