import { beforeEach, expect, test } from 'vitest';
import { createGame } from '../../src/game.ts';
import { validate } from '../../src/content/validate.ts';
import { LANG_KEY, prefer, readerLang, rememberLang } from '../../src/state/lang.ts';
import { files } from './fixture.ts';

const save = (lang: unknown) => JSON.stringify({ v: 1, lang });
test('按钮选过的压过存档，存档压过浏览器', () => {
  expect(prefer('en', save('zh'), ['zh-CN'], 'Asia/Shanghai')).toBe('en'); expect(prefer('zh', save('en'), ['en'], '')).toBe('zh');
  expect(prefer(null, save('en'), ['zh-CN'], 'Asia/Shanghai')).toBe('en'); expect(prefer(null, save('zh'), ['en'], 'Europe/Paris')).toBe('zh');
  expect(prefer(null, save(null), ['zh-CN'], '')).toBe('zh');
});
test('浏览器列表里有一种中文就用中文', () => {
  for (const l of ['zh', 'zh-CN', 'zh-TW', 'ZH-hant', 'zh_HK', 'yue-HK']) expect(prefer(null, null, ['en-US', l], 'America/Chicago'), l).toBe('zh');
  for (const l of ['en', 'ja', 'zha', 'fr-FR']) expect(prefer(null, null, [l], 'America/Chicago'), l).toBe('en');
});
test('在大陆、香港、澳门、台湾用中文，别处用英文', () => {
  for (const z of ['Shanghai', 'Urumqi', 'Chongqing', 'Harbin', 'Kashgar', 'Hong_Kong', 'Macau', 'Taipei']) expect(prefer(null, null, ['en'], `Asia/${z}`), z).toBe('zh');
  expect(prefer(null, null, ['en'], 'PRC')).toBe('zh'); expect(prefer(null, null, ['en'], 'Hongkong')).toBe('zh');
  for (const z of ['Asia/Tokyo', 'Asia/Singapore', 'Europe/London', '']) expect(prefer(null, null, ['ja'], z), z).toBe('en');
});
test('记录坏了、存档坏了、什么都没有，都不抛', () => {
  expect(prefer('fr', '{oops', [], '')).toBe('en'); expect(prefer('', 'null', ['zh'], '')).toBe('zh'); expect(prefer(null, '7', ['zh'], '')).toBe('zh'); expect(prefer(null, save('fr'), ['zh'], '')).toBe('zh');
});
test('写进网页头部的那一份和这一份一样', () => {
  const copy = new Function(`return (${prefer})`)() as typeof prefer;
  const asked: Parameters<typeof prefer>[] = [['en', null, ['zh'], ''], [null, save('zh'), ['en'], ''], [null, '{', ['en', 'zh-TW'], ''], [null, null, ['en'], 'Asia/Taipei'], [null, null, [], 'Asia/Tokyo']];
  for (const a of asked) expect(copy(...a)).toBe(prefer(...a));
});

const kept = new Map<string, string>();
const storage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) } as unknown as Storage;
const shut = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } } as unknown as Storage;
beforeEach(() => kept.clear());
test('不让存的时候照样能用', () => { expect(() => rememberLang(shut, 'zh')).not.toThrow(); expect(['zh', 'en']).toContain(readerLang(shut)); expect(['zh', 'en']).toContain(readerLang(null)); });
test('记得住', () => { rememberLang(storage, 'zh'); expect(kept.get(LANG_KEY)).toBe('zh'); expect(readerLang(storage)).toBe('zh'); rememberLang(storage, 'en'); expect(readerLang(storage)).toBe('en'); });
test('游戏：showIn 只换这一次，setLang 换并记住', () => {
  const g = createGame(validate(files()).content!, storage, () => {}, 'zh'), saved = () => JSON.parse(kept.get('offshore.v1')!).lang;
  g.showIn('en'); expect(g.lang.value).toBe('en'); expect(saved()).toBe(null); expect(kept.has(LANG_KEY)).toBe(false);
  g.setLang('zh'); expect(g.lang.value).toBe('zh'); expect(saved()).toBe('zh'); expect(kept.get(LANG_KEY)).toBe('zh');
});
test('游戏跟着最近一次点的，不管是在哪边点的', () => {
  storage.setItem('offshore.v1', JSON.stringify({ v: 1, started: true, lang: 'zh' })); rememberLang(storage, 'en');
  expect(createGame(validate(files()).content!, storage, () => {}, readerLang(storage)).lang.value).toBe('en');
});
