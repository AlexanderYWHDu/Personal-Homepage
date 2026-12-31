import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { stringify } from 'yaml';
import { inspect, TODO, untranslated } from '../../src/content/check.ts';
import { contentPlugin, parseTexts, readContentDir, readTexts } from '../../src/content/plugin.ts';
import { files } from './fixture.ts';

const root = mkdtempSync(join(tmpdir(), 'offshore-check-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
const put = (f: Record<string, unknown>) => { rmSync(join(root, 'content'), { recursive: true, force: true }); for (const [n, v] of Object.entries(f)) { const p = join(root, 'content', n); mkdirSync(join(p, '..'), { recursive: true }); writeFileSync(p, typeof v === 'string' ? v : stringify(v)); } };
type Hook = (this: object, ...a: unknown[]) => unknown;
function load(command: 'build' | 'serve') {
  const p = contentPlugin(root, true) as unknown as { configResolved: Hook; load: Hook };
  p.configResolved.call({}, { command });
  return () => p.load.call({ warn: () => {}, error: (e: string) => { throw new Error(e); } }, '\0virtual:content') as string;
}
test('还有没翻译的字：本机照常看，构建停下，说出是哪里', () => {
  const f = files(); f['ui.yaml'].next.en = `${TODO}继续`; put(f);
  expect(load('serve')()).toContain(TODO); expect(load('build')).toThrow(/ui\.yaml.*next.*还没翻译/);
  const g = files(); g['posts/a.en.md'] = `---\ntitle: { zh: 甲, en: A }\ndate: "2027-01-01"\n---\n${TODO}正文\n`; put(g);
  expect(load('build')).toThrow(/posts\/a\.en\.md.*还没翻译/); put(files()); expect(load('build')).not.toThrow();
  expect(untranslated({ 'a.yaml': { x: [{ en: '好' }, { en: `${TODO}甲` }] } })).toEqual(['a.yaml: x.1.en 还没翻译']);
});
test('读文件和解析分得开，合起来和原来一样', () => { put(files()); const dir = join(root, 'content'); expect(parseTexts(readTexts(dir))).toEqual(readContentDir(dir)); });
test('图片在不在，和内容一起查', () => {
  const f = files(); f['works/a.yaml'].image = 'a.jpg'; f['posts/a.zh.md'] = { meta: { title: { zh: '甲', en: 'A' }, date: '2027-01-01' }, body: '![图](b.jpg)' };
  const seen: string[] = [], r = inspect(f, (kind, name) => { seen.push(`${kind}/${name}`); return false; });
  expect(seen).toEqual(expect.arrayContaining(['covers/a.jpg', 'posts/b.jpg'])); expect(r.errors.join()).toMatch(/posts\/a\.zh\.md: public\/posts\/ 里找不到 b\.jpg/); expect(r.warnings.join()).toMatch(/works\/a.*a\.jpg/); expect(r.content).toBeUndefined();
  const ok = inspect(f, (kind) => kind === 'posts'); expect(ok.errors).toEqual([]); expect(ok.content!.works[0]!.image).toBeUndefined();
});
