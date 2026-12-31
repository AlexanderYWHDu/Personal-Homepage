import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { at, json, mapOf, seqOf, uses, valueOf, type Graph } from '../../tools/edit/graph.ts';
import { pathsOf } from '../../tools/edit/merge.ts';
import { fieldsOf, find, pieceAt, pieces } from '../../tools/edit/pieces.ts';
import { homes, passages, talkRoot, talksIn } from '../../tools/edit/talks.ts';
import { effectText, isStale, needsText, restale, tokens, TODO, wrong } from '../../tools/edit/words.ts';
import { open } from '../../tools/edit/yaml.ts';

const names = readdirSync('content', { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && /\.(yaml|md)$/.test(e.name)).map((e) => `${e.parentPath}/${e.name}`.replaceAll('\\', '/').replace(/^content\//, '')).sort();
const files: Record<string, Graph> = Object.fromEntries(names.map((n) => [n, open(n, readFileSync(`content/${n}`, 'utf8'))]));
/** A code, as opposed to words: something with a hyphen or a colon in small Latin letters. */
const CODE = /[a-z]+[-:][a-z]+|\.ya?ml|\bneeds\b/;

test('每一段对话都说得出怎么走到', () => {
  let all = 0;
  for (const n of names) for (const t of talksIn(files, n)) for (const p of passages(files, n, t)) { all++; expect(p.ways.length, `${n} ${t} ${p.name}`).toBeGreaterThan(0); expect(p.lost, `${n} ${t} ${p.name}`).toBe(false); expect(p.title).not.toMatch(CODE); }
  expect(all).toBeGreaterThan(200);
  const keeper = passages(files, 'talks/bookshop.yaml', 'keeper'), by = (k: string) => keeper.find((p) => p.name === k)!;
  expect(by('start').title).toBe('开头'); expect(by('back').title).toBe('和索引说过话以后，代替开头'); expect(by('whose').title).toMatch(/^选了“这是谁的店？”以后/);
});
test('走不到的段落标得出来；作品自动生成的段落只看', () => {
  const g = open('talks/shore.yaml', JSON.stringify({ x: { start: { lines: [], choices: [{ zh: '走', en: 'Go', end: true }] }, a: { lines: [], choices: [{ zh: '乙', en: 'b', go: 'b' }] }, b: { lines: [], choices: [{ zh: '甲', en: 'a', go: 'a' }] } } }));
  expect(passages({ ...files, 'talks/shore.yaml': g }, 'talks/shore.yaml', 'x').map((p) => p.lost)).toEqual([false, true, true]);
  const paper = names.find((n) => n.startsWith('works/paper-1'))!, p = passages(files, paper, 'talk');
  expect(p.map((o) => [o.name, !!o.generated])).toEqual([['start', false], ['abstract', true]]); expect(p[1]!.ways[0]!.text).toBe('看摘要。');
  const bare = open('works/z.yaml', JSON.stringify({ id: 'z', kind: 'book', links: [], note: { zh: '一句', en: 'one' } }));
  expect(passages({ ...files, 'works/z.yaml': bare }, 'works/z.yaml', 'talk')).toMatchObject([{ name: 'start', generated: { lines: [{ who: 'narr', zh: '一句' }] } }]);
});
test('每一种条件、每一种特殊选项都有平常的说法', () => {
  let needs = 0, special = 0;
  for (const g of Object.values(files)) for (const id of Object.keys(g.nodes)) {
    const m = mapOf(g, id), n = m.needs ?? m.until;
    if (n) { needs++; expect(needsText(json(g, n), files), JSON.stringify(json(g, n))).not.toMatch(CODE); expect(needsText(json(g, n), files)).toMatch(/以后$|的时候$/); }
    if ('zh' in m && ['gives', 'links', 'map', 'turn', 'bottles', 'enter', 'read', 'page'].some((k) => k in m)) { special++; expect(effectText(json(g, id), files)).toMatch(/^[^a-z]{3,}$/); }
    if ('zh' in m && ('go' in m || 'end' in m) && !('gives' in m)) expect(effectText(json(g, id), files)).toBeUndefined();
  }
  expect(needs).toBeGreaterThan(60); expect(special).toBeGreaterThan(20);
  expect(needsText({ hasKey: 'bookshop-key', seen: 'bookshop:ledger' }, files)).toBe('拿到书店的钥匙，并且看过登记簿以后');
  expect(needsText({ seen: 'record-shop:keeper', lacksKey: 'record-shop-key' }, files)).toBe('和爵士说过话以后，还没拿到唱片店的钥匙的时候');
  expect(effectText({ gives: 'fore-key', end: true }, files)).toBe('拿到船长室的钥匙');
});
test('不对的写法，用平常话说为什么', () => {
  expect(tokens('{n} 只没读过，{name}')).toEqual(['{n}']);
  expect(wrong('zh', '{n} 只没读过', '没读过')).toMatch(/\{n\}.*不能删/); expect(wrong('en', '{n} unread', '{n} {n}')).toMatch(/\{n\}/); expect(wrong('zh', '你好', '你好 {x}')).toMatch(/\{x\}/);
  expect(wrong('zh', '我是 {name}', '我是谁')).toBeUndefined(); expect(wrong('zh', '好', '更好')).toBeUndefined();
  expect(wrong('zh', '好', ' ')).toBe('中文不能空着'); expect(wrong('one', '好', '')).toBe('这一格不能空着');
  expect(wrong('length', '1:05', '1:5')).toMatch(/1:05/); expect(wrong('length', '1:05', '12:40')).toBeUndefined(); expect(wrong('length', '1:05', '')).toBeUndefined();
  expect(wrong('day', '2026-12-29', '2026-12')).toMatch(/日期要写全/); expect(wrong('day', '2026-12-29', '2026-02-30')).toMatch(/没有这一天/); expect(wrong('day', '', '2027-01-02')).toBeUndefined();
  expect(wrong('url', 'https://a.b', 'a.b')).toMatch(/https:\/\//); expect(wrong('url', 'https://a.b', 'mailto:a@b.c')).toBeUndefined(); expect(wrong('year', '2020', '二零')).toMatch(/四位数/); expect(wrong('year', '2020', '')).toBeUndefined(); expect(wrong('five', '3', '6')).toMatch(/1 到 5/);
});
test('改了中文没改英文，一直记着，直到英文改过', () => {
  const file = 'talks/t.yaml', at0 = (lines: { zh: string; en: string }[]) => open(file, JSON.stringify({ k: { lines } })), base = at0([{ zh: '甲', en: 'A' }, { zh: '乙', en: 'B' }]);
  const set = (g: Graph, i: number, l: string, v: string) => { const c = structuredClone(g); c.nodes[`/k/lines/${i}/${l}`] = { v }; return c; };
  const one = restale([], file, base, set(base, 0, 'zh', '甲改')); expect(one).toEqual([{ file, was: '甲', zh: '甲改', en: 'A' }]);
  expect(isStale(one, file, '甲改', 'A')).toBe(true); expect(isStale(one, file, '乙', 'B')).toBe(false);
  const two = restale(one, file, set(base, 0, 'zh', '甲改'), set(base, 0, 'zh', '甲再改')); expect(two).toEqual([{ file, was: '甲', zh: '甲再改', en: 'A' }]);
  expect(restale(two, file, set(base, 0, 'zh', '甲再改'), base)).toEqual([]);
  expect(restale(two, file, set(base, 0, 'zh', '甲再改'), set(set(base, 0, 'zh', '甲再改'), 0, 'en', 'A2'))).toEqual([]);
  expect(restale(two, file, at0([{ zh: '头', en: 'H' }, { zh: '甲再改', en: 'A' }]), at0([{ zh: '头', en: 'H' }, { zh: '甲再改', en: 'A' }]))).toEqual(two);       // it has moved: still known
  expect(restale(two, 'talks/other.yaml', base, base)).toEqual(two);
  expect(restale([], file, set(base, 0, 'en', `${TODO}甲`), set(set(base, 0, 'en', `${TODO}甲`), 0, 'zh', '新'))).toEqual([]);
});
test('网站上的每一处文字都在恰好一份里，也都有格子可以改', () => {
  const list = pieces(files), missing: string[] = [];
  expect(new Set(list.map((p) => p.key)).size).toBe(list.length);
  for (const p of list) { expect(p.title, p.key).toBeTruthy(); expect(`${p.section} ${p.group ?? ''} ${p.title}`, p.key).not.toMatch(CODE); }
  for (const n of names) {
    const g = files[n]!, used = uses(g), paths = pathsOf(g);
    for (const id of Object.keys(g.nodes)) {
      const m = mapOf(g, id), words = 'zh' in m || 'en' in m || (n.endsWith('.md') && id === '/body');
      if (!words || !used[id]) continue;
      const piece = list.find((p) => p.key === pieceAt(files, n, paths[id]!));
      if (!piece) { missing.push(`${n} ${id}`); continue; }
      const root = talkRoot(n, paths[id]!);
      if (!root && !fieldsOf(piece, files).some((s) => s.file === n && covers(g, s.at, s.fields, id))) missing.push(`${n} ${id} 没有格子`);
    }
  }
  expect(missing).toEqual([]);
});
/** Whether one of a section's fields shows the node. */
function covers(g: Graph, root: string, fields: { key: string; as: string; row?: { key: string }[] }[], id: string): boolean {
  return fields.some((f) => { const c = f.key === '' ? root : mapOf(g, root)[f.key]; return c !== undefined && (c === id || (f.as === 'list' && seqOf(g, c).some((o) => o === id || f.row!.some((r) => mapOf(g, o)[r.key] === id)))); });
}
test('输入半句话，找得到出处', () => {
  const hit = find(files, '门很重'); expect(hit).toHaveLength(1); expect(hit[0]).toMatchObject({ piece: 'talk:bookshop:keeper', file: 'talks/bookshop.yaml', path: ['keeper', 'start', 'lines', '0', 'zh'] });
  expect(find(files, 'shuts without a SOUND')[0]!.piece).toBe('talk:bookshop:keeper');
  expect(find(files, `我叫 ${valueOf(files['me.yaml']!, '/name')}`).map((h) => h.piece)).toContain('bottle:introduction');
  const shared = find(files, '“你有没有见过一把钥匙？”').filter((h) => h.file === 'talks/bookshop.yaml'); expect(shared).toHaveLength(1);
  expect(find(files, '  ')).toEqual([]); expect(find(files, '船到桥头自然直啊啊')).toEqual([]);
  expect(find(files, '极乐迪斯科').length).toBeGreaterThan(1);
});
test('共用的一句，说得出还有哪几段在用', () => {
  const n = 'talks/bookshop.yaml', g = files[n]!, h = homes(g, n), id = at(g, ['keeper', 'start', 'choices', 2])!;
  expect(h[id]!.length).toBeGreaterThan(2); expect(h[id]!.every((o) => o.talk === 'keeper')).toBe(true);
  const list = at(g, ['keeper', 'start', 'choices'])!; expect(h[list]!.map((o) => o.node)).toEqual(expect.arrayContaining(['start', 'back']));
  expect(Object.values(h).some((o) => new Set(o.map((x) => x.talk)).size > 1)).toBe(true);
});
