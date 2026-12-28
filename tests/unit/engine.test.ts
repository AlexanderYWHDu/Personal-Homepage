import { expect, test } from 'vitest';
import { advance, atEnd, begin, entryText, options } from '../../src/dialogue/engine.ts';
import { fresh, markSeen } from '../../src/state/progress.ts';
import { content } from './fixture.ts';

const c = content();
const atLast = (talk: string) => { let s = begin(talk); while (!atEnd(c, s)) s = advance(c, s); return s; };

test('从第一行开始', () => expect(begin('shop:keeper')).toEqual({ talk: 'shop:keeper', node: 'start', shown: 1 }));
test('逐行推进，末行后不动', () => {
  let s = begin('shop:keeper'); for (let i = 0; i < 9; i++) s = advance(c, s); expect(s.shown).toBe(2);
});
test('没读完时没有选项', () => expect(options(c, fresh(), begin('shop:keeper'))).toEqual([]));
test('不满足 needs 的选项不出现，编号保持原位', () => {
  expect(options(c, fresh(), atLast('shop:keeper')).map((o) => o.index)).toEqual([0]);
  expect(options(c, markSeen(fresh(), 'work:a'), atLast('shop:keeper')).map((o) => o.index)).toEqual([0, 1]);
});
test('历史条目能取回双语原文', () => {
  expect(entryText(c, { run: 1, talk: 'work:a', node: 'start', line: 1 })).toEqual({ who: 'picky', text: { zh: '二', en: '二 (en)' } });
  expect(entryText(c, { run: 1, talk: 'work:a', node: 'start', choice: 1 })).toEqual({ who: 'you', text: { zh: '走', en: '走 (en)' } });
});
