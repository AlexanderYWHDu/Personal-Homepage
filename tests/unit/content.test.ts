import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Content, Talk } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';

const result = validate(readContentDir('content'));
const c = result.content as Content;
const longestPath = (t: Talk, at = 'start', been: string[] = []): number => {
  if (been.includes(at)) return 0;
  const n = t[at]!;
  return n.lines.length + Math.max(0, ...n.choices.map((o) => (o.go ? longestPath(t, o.go, [...been, at]) : 0)));
};
const speakers = (o: Content) => new Set(Object.values(o.talks).flatMap((t) => Object.values(t).flatMap((n) => n.lines.map((l) => l.who))));

test('真实内容通过校验', () => expect(result.errors).toEqual([]));
test('24 个技能，每项六个', () => {
  for (const s of ['mind', 'spirit', 'body', 'hands']) expect(c.skills.filter((k) => k.stat === s)).toHaveLength(6);
});
test('开场任何走法都不超过 12 行', () => expect(longestPath(c.talks['shore:intro']!)).toBeLessThanOrEqual(12));
test('本期至少八个技能开口', () => {
  const who = speakers(c); expect(c.skills.filter((s) => who.has(s.id)).length).toBeGreaterThanOrEqual(8);
});
test('平衡感数值最低', () => {
  const balance = c.skills.find((s) => s.id === 'balance')!.value;
  expect(c.skills.filter((s) => s.id !== 'balance').every((s) => s.value > balance)).toBe(true);
});
test('唱片店的钥匙能拿到', () => {
  const t = c.talks['record-shop:keeper']!;
  const reach = new Set<string>(); const walk = (n: string) => { if (reach.has(n)) return; reach.add(n); t[n]!.choices.forEach((o) => o.go && walk(o.go)); };
  walk('start'); expect([...reach].some((n) => t[n]!.choices.some((o) => o.gives === 'record-shop-key'))).toBe(true);
  expect(Object.keys(t).filter((n) => !reach.has(n))).toEqual([]);
});
test('每个可点的东西都有名字', () => {
  const things = Object.keys(c.talks).filter((k) => !k.startsWith('work:') && !/:(keeper|intro|lit)$/.test(k));
  expect(things.filter((k) => !(k in c.ui))).toEqual([]);
});

test('西墙从左到右按文件名排，听得最多的在第一位', () => {
  expect(c.works.filter((w) => w.room === 'record-shop' && w.featured).map((w) => w.id)).toEqual(['koibito-e', 'ants-from-up-there', 'the-unattended']);
});

test('页面不铺到刘海和横条下面', () => expect(readFileSync('index.html', 'utf8')).not.toContain('viewport-fit=cover'));

test('点亮的台词不数这是第几盏，先逛哪间都说得通', () => {
  for (const [id, t] of Object.entries(c.talks)) if (id.endsWith(':lit')) for (const l of t.start!.lines) {
    expect(l.zh).not.toMatch(/[一二两三四]盏|第[一二三四]/);
    expect(l.en).not.toMatch(/\b(one|two|three|four|first|second|third|last)\b/i);
  }
});
