import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { inspect } from '../../src/content/check.ts';
import { parseTexts, readTexts } from '../../src/content/plugin.ts';
import { makeText, makeVersion, makeWork, slugOf, taken, type Draft, type Made } from '../../tools/edit/fresh.ts';
import { WORK_KINDS } from '../../tools/edit/pieces.ts';
import { TODO } from '../../tools/edit/words.ts';
import { open, write } from '../../tools/edit/yaml.ts';

const texts = readTexts('content'), files = Object.fromEntries(Object.entries(texts).map(([n, t]) => [n, open(n, t)]));
const errors = (m: Made) => { if ('wrong' in m) throw new Error(m.wrong); return inspect(parseTexts({ ...texts, ...Object.fromEntries(m.files.map((f) => [f.file, write(f.file, f.value)])) }), () => true).errors; };
/** The next number in line, whatever has been added since. */
const next = (start: RegExp) => Math.max(0, ...Object.keys(files).map((f) => Number(start.exec(f)?.[1] ?? 0))) + 1;
const work = { zh: '新的', en: 'Something New!', by: '某人', note: '一句', noteEn: '' };
const text = (over: Partial<Draft> = {}): Draft => ({ kind: 'post', title: { zh: '甲', en: '' }, date: '2027-01-15', body: { zh: '字', en: '' }, slug: 'rainy-days', ...over });

test('每一类作品加进去都成立，放在对的房间和墙上，不上墙', () => {
  for (const [kind] of WORK_KINDS) { const m = makeWork(files, { ...work, kind }, '2027-01-15'); expect(errors(m), kind).toEqual([]); const v = (m as { files: { value: Record<string, unknown> }[] }).files[0]!.value; expect(v).toMatchObject({ id: 'something-new', featured: false, links: [], added: '2027-01-15', note: { zh: '一句', en: `${TODO}一句` } }); expect('by' in v).toBe(kind !== 'project' && kind !== 'paper'); }
  expect(makeWork(files, { ...work, kind: 'novels' })).toMatchObject({ files: [{ file: `works/game-${next(/^works\/game-(\d+)-/)}-something-new.yaml`, value: { kind: 'game', room: 'arcade', wall: 'novels' } }] });
  expect(makeWork(files, { ...work, kind: 'album' })).toMatchObject({ files: [{ file: `works/${next(/^works\/(\d+)-/)}-something-new.yaml` }] });
  expect(makeWork(files, { ...work, kind: 'book', en: '' }, '2027-01-15')).toMatchObject({ key: 'work:work-2027-01-15' }); expect(makeWork(files, { ...work, kind: 'book', en: 'The Trial' })).toMatchObject({ key: 'work:the-trial-2' });
  expect(makeWork(files, { ...work, kind: 'book', by: ' ' })).toEqual({ wrong: '作者不能空着' }); expect(makeWork(files, { ...work, kind: 'paper', by: '' })).toHaveProperty('key');
});
test('文章、瓶子、短文放上去都成立；只写了一种语言就只有一份', () => {
  for (const kind of ['post', 'bottle', 'thought'] as const) for (const body of [{ zh: '字', en: '' }, { zh: '', en: 'words' }, { zh: '字\n\n二', en: 'words' }]) expect(errors(makeText(files, text({ kind, body }))), kind).toEqual([]);
  expect(makeText(files, text())).toMatchObject({ key: 'post:rainy-days', files: [{ file: 'posts/rainy-days.zh.md', value: { meta: { title: { zh: '甲', en: `${TODO}甲` }, date: '2027-01-15' }, body: '字\n' } }] });
  expect(makeText(files, text({ kind: 'bottle', date: '' }))).toMatchObject({ files: [{ file: `bottles/${next(/^bottles\/(\d+)-/)}-rainy-days.yaml` }] }); expect(JSON.stringify(makeText(files, text({ kind: 'bottle', date: '' })))).not.toMatch(/needs|date|draft/);
  expect(makeText(files, text({ slug: '' }), '2027-02-01')).toMatchObject({ key: 'post:2027-02-01' });
});
test('短名重了、写错了，当场说', () => {
  for (const slug of ['rules', 'introduction', 'self-control']) expect(makeText(files, text({ slug })), slug).toEqual({ wrong: '这个短名已经用过了，换一个' });
  for (const slug of ['Rainy', '雨天', 'a b', '-a', '../x']) expect(makeText(files, text({ slug })), slug).toHaveProperty('wrong');
  expect(makeText(files, text({ body: { zh: ' ', en: '' } }))).toHaveProperty('wrong'); expect(makeText(files, text({ date: '2027' }))).toHaveProperty('wrong'); expect(taken(files).size).toBeGreaterThan(30);
  expect([slugOf('Crime & Punishment'), slugOf('Émile’s Café'), slugOf('罪与罚'), slugOf('  ')]).toEqual(['crime-punishment', 'emiles-cafe', '', '']);
});
test('给论文补另一种语言', () => {
  const paper = readdirSync('content/papers').find((f) => f.endsWith('.en.md'))!, m = makeVersion(files, `papers/${paper}`, 'zh', '全文'); expect(m).toMatchObject({ files: [{ file: `papers/${paper.replace('.en.', '.zh.')}`, value: { body: '全文\n' } }] }); expect(errors(m)).toEqual([]); expect(readFileSync(`content/papers/${paper}`, 'utf8').length).toBeGreaterThan(100);
});
test('段首空的两格留着，前后的空行去掉', () => {
  for (const kind of ['post', 'bottle'] as const) expect(JSON.stringify(makeText(files, text({ kind, body: { zh: '\n \n　　第一段\n\n　　第二段\n\n', en: '' } }))), kind).toContain('"　　第一段\\n\\n　　第二段\\n"');
  expect(makeVersion(files, 'papers/self-control.en.md', 'zh', '\n　　全文 \n')).toMatchObject({ files: [{ value: { body: '　　全文\n' } }] });
});
