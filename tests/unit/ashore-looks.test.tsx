import { renderToString } from 'preact-render-to-string';
import { expect, test } from 'vitest';
import type { View } from '../../src/ashore/Document.tsx';
import { RoomPage } from '../../src/ashore/Room.tsx';
import { rooms } from '../../src/ashore/rooms.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Lang, Site, SiteWork, Text } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';
import { PAPERS } from '../../src/rooms/papers.ts';

// The sections as they are, with things of our own in them: what the owner puts there may change without a word here
const site = validate(readContentDir('content')).content!, text = (s: string): Text => ({ zh: s, en: `${s} (en)` });
const ALL: Partial<SiteWork> = { about: [text('讲一。'), text('讲二。')], facts: [{ label: text('长度'), text: text('很长') }, { label: text('初版'), text: text('很早') }], mine: text('我说的') };
const thing = (kind: SiteWork['kind'], room: string, id: string, more: Partial<SiteWork> = {}): SiteWork => ({ id, kind, room, wall: site.places.find((p) => p.id === room)!.walls[0]!.id, featured: true, title: { zh: `题${id}`, en: `T ${id}` }, by: { zh: '某人', en: 'Someone' }, links: [], note: { zh: '原来那句', en: 'a note' }, ...more });
/** That section's page, with these things in it and nothing else. */
function page(room: string, works: SiteWork[], more: Partial<Site> = {}, lang: Lang = 'zh'): string {
  const own: Site = { ...site, works, ...more }, all = rooms(own), view: View = { site: own, lang, route: { kind: 'room', id: room }, root: '../../' };
  return renderToString(<RoomPage view={view} room={all.find((r) => r.place.id === room)!} all={all} />);
}
const times = (html: string, what: RegExp) => [...html.matchAll(new RegExp(what, 'g'))].length;
/** Each thing's own part of the page. */
const parts = (html: string) => html.split('<article').slice(1).map((s) => s.split('</article>')[0]!);
const inOrder = (html: string, ...all: string[]) => { const at = all.map((s) => html.indexOf(s)); expect(at, all.join(' ')).not.toContain(-1); expect(at).toEqual([...at].sort((a, b) => a - b)); };

