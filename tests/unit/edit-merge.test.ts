import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { at, diff, json, plant, seqOf, uses, type Graph, type Json } from '../../tools/edit/graph.ts';
import { carry, changes, restore, restoreWhole } from '../../tools/edit/merge.ts';
import { apply, open } from '../../tools/edit/yaml.ts';

const t = (zh: string, en = `${zh} en`) => ({ zh, en }), line = (zh: string, who = 'narr') => ({ who, ...t(zh) });
const F = 'talks/t.yaml';
const text = (lines: Json[]) => JSON.stringify({ k: { start: { lines, choices: [{ ...t('走'), end: true }] } } });     // YAML reads JSON
const L = ['k', 'start', 'lines'];
let n = 0;
const name = () => `+${++n}`;
const base = () => open(F, text([line('甲'), line('乙'), line('丙')]));
const edit = (g: Graph, change: (g: Graph) => void) => { const c = structuredClone(g); change(c); return c; };
const set = (path: (string | number)[], v: string) => (g: Graph) => { g.nodes[at(g, path)!] = { v }; };
const listOf = (g: Graph, path = L) => g.nodes[at(g, path)!] as { seq: string[] };
const zh = (g: Graph) => (json(g, at(g, L)!) as { zh: string }[]).map((l) => l.zh);

test('别人在前面插了一句：改动落在原来那句上', () => {
  const b = base(), mine = edit(b, set([...L, 1, 'zh'], '乙改'));
  const r = carry(b, mine, open(F, text([line('新'), line('甲'), line('乙'), line('丙')])));
  expect(zh(r.now)).toEqual(['新', '甲', '乙改', '丙']); expect(r.clashes).toEqual([]);
});
test('那句也被别人改过：不写，两边都摆出来', () => {
  const b = base(), mine = edit(b, set([...L, 1, 'zh'], '乙改')), theirs = open(F, text([line('甲'), line('乙别人'), line('丙')]));
  const r = carry(b, mine, theirs);
  expect(zh(r.now)).toEqual(['甲', '乙别人', '丙']); expect(r.clashes).toMatchObject([{ path: [...L, '1', 'zh'], was: '乙', mine: '乙改', theirs: '乙别人' }]);
  const gone = carry(b, mine, open(F, text([line('甲'), line('丙')])));
  expect(zh(gone.now)).toEqual(['甲', '丙']); expect(gone.clashes[0]).toMatchObject({ mine: '乙改', theirs: undefined });
});
test('有两句一模一样：列表没变过才按位置接', () => {
  const b = open(F, text([line('……'), line('……')])), mine = edit(b, set([...L, 1, 'zh'], '……好'));
  expect(zh(carry(b, mine, open(F, text([line('……'), line('……')]))).now)).toEqual(['……', '……好']);
  const r = carry(b, mine, open(F, text([line('新'), line('……'), line('……')])));
  expect(zh(r.now)).toEqual(['新', '……', '……']); expect(r.clashes).toHaveLength(1);
});
test('加了一句：列表没被动过就接上，两边都动了就摆出来', () => {
  const b = base(), mine = edit(b, (g) => { listOf(g).seq.push(plant(g, line('丁'), name)); });
  const other = open(F, JSON.stringify({ k: { start: { lines: [line('甲'), line('乙'), line('丙')], choices: [{ ...t('走了'), end: true }] } } }));
  const r = carry(b, mine, other);
  expect(zh(r.now)).toEqual(['甲', '乙', '丙', '丁']); expect(json(r.now, at(r.now, ['k', 'start', 'choices', 0, 'zh'])!)).toBe('走了');
  const both = carry(b, mine, open(F, text([line('甲'), line('乙')])));
  expect(zh(both.now)).toEqual(['甲', '乙']); expect(both.clashes).toHaveLength(1); expect(both.clashes[0]!.path).toEqual(L);
  // their change to a line inside is not a change to the list
  const words = carry(b, mine, open(F, text([line('甲'), line('乙别人'), line('丙')])));
  expect(zh(words.now)).toEqual(['甲', '乙别人', '丙', '丁']); expect(words.clashes).toEqual([]);
});
test('既改了字又加了一句，又挪了位置，都接得上；没改过就是新的样子', () => {
  const b = base(), mine = edit(b, (g) => { set([...L, 2, 'zh'], '丙改')(g); const s = listOf(g).seq; s.unshift(plant(g, line('头'), name)); s.push(s.splice(1, 1)[0]!); });
  const r = carry(b, mine, open(F, `# 多了一行注释\n${text([line('甲'), line('乙'), line('丙')])}`));
  expect(zh(r.now)).toEqual(['头', '乙', '丙改', '甲']); expect(r.clashes).toEqual([]);
  const fresh = open(F, text([line('别')])); expect(carry(b, b, fresh)).toMatchObject({ now: fresh, clashes: [] });
});
test('加的、去掉的字段也接得上', () => {
  const b = open('works/a.yaml', 'id: a\nplain: { zh: 一, en: A }\n'), mine = edit(b, (g) => { const m = (g.nodes[''] as { map: Record<string, string> }).map; delete m.plain; m.mine = plant(g, t('好'), name); });
  const r = carry(b, mine, open('works/a.yaml', 'id: a\nyear: 2020\nplain: { zh: 一, en: A }\n'));
  expect(json(r.now, '')).toEqual({ id: 'a', year: 2020, mine: t('好') });
  expect(carry(b, mine, open('works/a.yaml', 'id: a\nplain: { zh: 二, en: A }\n')).clashes).toHaveLength(1);
});

