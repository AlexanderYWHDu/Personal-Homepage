import { expect, test } from 'vitest';
import { articles, dateKey, introduction } from '../../src/ashore/articles.ts';
import { pictures } from '../../src/ashore/markdown.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { files } from './fixture.ts';

const real = validate(readContentDir('content')).content!, t = { zh: '题', en: 'Title' }, body = { zh: '字', en: 'words' };
const post = (date: string, more = {}) => ({ meta: { title: t, date, ...more }, body: '正文' });
const errors = (more: Record<string, unknown>) => validate({ ...files(), ...more }).errors.join('\n');

test('日期认得出多少就用多少', () => {
  expect(['2027-01-15', '2026.10', '2026年10月3日', '2025', '2026 年秋天', '2026-13', '去年', undefined].map(dateKey))
    .toEqual([[2027, 1, 15], [2026, 10, 0], [2026, 10, 3], [2025, 0, 0], [2026, 0, 0], [2026, 0, 0], null, null]);
});
test('有日期的在前，新的在上；没日期的先瓶子再短文，各自倒着排', () => {
  const f = files();                                                           // comes with three undated bottles
  Object.assign(f, {
    'bottles/4.yaml': { id: 'b-month', title: t, date: '2026.10', body }, 'bottles/5.yaml': { id: 'b-year', title: t, date: '2026', body },
    'thoughts/1.yaml': { id: 't-one', title: t, body }, 'thoughts/2.yaml': { id: 't-two', title: t, body },
    'posts/long.zh.md': post('2027-01-15'), 'posts/lost.zh.md': post('去年'),
    'works/p.yaml': { id: 'essay', kind: 'paper', room: 'shop', featured: false, title: t, year: 2026, note: t }, 'papers/essay.en.md': 'Words.',
  });
  expect(articles(validate(f).content!).map((o) => o.id)).toEqual(['long', 'b-month', 'b-year', 'essay', 'lost', 'third', 'second', 'first', 't-two', 't-one']);
});
test('自我介绍和写给捡到的人不在列表里；真实内容里确实有这三只', () => {
  const ids = articles(real).map((o) => o.id);
  for (const id of ['introduction', 'rest', 'finder']) { expect(real.bottles.some((b) => b.id === id), id).toBe(true); expect(ids).not.toContain(id); }
  expect(introduction(real).map((b) => b.id)).toEqual(['introduction', 'rest']);
  expect(ids.length).toBe(real.bottles.length - 3 + real.thoughts.length + real.works.filter((w) => w.text).length + real.posts.length);
});
test('瓶子和哪间房有关，由它什么时候漂来推出', () => {
  const of = Object.fromEntries(articles(real).map((o) => [o.id, o.room]));
  expect(of).toMatchObject({ loop: 'record-shop', heads: 'workshop', car: 'workshop', kotori: 'anime-room', 'three-records': 'record-shop', 'self-control': 'contemplation', rules: 'contemplation' });
  expect(of.lately).toBeUndefined();
});
test('瓶子、短文、论文、文章的编号合在一起不能重复', () => {
  expect(errors({ 'thoughts/1.yaml': { id: 'first', title: t, body } })).toMatch(/thoughts\/1\.yaml.*first.*bottles\/1\.yaml/);
  expect(errors({ 'posts/first.zh.md': post('2027') })).toMatch(/posts\/first\.zh\.md.*first.*bottles\/1\.yaml/);
});
test('文章：格式错了指出文件和原因', () => {
  expect(errors({ 'posts/a.zh.md': { body: '没有头' } })).toMatch(/posts\/a\.zh\.md.*---/);
  expect(errors({ 'posts/a.zh.md': { meta: { title: t }, body: '字' } })).toMatch(/posts\/a\.zh\.md: date/);
  expect(errors({ 'posts/a.zh.md': { meta: { title: { zh: '只有中文' }, date: '2027' }, body: '字' } })).toMatch(/posts\/a\.zh\.md: title\.en/);
  expect(errors({ 'posts/A b.md': post('2027') })).toMatch(/posts\/A b\.md: 文件名/);
  expect(errors({ 'posts/a.zh.md': { ...post('2027'), body: ' ' } })).toMatch(/posts\/a\.zh\.md.*不能为空/);
  expect(errors({ 'posts/a.zh.md': post('2027'), 'posts/a.en.md': post('2028') })).toMatch(/posts\/a.*date.*不一样/);
  for (const src of ['https://a.test/x.png', '//a.test/x.png', '/x.png', '../x.png']) expect(errors({ 'posts/a.zh.md': { ...post('2027'), body: `![图](${src})` } }), src).toMatch(/posts\/a\.zh\.md.*public\/posts/);
  expect(errors({ 'posts/a.zh.md': { ...post('2027'), body: '![图](x.png) [外链](https://a.test)' } })).toBe('');
});
test('两种语言合成一篇', () => {
  const got = validate({ ...files(), 'posts/a.zh.md': { ...post('2027'), body: '中文' }, 'posts/a.en.md': { ...post('2027'), body: 'English' } }).content!;
  expect(got.posts).toEqual([{ id: 'a', title: t, date: '2027', body: { zh: '中文', en: 'English' } }]);
});
test('正文里用到的图片，包括分开写地址的', () => expect(pictures('![a](x.png)\n\n- ![b][r]\n\n`![c](no.png)`\n\n[r]: y.jpg')).toEqual(['x.png', 'y.jpg']));
