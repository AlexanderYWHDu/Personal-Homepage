import { expect, test } from 'vitest';
import { advance, atEnd, enter, entryText, options } from '../../src/dialogue/engine.ts';
import { fresh, markSeen, takeKey } from '../../src/state/progress.ts';
import { content, files } from './fixture.ts';
import { validate } from '../../src/content/validate.ts';

const c = content();
const atLast = (talk: string) => { let s = enter(c, fresh(), talk); while (!atEnd(c, s)) s = advance(c, s); return s; };

test('从第一行开始', () => expect(enter(c, fresh(), 'shop:keeper')).toEqual({ talk: 'shop:keeper', node: 'start', shown: 1 }));
test('逐行推进，末行后不动', () => {
  let s = enter(c, fresh(), 'shop:keeper'); for (let i = 0; i < 9; i++) s = advance(c, s); expect(s.shown).toBe(2);
});
test('没读完时没有选项', () => expect(options(c, fresh(), enter(c, fresh(), 'shop:keeper'))).toEqual([]));
test('不满足 needs 的选项不出现，编号保持原位', () => {
  expect(options(c, fresh(), atLast('shop:keeper')).map((o) => o.index)).toEqual([0]);
  expect(options(c, markSeen(fresh(), 'work:a'), atLast('shop:keeper')).map((o) => o.index)).toEqual([0, 1]);
});
test('历史条目能取回双语原文', () => {
  expect(entryText(c, { run: 1, talk: 'work:a', node: 'start', line: 1 })).toEqual({ who: 'picky', text: { zh: '二', en: '二 (en)' } });
  expect(entryText(c, { run: 1, talk: 'work:a', node: 'start', choice: 1 })).toEqual({ who: 'you', text: { zh: '走', en: '走 (en)' } });
});
test('满足条件时，一段话换成另一段；都不满足就照旧', () => {
  const f = files(), k = f['talks/shop.yaml'].keeper;
  k.again = { ...k.start }; k.later = { ...k.start };
  k.start = { ...k.start, instead: [{ needs: { hasKey: 'shop-key' }, go: 'later' }, { needs: { seen: 'shop:keeper' }, go: 'again' }] };
  const o = validate(f).content!, seen = markSeen(fresh(), 'shop:keeper');
  expect([fresh(), seen, takeKey(seen, 'shop-key')].map((p) => enter(o, p, 'shop:keeper').node)).toEqual(['start', 'again', 'later']);
});
