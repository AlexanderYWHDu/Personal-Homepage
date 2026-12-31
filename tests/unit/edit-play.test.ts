import { expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { entryText, options } from '../../src/dialogue/engine.ts';
import { begin } from '../../tools/edit/begin.ts';

const c = validate(readContentDir('content')).content!;
test('每段对话的每一节都能直接演，第一句就是它；房间关着也行', () => {
  let n = 0;
  for (const [talk, t] of Object.entries(c.talks)) for (const [node, body] of Object.entries(t)) for (const after of [false, true]) {
    const g = begin(c, { talk, node, after, lang: 'zh' }); n++;
    expect(g.session.value, `${talk} ${node}`).toMatchObject({ talk, node, shown: 1 }); expect(entryText(c, g.history.value[0]!).text.zh).toBe(body.lines[0]!.zh); expect(g.screen.value).toBe('place'); expect(g.panel.value).toBeNull(); expect(g.notices.value).toEqual([]);
    if (talk.startsWith('fore:')) expect(g.place.value).toBe('fore');
    for (let i = 1; i < body.lines.length; i++) g.next(); expect(options(c, g.progress.value, g.session.value!).length).toBeGreaterThan(0);
  }
  expect(n).toBeGreaterThan(400);
});
test('选项照样接着走；不认识的对话就停在岸边', () => {
  const g = begin(c, { talk: 'bookshop:keeper', node: 'stamps', after: false, lang: 'en' }); while (g.session.value!.shown < c.talks['bookshop:keeper']!.stamps!.lines.length) g.next();
  g.choose(0); expect(g.session.value!.node).not.toBe('stamps'); expect(begin(c, { talk: 'x:y', node: 'z', after: false, lang: 'zh' }).session.value).toBeNull();
});
