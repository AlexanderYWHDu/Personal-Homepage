import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeEach, expect, test } from 'vitest';
import { at, json, mapOf, seqOf, valueOf } from '../../tools/edit/graph.ts';
import { createState, type Api } from '../../tools/edit/page/state.ts';
import { createStore } from '../../tools/edit/store.ts';
import { TODO } from '../../tools/edit/words.ts';

const root = mkdtempSync(join(tmpdir(), 'offshore-state-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
beforeEach(() => { rmSync(join(root, 'content'), { recursive: true, force: true }); rmSync(join(root, '.edits'), { recursive: true, force: true }); rmSync(join(root, 'public'), { recursive: true, force: true }); cpSync('content', join(root, 'content'), { recursive: true }); });

const B = 'talks/bookshop.yaml', FIRST = ['keeper', 'start', 'lines', '0', 'zh'], EN = ['keeper', 'start', 'lines', '0', 'en'], text = (f: string) => readFileSync(join(root, 'content', f), 'utf8'), outside = (f: string, a: string, b: string) => { const t = text(f); expect(t).toContain(a); writeFileSync(join(root, 'content', f), t.replace(a, b)); };
function box(): Storage { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); }, key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; }, clear: () => m.clear() } as Storage; }
/** The real thing, as the server would answer: through JSON and back. */
function api(over: Partial<Api> = {}): Api {
  const s = createStore(root), pass = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
  return { all: async () => pass(s.load()), save: async (o) => pass(await s.save(pass(o))), note: async (p, t) => s.note(p, t), translate: async (p, on) => s.translate(p, on), stale: async (l) => s.stale(l), draft: async (k, v) => s.draft(k, v), ...over };
}
async function open(store = box(), a = api()) { const s = createState(a, store); await s.load(); return s; }
const says = (s: Awaited<ReturnType<typeof open>>, f: string, path: string[]) => { const g = s.files.value[f]!.now; return json(g, at(g, path)!); };
const idAt = (s: Awaited<ReturnType<typeof open>>, f: string, path: string[]) => at(s.files.value[f]!.now, path)!;
const type = (s: Awaited<ReturnType<typeof open>>, f: string, path: string[], v: string) => s.set(f, idAt(s, f, path), v);