const kinds = (a: Graph, b: Graph) => changes(a, b).map((c) => `${c.kind} ${c.path.at(-1)}`);
test('我改了什么：句子按内容对齐', () => {
  const b = base();
  expect(changes(b, b)).toEqual([]);
  const more = edit(b, (g) => { listOf(g).seq.unshift(plant(g, line('头'), name)); });
  expect(changes(b, more)).toMatchObject([{ kind: 'added', is: line('头') }]);
  expect(changes(b, edit(b, (g) => { listOf(g).seq.splice(0, 1); }))).toMatchObject([{ kind: 'gone', was: line('甲') }]);
  expect(changes(b, edit(more, (g) => { g.nodes[at(g, [...L, 2, 'zh'])!] = { v: '乙改' }; }))).toMatchObject([{ kind: 'added' }, { kind: 'text', was: '乙', is: '乙改' }]);
  expect(kinds(b, edit(b, (g) => { const s = listOf(g).seq; s.push(s.shift()!); }))).toEqual(['moved 2']);
  // the same after a save, when every line has a new number
  const saved = open(F, text([line('头'), line('甲'), { ...line('乙改'), en: '乙 en' }, line('丙')]));
  expect(changes(b, saved)).toMatchObject([{ kind: 'added', is: line('头') }, { kind: 'text', was: '乙', is: '乙改' }]);
});
test('共用的一句改了，只算一处', () => {
  const src = 'a:\n  start:\n    lines:\n      - &x { who: narr, zh: 甲, en: A }\n    choices: &c\n      - { zh: 走, en: Go, end: true }\nb:\n  start:\n    lines:\n      - *x\n    choices: *c\n';
  const b = open(F, src); expect(changes(b, edit(b, set(['b', 'start', 'lines', 0, 'zh'], '乙')))).toHaveLength(1);
});
test('每一种改动都能还原；全部还原以后和原来一样，共用关系也一样', () => {
  const real = readFileSync('content/talks/bookshop.yaml', 'utf8'), head = open(F, real), P = ['keeper', 'start'];
  const messy = edit(head, (g) => {
    set([...P, 'lines', 0, 'zh'], '改')(g);
    listOf(g, [...P, 'lines']).seq.splice(2, 1);
    listOf(g, [...P, 'lines']).seq.push(plant(g, line('新'), name));
    listOf(g, [...P, 'choices']).seq.splice(3, 1);                                   // the original of something others share
    const s = listOf(g, ['keeper', 'stamps', 'choices']).seq; s.push(s.shift()!);
    set(['keeper', 'whose', 'lines', 0, 'en'], 'other')(g);
  });
  for (const start of [messy, open(F, apply(F, real, diff(head, messy)))]) {
    let now = start, left = changes(head, now).length;
    expect(left).toBeGreaterThan(5);
    while (left) {
      const c = changes(head, now)[0]!, next = restore(head, now, c) ?? restoreWhole(head, now, c.path.slice(0, 2));
      const after = changes(head, next).length;
      expect(after, JSON.stringify(c)).toBeLessThan(left); now = next; left = after;
    }
    expect(json(now, '')).toEqual(parse(real));
    const share = (g: Graph) => Object.values(uses(g)).map((u) => u.length).filter((x) => x > 1).sort();
    expect(share(now)).toEqual(share(head));
  }
});
test('整段还原', () => {
  const b = base(), now = edit(b, (g) => { listOf(g).seq = [plant(g, line('全新'), name)]; });
  const back = restoreWhole(b, now, ['k', 'start']); expect(changes(b, back)).toEqual([]); expect(seqOf(back, at(back, L))).toHaveLength(3);
  const without = edit(b, (g) => { delete (g.nodes['/k'] as { map: Record<string, string> }).map.start; });
  expect(changes(b, restoreWhole(b, without, ['k', 'start']))).toEqual([]);
});
test('前面插了一句、那句又被改写：摆出来的是原来那句，不是同一个序号', () => {
  const b = base(), mine = edit(b, set([...L, 1, 'zh'], '乙改')), fresh = open(F, text([line('新'), line('甲'), { ...line('乙别人'), en: '乙 en' }, line('丙')]));
  const [c, ...more] = carry(b, mine, fresh).clashes; expect(more).toEqual([]); expect(c).toMatchObject({ path: [...L, '2', 'zh'], was: '乙', mine: '乙改', theirs: '乙别人', at: at(fresh, [...L, 2, 'zh']) });
  const gone = carry(b, mine, open(F, text([line('甲'), line('丙')]))).clashes; expect(gone).toHaveLength(1); expect(gone[0]).not.toHaveProperty('at');
});
test('谁说的也跟着原来那句，不落到新来的那句上', () => {
  const b = base(), mine = edit(b, set([...L, 0, 'who'], 'you')), r = carry(b, mine, open(F, text([line('新'), { ...line('甲别人'), en: '甲 en' }, line('丙')])));
  expect((json(r.now, at(r.now, L)!) as { who: string }[]).map((l) => l.who)).toEqual(['narr', 'you', 'narr']);
});
test('这边删掉的那句，那边刚改写过：不悄悄丢', () => {
  const b = base(), mine = edit(b, (g) => { listOf(g).seq.splice(1, 1); }), r = carry(b, mine, open(F, text([line('甲'), { ...line('乙别人'), en: '乙 en' }, line('丙')])));
  expect(zh(r.now)).toEqual(['甲', '乙别人', '丙']); expect(r.clashes).toHaveLength(1);
});
test('只差结尾的换行，不算别人改过', () => {
  const b = open('papers/a.zh.md', '一'), mine = edit(b, set(['body'], '一二')), r = carry(b, mine, open('papers/a.zh.md', '一\n')); expect(r.clashes).toEqual([]); expect(json(r.now, at(r.now, ['body'])!)).toBe('一二');
});
test('换了去处是一条，还原也是一起', () => {
  const b = open(F, JSON.stringify({ k: { start: { lines: [line('甲')], choices: [{ ...t('走'), end: true }] }, two: { lines: [line('乙')], choices: [{ ...t('好'), go: 'start' }] } } }));
  const now = edit(b, (g) => { const c = g.nodes[at(g, ['k', 'start', 'choices', 0])!] as { map: Record<string, string> }; delete c.map.end; c.map.go = plant(g, 'two', name); }), list = changes(b, now);
  expect(list).toMatchObject([{ kind: 'led', path: ['k', 'start', 'choices', '0', 'go'], was: true, is: 'two' }]); const back = restore(b, now, list[0]!)!; expect(json(back, back.root)).toEqual(json(b, b.root));
});
