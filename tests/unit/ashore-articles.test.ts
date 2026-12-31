import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { articles, dateKey } from '../../src/ashore/articles.ts';
import { pictures } from '../../src/ashore/markdown.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import type { Needs } from '../../src/content/types.ts';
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
test('自我介绍和写给捡到的人不在列表里', () => {
  const ids = articles(real).map((o) => o.id), apart = ['introduction', 'rest', 'finder'];
  for (const id of apart) expect(ids).not.toContain(id);
  expect(ids.length).toBe(real.bottles.filter((b) => !apart.includes(b.id)).length + real.thoughts.length + real.works.filter((w) => w.text).length + real.posts.length);
});
test('瓶子和哪间房有关，由它什么时候漂来推出', () => {
  const needs: Record<string, Needs | undefined> = { a: { hasKey: 'workshop-key' }, b: { hasItem: 'kotori' }, c: { wall: 'record-shop' }, d: { seen: 'arcade:keeper' }, e: { been: 'corridor' }, f: { ended: true }, g: undefined };
  const site = { ...real, thoughts: [{ id: 'h', title: t, body }], bottles: Object.entries(needs).map(([id, n]) => ({ id, title: t, body, ...(n ? { needs: n } : {}) })) }, of = Object.fromEntries(articles(site).map((o) => [o.id, o.room]));
  expect(of).toMatchObject({ a: 'workshop', b: 'anime-room', c: 'record-shop', d: 'arcade', h: 'contemplation' }); for (const id of ['e', 'f', 'g']) expect(of[id], id).toBeUndefined();
});
test('每篇相关的是哪一件：作品、东西，或者整个栏目；说不出来的就不写', () => {
  const work = real.works.find((w) => w.room === 'workshop')!, needs: Record<string, Needs | undefined> = { a: { seen: `work:${work.id}` }, b: { hasItem: 'kotori' }, c: { hasItem: 'ros-car' }, d: { wall: 'record-shop' }, e: { ended: true }, f: { seen: 'work:gone' } };
  const of = Object.fromEntries(articles({ ...real, bottles: Object.entries(needs).map(([id, n]) => ({ id, title: t, body, ...(n ? { needs: n } : {}) })) }).map((o) => [o.id, o.about]));
  expect(of.a).toEqual({ name: work.title, room: 'workshop', hash: work.id }); expect(of.b).toMatchObject({ room: 'anime-room', hash: 'kotori' }); expect(of.c).toMatchObject({ hash: 'learning-ros2' });
  expect(of.d).toEqual({ name: { zh: '唱片', en: 'Records' }, room: 'record-shop', hash: '' }); expect(of.e).toBeUndefined(); expect(of.f).toBeUndefined();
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
test('文章：图片没读出来、文件名里有网址不认的字、多写了一行，都说清楚', () => {
  const body = (text: string) => errors({ 'posts/a.zh.md': { ...post('2027'), body: text } });
  for (const text of ['![图](屏幕截图 2027-01-15.png)', '![图]（p.jpg）', '![图] (p.jpg)', '![图][没有]']) expect(body(text), text).toMatch(/posts\/a\.zh\.md: 图片没有读出来.*空格.*半角/);
  for (const text of ['![图](a#1.jpg)', '![图](a%E0.jpg)', '![图](a?.jpg)']) expect(body(text), text).toMatch(/posts\/a\.zh\.md.*# \? %/);
  expect(body('真好！[链接](https://a.test) `![图](x y.png)` ![图](a%20b.png)')).toBe('');
  const more = errors({ 'posts/a.zh.md': post('2027', { draft: true }) }); expect(more).toMatch(/posts\/a\.zh\.md.*不认识 draft/); expect(more).not.toContain('开头要有');
});
test('文章的扩展名不对时说出来，不是悄悄不见；说明文件和系统自己的文件不管', () => {
  const dir = mkdtempSync(join(tmpdir(), 'posts-')); mkdirSync(join(dir, 'posts')); for (const f of ['README.txt', '.DS_Store', 'Thumbs.db']) writeFileSync(join(dir, 'posts', f), 'x'); expect(readContentDir(dir)).toEqual({});
  for (const f of ['a.zh.markdown', 'a.zh.MD', 'a.zh.md.txt', 'a.png']) { writeFileSync(join(dir, 'posts', f), 'x'); expect(() => readContentDir(dir), f).toThrow(new RegExp(`posts/${f.replaceAll('.', '\\.')}.*\\.md`)); rmSync(join(dir, 'posts', f)); }
  rmSync(dir, { recursive: true });
});
test('文章开头：前面有空行、看不见的 BOM、--- 后面多了空格，都读得出来', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ashore-')); mkdirSync(join(dir, 'posts'));
  for (const text of ['\uFEFF---\ndate: "2027"\n---\n正文', '\n\n--- \r\ndate: "2027"\r\n---\t\r\n正文']) { writeFileSync(join(dir, 'posts/a.zh.md'), text); expect(readContentDir(dir)).toEqual({ 'posts/a.zh.md': { meta: { date: '2027' }, body: '正文' } }); }
  rmSync(dir, { recursive: true });
});
test('两种语言合成一篇', () => {
  const got = validate({ ...files(), 'posts/a.zh.md': { ...post('2027'), body: '中文' }, 'posts/a.en.md': { ...post('2027'), body: 'English' } }).content!;
  expect(got.posts).toEqual([{ id: 'a', title: t, date: '2027', body: { zh: '中文', en: 'English' } }]);
});
test('正文里用到的图片，包括分开写地址的', () => expect(pictures('![a](x.png)\n\n- ![b][r]\n\n`![c](no.png)`\n\n[r]: y.jpg')).toEqual(['x.png', 'y.jpg']));
