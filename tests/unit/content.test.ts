import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Choice, Content, Talk } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';
import { fresh, markSeen, meets, takeKey, type Progress } from '../../src/state/progress.ts';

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
test('至少 16 个技能开口', () => {
  const who = speakers(c); expect(c.skills.filter((s) => who.has(s.id)).length).toBeGreaterThanOrEqual(16);
});
test('平衡感数值最低', () => {
  const balance = c.skills.find((s) => s.id === 'balance')!.value;
  expect(c.skills.filter((s) => s.id !== 'balance').every((s) => s.value > balance)).toBe(true);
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

/** Every passage that can be got to from `from`, whatever the choices ask for. */
const paths = (t: Talk, from = 'start', been = new Set<string>()): Set<string> => {
  if (!been.has(from)) { been.add(from); for (const o of t[from]!.choices) if (o.go) paths(t, o.go, been); }
  return been;
};
const seenAll = Object.keys(c.talks).reduce(markSeen, fresh());
/** Every choice a visitor with this progress could be offered, starting any conversation from the top. */
const reachable = (p: Progress): Choice[] => Object.values(c.talks).flatMap((t) => {
  const out: Choice[] = [], been = new Set<string>();
  const walk = (n: string) => {
    if (been.has(n)) return;
    been.add(n);
    for (const o of t[n]!.choices) if (meets(c, p, o.needs)) { out.push(o); if (o.go) walk(o.go); }
  };
  walk('start'); return out;
});
const NOT_THINGS = /:(keeper|door|lit|greenlamp|redlamp)$/;

describe.each(['record-shop', 'bookshop', 'screening-room'])('%s 的文案', (room) => {
  const place = c.places.find((p) => p.id === room)!, key = place.key!, keeper = () => c.talks[`${room}:keeper`]!;
  test('机器人的每段话都走得到', () => expect(Object.keys(keeper()).filter((n) => !paths(keeper()).has(n))).toEqual([]));
  test('卡住时能问钥匙', () => expect(keeper().start!.choices.find((o) => o.needs?.stuck === room)).toMatchObject({ zh: '“你有没有见过一把钥匙？”' }));
  test('钥匙拿得到，拿过以后就再也走不到那个选项', () => {
    const giving = (p: Progress) => reachable(p).filter((o) => o.gives === key);
    expect(giving(seenAll).length).toBeGreaterThan(0);
    expect(giving(takeKey(seenAll, key))).toEqual([]);
  });
  test('至少三件普通物品', () => expect(Object.keys(c.talks).filter((k) => k.startsWith(`${room}:`) && !NOT_THINGS.test(k)).length).toBeGreaterThanOrEqual(3));
  test('重点位刚好放满', () => expect(c.works.filter((w) => w.room === room && w.featured)).toHaveLength(place.slots));
  test('四个朝向都有名字', () => { for (const v of ['north', 'east', 'south', 'west']) expect(c.ui).toHaveProperty([`${room}.${v}`]); });
  test('翻找处有名字', () => expect(place.browse && c.ui[`${room}:${place.browse}`]).toBeTruthy());
  test('每件藏品四到六句，至少两个声音', () => {
    for (const w of c.works.filter((o) => o.room === room && o.id !== 'the-unattended')) {
      const lines = c.talks[`work:${w.id}`]!.start!.lines;
      expect(lines.length, w.id).toBeGreaterThanOrEqual(4); expect(lines.length, w.id).toBeLessThanOrEqual(6);
      expect(new Set(lines.map((l) => l.who).filter((who) => who !== 'narr')).size, w.id).toBeGreaterThanOrEqual(2);
    }
  });
});
test('索引的提示说得明白', () => {
  const said = JSON.stringify(c.talks['bookshop:keeper']!.hint);
  for (const word of ['逻辑哲学论', '最后一页', 'Tractatus', 'last page']) expect(said).toContain(word);
});
test('问二十四钥匙，不必先看过胶片盒也能拿到', () => {
  const t = c.talks['screening-room:keeper']!;
  expect([...paths(t, 'hint')].some((n) => t[n]!.choices.some((o) => o.gives === 'screening-room-key'))).toBe(true);
});
test('看过胶片盒才会问起它，拿到钥匙后不再问', () => {
  const asks = (p: Progress) => c.talks['screening-room:keeper']!.start!.choices.some((o) => o.go === 'can' && meets(c, p, o.needs));
  const seen = markSeen(fresh(), 'screening-room:can');
  expect([asks(fresh()), asks(seen), asks(takeKey(seen, 'screening-room-key'))]).toEqual([false, true, false]);
});
