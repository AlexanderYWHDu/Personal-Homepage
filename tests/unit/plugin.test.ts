import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { stringify } from 'yaml';
import { contentPlugin, readContentDir } from '../../src/content/plugin.ts';
import { files } from './fixture.ts';

const root = mkdtempSync(join(tmpdir(), 'offshore-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
const put = (name: string, text: string) => { const f = join(root, 'content', name); mkdirSync(join(f, '..'), { recursive: true }); writeFileSync(f, text); };

test('YAML 语法错误写出是哪个文件、哪一行', () => {
  put('talks/bad.yaml', 'a:\n  zh: 好\n  en: "没有关上\n');
  expect(() => readContentDir(join(root, 'content'))).toThrow(/talks\/bad\.yaml[\s\S]*line \d/); rmSync(join(root, 'content'), { recursive: true });
});
test('瓶子和短文的图片缺了，都提醒，并且先不显示', () => {
  const text = { zh: '字', en: 'words' }; const f = files(); f['bottles/pic.yaml'] = { id: 'pic', title: text, body: text, image: 'no-bottle.webp' }; f['thoughts/pic.yaml'] = { id: 'pic-too', title: text, body: text, image: 'no-thought.webp' };
  for (const [name, v] of Object.entries(f)) put(name, typeof v === 'string' ? v : stringify(v));
  const warned: string[] = [], load = contentPlugin(root).load as unknown as (this: object, id: string) => string;
  const out = load.call({ warn: (w: string) => warned.push(w), error: (e: string) => { throw new Error(e); } }, '\0virtual:content');
  expect(warned.join('\n')).toMatch(/bottles\/pic.*no-bottle\.webp/); expect(warned.join('\n')).toMatch(/thoughts\/pic.*no-thought\.webp/); expect(out).not.toMatch(/no-bottle|no-thought/);
});
test('靠岸自己的文字不进游戏，只在 virtual:site 里', () => {
  const f = files(); f['ashore.yaml'] = { only: { zh: '只在岸上', en: 'ashore only' } }; put('posts/long.zh.md', '---\ntitle: { zh: 长, en: Long }\ndate: "2027"\n---\n只在岸上的正文\n');
  for (const [name, v] of Object.entries(f)) put(name, typeof v === 'string' ? v : stringify(v));
  const warned: string[] = [], ctx = { warn: (w: string) => warned.push(w), error: (e: string) => { throw new Error(e); } }, load = (id: string, quiet = false) => (contentPlugin(root, quiet).load as unknown as (this: object, id: string) => string).call(ctx, `\0${id}`);
  expect(load('virtual:content')).not.toMatch(/ashore only|"copy"|"posts"|只在岸上的正文/); expect(load('virtual:site')).toMatch(/ashore only/); expect(load('virtual:site')).toMatch(/只在岸上的正文/);
  warned.length = 0; load('virtual:site', true); expect(warned).toEqual([]);
});
test('文章里的图片放漏了：构建停下，说清楚是哪一篇、哪一张', () => {
  for (const [name, v] of Object.entries(files())) put(name, typeof v === 'string' ? v : stringify(v));
  const load = () => (contentPlugin(root, true).load as unknown as (this: object, id: string) => string).call({ warn: () => {}, error: (e: string) => { throw new Error(e); } }, '\0virtual:site');
  const head = (more = '') => `---\ntitle: { zh: 长, en: Long }\ndate: "2027"\n${more}---\n`;
  put('posts/long.zh.md', `${head()}![图](gone.png)\n`); expect(load).toThrow(/posts\/long\.zh\.md.*public\/posts\/.*gone\.png/);
  put('posts/long.zh.md', `${head('image: head.png\n')}字\n`); expect(load).toThrow(/posts\/long.*head\.png/);
  put('../public/posts/head.png', 'x'); expect(load()).toContain('head.png');
});