const KINDS = [['album', 'record-shop'], ['book', 'bookshop'], ['film', 'screening-room'], ['anime', 'anime-room'], ['game', 'arcade'], ['project', 'workshop'], ['paper', 'contemplation']] as const;
for (const [kind, room] of KINDS) test(`${room}：那句话、讲什么、资料、我的话都在；什么都没写时不留空标题`, () => {
  const [full, bare] = parts(page(room, [thing(kind, room, 'a', { ...ALL, plain: text('平常话') }), thing(kind, room, 'b')])) as [string, string];
  inOrder(full, '讲一。', ...(kind === 'book' ? [] : ['长度', '很长', '初版']), '我说的'); for (const s of ['平常话', '讲二。', '长度', '很早', '我的话']) expect(full).toContain(s); expect(full).not.toContain('原来那句');
  expect(bare).toContain('原来那句'); expect(bare).not.toMatch(/我的话|全文|简介|讲什么|借书卡|摘要|<h3|<dl|<table|<details|class="(?:box|stats|legend|credits-roll|said)"/);
  expect(parts(page(room, [thing(kind, room, 'a', ALL)], {}, 'en'))[0]).toContain('讲一。 (en)');
});
test('栏目页：标题是栏目名，下面一句话；上一栏下一栏首尾相接', () => {
  const html = page('record-shop', []), last = page('composition-room', []); expect(html).toMatch(/<h1>唱片<\/h1><p>喜欢的唱片。<\/p>/); expect(html).toContain('还空着');
  expect(html).toMatch(/composition-room\/"><small>上一栏<\/small> 我的曲子<\/a>.*bookshop\/"><small>下一栏<\/small> 书<\/a>/); expect(last).toMatch(/record-shop\/"><small>下一栏<\/small> 唱片/);
});

test('书：每本一根书脊，写着书名，颜色是没有封面时的纸色', () => {
  const html = page('bookshop', [thing('book', 'bookshop', 'a'), thing('book', 'bookshop', 'b')]), papers = PAPERS['bookshop:west']!;
  expect(times(html, /data-pick="/)).toBe(2); expect(times(html, /class="spine"/)).toBe(2);
  papers.slice(0, 2).forEach((p, i) => expect(html).toMatch(new RegExp(`class="spine" style="[^"]*${p.paper}[^"]*"[^>]*><b>题${'ab'[i]}`)));
});
test('借书卡：资料一条一行，“讲什么”一行，“我的话”在最后', () => {
  const card = /<table class="card">.*<\/table>/s.exec(page('bookshop', [thing('book', 'bookshop', 'a', ALL)]))![0];
  expect([...card.matchAll(/<th scope="row">(.*?)<\/th>/g)].map((m) => m[1])).toEqual(['长度', '初版', '讲什么', '我的话']); expect(card).toContain('借书卡</caption>');
});

test('电影：字幕是“讲什么”，两种语言，没有说话的人；没写就没有字幕和按钮', () => {
  const [a, b] = parts(page('screening-room', [thing('film', 'screening-room', 'a', ALL), thing('film', 'screening-room', 'b')])) as [string, string];
  expect(a).toMatch(/<li><span class="first">讲一。<\/span><span class="second" lang="en">讲一。 \(en\)<\/span><\/li>/); expect(a).toContain('data-next'); expect(a).not.toMatch(/class="line|<b>[^<]*<\/b> ?讲/); expect(b).not.toMatch(/data-n(?:ow|ext)|data-script/);
});
test('电影：几部就几张票，没有空白的票', () => { for (const n of [1, 2, 3]) expect(times(page('screening-room', Array.from({ length: n }, (_, i) => thing('film', 'screening-room', `f${i}`))), /class="ticket"/)).toBe(n); });

test('游戏：先视觉小说后其他，各自先墙上后其余，编号连着排；空的一组没有标题', () => {
  const g = (id: string, wall: string, featured = true) => thing('game', 'arcade', id, { wall, featured }), html = page('arcade', [g('a', 'games'), g('b', 'novels', false), g('c', 'novels'), g('d', 'games', false)]);
  expect([...html.matchAll(/data-pick="(.)"/g)].map((m) => m[1])).toEqual(['c', 'b', 'a', 'd']); expect([...html.matchAll(/data-work="(.)"/g)].map((m) => m[1])).toEqual(['c', 'b', 'a', 'd']);
  expect([...html.matchAll(/class="no"[^>]*>(\d+)</g)].map((m) => m[1])).toEqual(['1', '2', '3', '4']); inOrder(html, '视觉小说</h2>', '其他游戏</h2>');
  const one = page('arcade', [g('a', 'games')]); expect(one).not.toContain('视觉小说</h2>'); expect(one).toContain('其他游戏</h2>');
  expect(page('arcade', [thing('game', 'arcade', 'a', { plain: text('平常话') })]).split('<article')[0]).toMatch(/class="note">平常话/);
});

test('项目：图纸分三段，没写的那段连标题都没有；没有链接就没有链接那一格', () => {
  const heads = (html: string) => [...html.matchAll(/<h3[^>]*>(.*?)<\/h3>/g)].map((m) => m[1]), said = { about: [text('甲')], state: [text('丙')] };
  const [a, b] = parts(page('workshop', [thing('project', 'workshop', 'a', { ...said, how: [text('乙')], links: [{ name: 'GitHub', url: 'https://example.test/' }] }), thing('project', 'workshop', 'b', said)])) as [string, string];
  expect(heads(a)).toEqual(['是什么', '怎么做', '做到哪一步']); expect(heads(b)).toEqual(['是什么', '做到哪一步']); inOrder(a, '甲', '乙', '丙'); expect(a).toContain('https://example.test/'); expect(b).not.toContain('class="links"');
});
test('项目：小车的画只跟着 ROS2 那张；没有这个项目，或者没有这件东西，就没有画', () => {
  const car = thing('project', 'workshop', 'learning-ros2'), other = thing('project', 'workshop', 'b'), html = page('workshop', [other, car]);
  expect(times(html, /item-ros-car\.webp/)).toBe(1); expect(html.split('id="learning-ros2"')[1]).toContain('item-ros-car.webp'); expect(html).toContain(`alt="${site.items.find((o) => o.id === 'ros-car')!.name.zh}"`);
  expect(page('workshop', [other])).not.toContain('item-ros-car'); expect(page('workshop', [car], { items: [] })).not.toContain('item-ros-car');
});

test('论文：装在画框里，细看有摘要和全文；没写摘要就没有那一段；随笔列在下面，没有抽屉', () => {
  const html = page('contemplation', [thing('paper', 'contemplation', 'a', { abstract: text('摘要的话'), text: { en: 'whole' } }), thing('paper', 'contemplation', 'b')], { thoughts: [{ id: 'one', title: text('短文'), body: text('字') }] }), [a, b] = parts(html) as [string, string];
  expect(times(html, /class="frame"/)).toBe(2); expect(a).toContain('摘要的话'); expect(a).toMatch(/href="[^"]*writing\/a\/"/); expect(b).not.toContain('class="abstract"'); expect(html).toMatch(/相关随笔<\/h2>.*writing\/one\/">短文/); expect(html).not.toMatch(/<details|remarks/);
});

test('动漫：每部一盘带子；小鸟在电视旁边，写着她是谁，通到 Rewrite；没有这件东西就没有她，一部动画也没有时她还在', () => {
  const doll = site.items.find((o) => o.id === 'kotori')!, a = thing('anime', 'anime-room', 'a'), game = site.works.find((w) => w.id === 'rewrite')!;
  expect(times(page('anime-room', [a, thing('anime', 'anime-room', 'b')]), /class="tape"/)).toBe(2);
  for (const works of [[a, game], [game]]) expect(page('anime-room', works)).toMatch(new RegExp(`<figure class="doll" id="kotori">.*item-kotori\\.webp.*arcade/#rewrite">${doll.plain!.zh}`));
  expect(page('anime-room', [a])).toContain(doll.plain!.zh); expect(page('anime-room', [a])).not.toContain('#rewrite'); expect(page('anime-room', [a], { items: [] })).not.toMatch(/doll|kotori/);
});

test('我的曲子：每首有自己的地址；键盘和耳机写着是什么；没有这两件就没有那一块', () => {
  const html = page('composition-room', []); for (const o of site.tracks) expect(html).toMatch(new RegExp(`<li id="${o.id}" data-track="${o.id}"`)); for (const id of ['midi', 'headphones']) expect(html).toContain(site.items.find((o) => o.id === id)!.plain!.zh);
  expect(page('composition-room', [], { items: [] })).not.toContain('instruments');
});
