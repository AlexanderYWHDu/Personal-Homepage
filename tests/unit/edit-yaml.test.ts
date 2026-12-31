import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { parse } from 'yaml';
import { at, diff, json, uses, type Graph, type Json, type Op } from '../../tools/edit/graph.ts';
import { apply, open, write } from '../../tools/edit/yaml.ts';

const names = readdirSync('content', { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && /\.(yaml|md)$/.test(e.name))
  .map((e) => `${e.parentPath}/${e.name}`.replaceAll('\\', '/').replace(/^content\//, ''));
const real = Object.fromEntries(names.map((n) => [n, readFileSync(`content/${n}`, 'utf8')]));
const yamls = names.filter((n) => n.endsWith('.yaml'));

/** Lines of the one that are not in the other, both ways. */
function lines(a: string, b: string): { gone: string[]; come: string[] } {
  const A = a.split('\n'), B = b.split('\n');
  let s = 0, e = 0;
  while (s < A.length && s < B.length && A[s] === B[s]) s++;
  while (e < A.length - s && e < B.length - s && A[A.length - 1 - e] === B[B.length - 1 - e]) e++;
  return { gone: A.slice(s, A.length - e), come: B.slice(s, B.length - e) };
}
/** Which places hold the very same thing: `yaml` gives every alias the object it stands for. */
function sharing(v: unknown): string[] {
  const first = new Map<object, string>(), out: string[] = [];
  const walk = (o: unknown, path: string) => {
    if (!o || typeof o !== 'object') return;
    const seen = first.get(o);
    if (seen !== undefined) { out.push(`${path} = ${seen}`); return; }
    first.set(o, path);
    for (const [k, x] of Object.entries(o)) walk(x, `${path}/${k}`);
  };
  walk(v, '');
  return out;
}

test('原样写回，一个字节都不差', () => {
  expect(names.length).toBeGreaterThan(65);
  // an operation that changes nothing still goes through the whole of reading and writing
  for (const n of names) { const g = open(n, real[n]!), id = Object.keys(g.nodes).find((k) => 'v' in g.nodes[k]!)!; expect(apply(n, real[n]!, [{ set: id, to: (g.nodes[id] as { v: string }).v }]), n).toBe(real[n]); expect(apply(n, real[n]!, []), n).toBe(real[n]); }
});
test('图里的内容和文件里的一样', () => {
  for (const n of yamls) { const g = open(n, real[n]!); expect(json(g, g.root), n).toEqual(parse(real[n]!)); }
  const paper = names.find((n) => n.startsWith('papers/'))!, g = open(paper, real[paper]!);
  expect(json(g, g.root)).toEqual({ body: real[paper] });
});
test('改一句，只有那一行变；注释、引号和长文字末尾的换行照旧', () => {
  const go = (n: string, path: string[], to: string) => { const g = open(n, real[n]!); return lines(real[n]!, apply(n, real[n]!, [{ set: at(g, path)!, to }])); };
  expect(go('talks/bookshop.yaml', ['keeper', 'start', 'lines', '0', 'zh'], '门很轻。')).toEqual({ gone: ['        zh: 门很重，合上时却没有声音。屋里是蓝的，闻起来像旧纸、胶水和雨衣。'], come: ['        zh: 门很轻。'] });
  expect(go('ashore.yaml', ['hi', 'zh'], '嗨，').come).toEqual(['hi: { zh: 嗨，, en: "Hello," }']);
  expect(go('ashore.yaml', ['homeTitle', 'zh'], '唱片').come[0]).toMatch(/^homeTitle: \{ zh: 唱片, en: .* # 浏览器标签上/);
  const body = (parse(real['thoughts/02-rules.yaml']!) as { body: { zh: string } }).body.zh;
  expect(go('thoughts/02-rules.yaml', ['body', 'zh'], body.trimEnd().replace('两个小孩', '三个小孩'))).toEqual({ gone: ['    两个小孩走在路上，忽然都不踩砖缝了。谁也没说过什么，这算不算已经有了规则？'], come: ['    三个小孩走在路上，忽然都不踩砖缝了。谁也没说过什么，这算不算已经有了规则？'] });
});
test('什么字存进去，读出来还是什么字', () => {
  const odd = ['a: b', '冒号： 后面', 'x #不是注释', '# 开头', '"引号"', "'单引号'", '- 横杠', '{n} 只', '[1]', '【待译】好', '　全角开头', '🙂 emoji 👩‍🚀', 'yes', 'no', '~', 'null', '2026', '1:05', '1e3', ' 前后空格 ', '*星', '&和', '!叹', '%', '@', '`', '|', '>', '反斜\\杠', 'tab\t里', '行一\n行二', '行一\n\n  缩进的\n', '\n空行开头', 'é\u200b零宽'];
  for (const [n, path] of [['talks/bookshop.yaml', ['keeper', 'start', 'lines', '0', 'zh']], ['ashore.yaml', ['hi', 'zh']], ['ui.yaml', ['bottlesUnread', 'zh']]] as [string, string[]][]) {
    const id = at(open(n, real[n]!), path)!;
    for (const s of odd) { const next = open(n, apply(n, real[n]!, [{ set: id, to: s }])); expect(json(next, at(next, path)!), `${n} ${JSON.stringify(s)}`).toBe(s); }
  }
  for (const s of odd) { const g = open('works/a.yaml', write('works/a.yaml', { id: 'a', note: { zh: s, en: s } })); expect(json(g, g.root)).toEqual({ id: 'a', note: { zh: s, en: s } }); }
});
describe('共用的句子和选项：改、加、删、移，别处照旧', () => {
  test.each(yamls.filter((n) => /[&*]\w/.test(real[n]!) && n.startsWith('talks/')))('%s', (n) => {
    const text = real[n]!, g = open(n, text), used = uses(g);
    const lists = Object.keys(g.nodes).filter((id) => { const o = g.nodes[id]!; return 'seq' in o && (used[id]!.length > 1 || o.seq.some((i) => used[i]!.length > 1)); });
    expect(lists.length).toBeGreaterThan(0);
    // The object `yaml` itself hands out for that place: changing it changes every place that shares it
    const place = (v: any, id: string): any => id.split('/').slice(1).reduce((o, k) => o[k], v);
    let tried = 0;
    const check = (ops: Op[], hand: (v: unknown) => void, what: string) => {
      const want = parse(text) as unknown; hand(want);
      const got = parse(apply(n, text, ops)) as unknown;
      expect(got, what).toEqual(want); expect(sharing(got).length, what).toBe(sharing(want).length); tried++;
    };
    const added = { zh: '新的', en: 'New', end: true };
    for (const id of lists) {
      const items = (g.nodes[id] as { seq: string[] }).seq;
      check([{ list: id, to: [...items, { new: added }] }], (v) => place(v, id).push(structuredClone(added)), `${id} 加`);
      items.forEach((item, i) => {
        if (used[item]!.length < 2 && used[id]!.length < 2) return;
        check([{ list: id, to: items.filter((_, j) => j !== i) }], (v) => place(v, id).splice(i, 1), `${id} 删 ${i}`);
        if (i) { const to = [...items]; to.splice(i - 1, 0, ...to.splice(i, 1)); check([{ list: id, to }], (v) => { const a = place(v, id); a.splice(i - 1, 0, ...a.splice(i, 1)); }, `${id} 上移 ${i}`); }
        const words = at(g, [...item.split('/').slice(1), 'zh'])!;
        check([{ set: words, to: '改过' }], (v) => { place(v, item).zh = '改过'; }, `${item} 改字`);
      });
    }
    expect(tried).toBeGreaterThan(lists.length);
  }, 60_000);
  test('连着删掉所有原件，剩下的一处一处还在', () => {
    const text = 'a:\n  l: &all\n    - &x { zh: 甲, en: A }\n    - &y { zh: 乙, en: B }\nb:\n  l: *all\nc:\n  l:\n    - *y\n    - *x\n    - *y\n';
    const g = open('talks/t.yaml', text);
    const out = apply('talks/t.yaml', text, [{ put: '/a', key: 'l', to: [{ zh: '丙', en: 'C' }] }]);
    const x = { zh: '甲', en: 'A' }, y = { zh: '乙', en: 'B' };
    expect(parse(out)).toEqual({ a: { l: [{ zh: '丙', en: 'C' }] }, b: { l: [x, y] }, c: { l: [y, x, y] } });
    const two = apply('talks/t.yaml', text, [{ list: '/a/l', to: ['/a/l/1'] }]);
    expect(parse(two)).toEqual({ a: { l: [y] }, b: { l: [y] }, c: { l: [y, x, y] } });
    // the same item put back where it had been taken out: shared again, not copied
    const back = open('talks/t.yaml', two), xid = at(back, ['c', 'l', '1'])!;
    const three = parse(apply('talks/t.yaml', two, [{ list: at(back, ['a', 'l'])!, to: [xid, ...(back.nodes[at(back, ['a', 'l'])!] as { seq: string[] }).seq] }]));
    expect(three.a.l[0]).toBe(three.c.l[1]); expect(g.root).toBe('');
  });
  test('同一个锚名用过两次，也不会指错', () => {
    const text = 'a: &n { zh: 甲 }\nb: *n\nc: &n { zh: 乙 }\nd: *n\n', g = open('talks/t.yaml', text);
    expect(json(g, '')).toEqual({ a: { zh: '甲' }, b: { zh: '甲' }, c: { zh: '乙' }, d: { zh: '乙' } });
    expect(parse(apply('talks/t.yaml', text, [{ put: '', key: 'a', to: 1 }, { put: '', key: 'e', to: { zh: '丙' } }]))).toEqual({ a: 1, b: { zh: '甲' }, c: { zh: '乙' }, d: { zh: '乙' }, e: { zh: '丙' } });
  });
});
test('比出来的改动，写回去就是改过的样子', () => {
  const n = 'works/game-4-disco-elysium.yaml', base = open(n, real[n]!), now: Graph = structuredClone(base);
  const root = now.nodes[now.root] as { map: Record<string, string> };
  expect(diff(base, now)).toEqual([]);
  now.nodes[root.map.year!] = { v: 2020 };
  delete root.map.plain;
  root.map.mine = '+1'; now.nodes['+1'] = { map: { zh: '+2', en: '+3' } }; now.nodes['+2'] = { v: '好' }; now.nodes['+3'] = { v: 'Good' };
  const facts = now.nodes[root.map.facts!] as { seq: string[] }; facts.seq = [facts.seq[2]!, '+4', facts.seq[0]!];
  now.nodes['+4'] = { map: { label: '+1', text: '+1' } };
  const was = parse(real[n]!), good = { zh: '好', en: 'Good' }, want: Record<string, Json> = { ...was, year: 2020, mine: good, facts: [was.facts[2], { label: good, text: good }, was.facts[0]] };
  delete want.plain;
  expect(parse(apply(n, real[n]!, diff(base, now)))).toEqual(want);
});
test('新文件：长文字写成一块，文章的正文不动', () => {
  expect(write('bottles/16-x.yaml', { id: 'x', title: { zh: '一', en: 'One' }, body: { zh: '甲\n\n乙\n' } })).toBe('id: x\ntitle:\n  zh: 一\n  en: One\nbody:\n  zh: |\n    甲\n\n    乙\n');
  const post = write('posts/x.zh.md', { meta: { title: { zh: '题: 目', en: 'T' }, date: '2027-01-15' }, body: '正文\n\n---\n\n![图](a.jpg)\n' });
  expect(post).toBe('---\ntitle:\n  zh: "题: 目"\n  en: T\ndate: 2027-01-15\n---\n正文\n\n---\n\n![图](a.jpg)\n');
  const g = open('posts/x.zh.md', post), next = apply('posts/x.zh.md', post, [{ set: at(g, ['meta', 'title', 'zh'])!, to: '新题' }]);
  expect(lines(post, next)).toEqual({ gone: ['  zh: "题: 目"'], come: ['  zh: "新题"'] });
  expect(lines(post, apply('posts/x.zh.md', post, [{ set: '/body', to: '改\n\n---\n\n![图](a.jpg)' }]))).toEqual({ gone: ['正文'], come: ['改'] });
  expect(write('papers/x.zh.md', { body: '字\n' })).toBe('字\n');
});