test('写下的字，刷新以后还在；存了就写进文件，草稿收走', async () => {
  const st = box(), s = await open(st); expect(s.dirty.value).toEqual([]);
  type(s, B, FIRST, '门很轻。'); expect(s.dirty.value).toEqual([B]); expect(st.length).toBe(1);
  const again = await open(st); expect(says(again, B, FIRST)).toBe('门很轻。'); expect(again.dirty.value).toEqual([B]);
  expect(await again.save()).toBe(true); expect(text(B)).toContain('zh: 门很轻。\n'); expect(again.dirty.value).toEqual([]); expect(st.length).toBe(0);
  type(again, B, FIRST, 'x'); type(again, B, FIRST, '门很轻。'); expect(st.length).toBe(0);                      // back as it was: nothing to keep
});
test('别人先改了文件：接回去再存；接不上的留着给人看，刷新也不丢', async () => {
  const st = box(), s = await open(st); type(s, B, FIRST, '门很轻。'); outside(B, '姓名？……不写也可以。', '名字？');
  expect(await s.save()).toBe(true); expect(text(B)).toContain('门很轻。'); expect(text(B)).toContain('名字？');
  type(s, B, FIRST, '我的'); outside(B, '门很轻。', '别人的'); expect(await s.save()).toBe(false);
  expect(s.clashes.value).toMatchObject([{ file: B, was: '门很轻。', mine: '我的', theirs: '别人的' }]); expect(says(s, B, FIRST)).toBe('别人的');
  const again = await open(st); expect(again.clashes.value).toHaveLength(1);
  again.settle(again.clashes.value[0]!, 'mine'); expect(says(again, B, FIRST)).toBe('我的'); expect(again.clashes.value).toEqual([]); expect(await again.save()).toBe(true); expect(text(B)).toContain('我的');
});
test('回到这一页时，没改过的跟着文件走，改过的接回去', async () => {
  const s = await open(); type(s, B, FIRST, '我的'); outside('me.yaml', '# 网站上', '# 网 站上'); outside(B, '姓名？', '名字？'); outside('ui.yaml', 'zh: 醒来', 'zh: 起来');
  await s.refresh(); expect(says(s, B, FIRST)).toBe('我的'); expect(says(s, 'ui.yaml', ['wake', 'zh'])).toBe('起来'); expect(String(says(s, B, ['keeper', 'start', 'lines', '1', 'zh']))).toMatch(/^名字？/);
});
test('没有英文：存成待译，跟着中文变；写了英文就不是了', async () => {
  const s = await open(), at0 = ['wake', 'zh'];
  type(s, 'ui.yaml', ['wake', 'en'], ''); expect(await s.save()).toBe(true); expect(text('ui.yaml')).toContain(`en: 【待译】醒来`);
  type(s, 'ui.yaml', at0, '起来'); expect(await s.save()).toBe(true); expect(text('ui.yaml')).toContain(`en: ${TODO}起来`); expect(s.notes.value.stale).toEqual([]);
  type(s, 'ui.yaml', ['wake', 'en'], 'Get up'); expect(await s.save()).toBe(true); expect(text('ui.yaml')).not.toContain(TODO);
});
test('改了中文没改英文：记着；勾了不用改就不记', async () => {
  const s = await open(); type(s, B, FIRST, '门很轻。'); await s.save(); const en = String(says(s, B, EN));
  expect((await open()).notes.value.stale).toMatchObject([{ file: B, zh: '门很轻。', en }]); s.settled(B, '门很轻。', en); await s.idle(); expect((await open()).notes.value.stale).toEqual([]);
});
test('加的空行不算；空着中文不让存，说得出是哪一格', async () => {
  const s = await open(), list = idAt(s, B, ['keeper', 'start', 'lines']); s.insert(B, list, 99, { who: 'narr', zh: '', en: '' });
  expect(await s.save()).toBe(true); expect(text(B)).toBe(readFileSync(`content/${B}`, 'utf8'));
  type(s, B, FIRST, ' '); expect(await s.save()).toBe(false); expect(s.problems.value).toMatchObject([{ file: B, id: idAt(s, B, FIRST), text: '中文不能空着' }]); expect(text(B)).toBe(readFileSync(`content/${B}`, 'utf8'));
  type(s, B, FIRST, '好'); expect(s.problems.value).toEqual([]);
  const n = idAt(s, 'ui.yaml', ['bottlesUnread', 'zh']); s.set('ui.yaml', n, '没读过'); expect(await s.save()).toBe(false); expect(s.problems.value[0]!.text).toMatch(/\{n\}/);
});
test('可以不写的，清空就是没写；写上就有', async () => {
  const s = await open(), w = 'works/book-1-the-trial.yaml'; s.put(w, '', 'mine', { zh: '好看', en: '' }); expect(await s.save()).toBe(true); expect(text(w)).toMatch(/mine:\n {2}zh: 好看\n {2}en: 【待译】好看/);
  s.put(w, '', 'mine', undefined); expect(await s.save()).toBe(true); expect(text(w)).toBe(readFileSync(`content/${w}`, 'utf8'));
  s.put(w, '', 'year', 1926); await s.save(); expect(text(w)).toContain('year: 1926\n');
});
test('加、移、删；删错了能放回去', async () => {
  const s = await open(), list = idAt(s, 'now.yaml', ['items']); s.insert('now.yaml', list, 0, { label: { zh: '在听', en: 'Listening to' }, text: { zh: '海', en: 'the sea' } }); s.move('now.yaml', list, 0, 1);
  expect(await s.save()).toBe(true); expect(text('now.yaml')).toMatch(/在做[\s\S]*在听/); const l2 = idAt(s, 'now.yaml', ['items']);
  s.remove('now.yaml', l2, 0); expect(seqOf(s.files.value['now.yaml']!.now, l2)).toHaveLength(1); s.message.value!.undo!(); expect(seqOf(s.files.value['now.yaml']!.now, l2)).toHaveLength(2); expect(s.dirty.value).toEqual([]);
});
test('文章两种语言共用题目和日期：改一处，两份都改', async () => {
  const head = (body: string) => `---\ntitle:\n  zh: 甲\n  en: A\ndate: "2027-01-01"\n---\n${body}\n`; for (const [l, b] of [['zh', '字'], ['en', 'words']]) writeFileSync(join(root, `content/posts/x.${l}.md`), head(b!));
  const s = await open(); type(s, 'posts/x.zh.md', ['meta', 'title', 'zh'], '乙'); expect(await s.save()).toBe(true); expect(text('posts/x.en.md')).toBe(head('words').replace('甲', '乙'));
});
test('存不了的时候，字还在，说得出为什么', async () => {
  const st = box(), s = await open(st, api({ save: async () => { throw new TypeError('Failed to fetch'); } })); type(s, B, FIRST, '我的'); expect(await s.save()).toBe(false); expect(s.message.value!.text).toMatch(/本机服务/); expect(says(await open(st), B, FIRST)).toBe('我的');
  const busy = await open(box(), api({ save: async () => ({ busy: '没存上，文件正被别的程序占用。' }) })); type(busy, B, FIRST, '我的'); expect(await busy.save()).toBe(false); expect(busy.message.value!.text).toMatch(/占用/);
});
test('存的时候还在打字，后打的不丢', async () => {
  let go = () => {}, there = () => {}; const asked = new Promise<void>((r) => { there = r; }), a = api(), slow = api({ save: async (o) => { await new Promise<void>((r) => { go = r; there(); }); return a.save(o); } }), s = await open(box(), slow); type(s, B, FIRST, '第一');
  const saving = s.save(); await asked; type(s, B, FIRST, '第一第二'); go(); expect(await saving).toBe(true); expect(text(B)).toContain('zh: 第一\n'); expect(says(s, B, FIRST)).toBe('第一第二'); expect(s.dirty.value).toEqual([B]);
});
test('浏览器不让存草稿：说一声，字还在页面里', async () => {
  const st = { ...box(), setItem: () => { throw new Error('full'); } } as Storage, s = await open(st); type(s, B, FIRST, '我的'); expect(says(s, B, FIRST)).toBe('我的'); expect(s.message.value!.text).toMatch(/草稿/);
});
test('两个标签页：后存的不盖掉先存的', async () => {
  const one = await open(), two = await open(); type(one, B, FIRST, '一号'); type(two, B, ['keeper', 'start', 'lines', '1', 'zh'], '二号'); expect(await one.save()).toBe(true); expect(await two.save()).toBe(true); expect(text(B)).toContain('一号'); expect(text(B)).toContain('二号');
});
test('留言和没放上去的稿子：先记在浏览器里，再送出去', async () => {
  const st = box(), s = await open(st, api({ note: async () => { throw new TypeError('x'); } })); s.note('me', '加一句'); s.draft('d1', { kind: 'post' }); await s.idle();
  const again = await open(st); expect(again.notes.value.notes).toEqual({ me: '加一句' }); expect(again.drafts.value).toEqual({ d1: { kind: 'post' } }); await again.idle(); expect(createStore(root).load().notes.notes).toEqual({ me: '加一句' }); expect(st.length).toBe(0);
  again.note('me', ''); again.draft('d1', null); await again.idle(); expect(createStore(root).load()).toMatchObject({ drafts: {}, notes: { notes: {} } });
  expect(valueOf(again.files.value['me.yaml']!.now, mapOf(again.files.value['me.yaml']!.now, '').name)).toBeTruthy();
});
test('图换了、名字没变：也算没保存，刷新也记得，存了就进网站', async () => {
  const W = 'works/book-1-the-trial.yaml', st = box(), store = createStore(root), before = text(W), s = await open(st);
  expect(says(s, W, ['image'])).toBe('the-trial.jpg'); expect(s.dirty.value).toEqual([]);
  expect(store.picture('covers', 'the-trial.jpg', new Uint8Array([1, 2]))).toBe('the-trial.jpg'); s.shown('covers', 'the-trial.jpg'); expect(s.dirty.value).toEqual([W]); expect(s.pictures.value.covers).toContain('the-trial.jpg');
  const again = await open(st); expect(again.dirty.value).toEqual([W]); expect(await again.save()).toBe(true); expect(again.message.value?.text).toBe('存好了');
  expect([...readFileSync(join(root, 'public/covers/the-trial.jpg'))]).toEqual([1, 2]); expect(text(W)).toBe(before); expect(again.dirty.value).toEqual([]); expect((await open(st)).dirty.value).toEqual([]);
});
test('放上去以后，晚到的草稿不会又冒出来', async () => {
  const a = api(), s = await open(box(), { ...a, draft: async (k, v) => { await new Promise((r) => setTimeout(r, 60)); await a.draft(k, v); } });
  s.draft('post-1', { kind: 'post' }); expect(await s.save({ create: [{ file: 'posts/rain.zh.md', value: { meta: { title: { zh: '雨', en: 'Rain' }, date: '2027-01-01' }, body: '下雨。\n' } }], drafts: ['post-1'] })).toBe(true);
  await new Promise((r) => setTimeout(r, 120)); expect((await a.all()).drafts).toEqual({}); expect(s.drafts.value).toEqual({});
});
