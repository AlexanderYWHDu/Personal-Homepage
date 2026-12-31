import { expect, test } from 'vitest';
import { readTexts } from '../../src/content/plugin.ts';
import { at, plant } from '../../tools/edit/graph.ts';
import { changes } from '../../tools/edit/merge.ts';
import { place, words } from '../../tools/edit/page/say.ts';
import type { Files } from '../../tools/edit/words.ts';
import { open } from '../../tools/edit/yaml.ts';

const files: Files = Object.fromEntries(Object.entries(readTexts('content')).map(([n, t]) => [n, open(n, t)])), B = 'talks/bookshop.yaml';
test('改了谁说、接到哪里、封面、草稿：说出来都是人话', () => {
  const now = structuredClone(files[B]!), set = (p: (string | number)[], v: string) => { now.nodes[at(now, p)!] = { v }; }; let n = 0; const name = () => `+${++n}`;
  set(['keeper', 'start', 'lines', 0, 'who'], 'logic'); const talk = now.nodes[at(now, ['keeper'])!] as { map: Record<string, string> }; talk.map['more-1'] = plant(now, { lines: [{ who: 'you', zh: '新写的第一句', en: 'x' }], choices: [{ zh: '好', en: 'ok', end: true }] }, name);
  const c = now.nodes[at(now, ['keeper', 'start', 'choices', 0])!] as { map: Record<string, string> }; delete c.map.go; delete c.map.end; c.map.go = plant(now, 'more-1', name);
  const all = { ...files, [B]: now }, said = changes(files[B]!, now).map((o) => `${place(all, B, o.path)}：${words(files, B, o.path, o.was)} → ${words(all, B, o.path, o.is)}`); expect(said).toHaveLength(3);
  expect(said[0]).toBe('开头 › 说的话 › 第 1 条 › 谁说：旁白 → 逻辑思维'); expect(said[1]).toMatch(/^开头 › 选项 › 第 1 条 › 接到：.+ → “新写的第一句”那段$/); expect(said[2]).toContain('一段话：你：新写的第一句');
  for (const s of said) expect(s).not.toMatch(/narr|logic|more-1|true|start\b/);
  expect(words(files, 'works/book-1-the-trial.yaml', ['image'], 'x.jpg')).toBe('一张图'); expect(words(files, 'bottles/01-introduction.yaml', ['draft'], true)).toBe('标成草稿'); expect(words(files, B, ['keeper', 'start', 'choices', '0', 'go'], true)).toBe('结束');
  expect(place(files, 'bottles/none.yaml', ['title', 'zh'])).toBe('标题 › 中文');
});
