import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeEach, expect, test } from 'vitest';
import { at, diff, json, plant, type Graph } from '../../tools/edit/graph.ts';
import { restore, changes } from '../../tools/edit/merge.ts';
import { createStore, type Saved } from '../../tools/edit/store.ts';
import { TODO } from '../../tools/edit/words.ts';

const root = mkdtempSync(join(tmpdir(), 'offshore-store-')), git = (...a: string[]) => execFileSync('git', a, { cwd: root, encoding: 'utf8' });
cpSync('content', join(root, 'content'), { recursive: true }); mkdirSync(join(root, 'public/posts'), { recursive: true }); mkdirSync(join(root, 'public/covers'));
writeFileSync(join(root, '.gitignore'), '.edits\n'); git('init', '-q'); git('config', 'user.email', 'a@b.c'); git('config', 'user.name', 'n'); git('config', 'core.autocrlf', 'false'); git('add', '-A'); git('commit', '-qm', 'x');
afterAll(() => rmSync(root, { recursive: true, force: true }));
beforeEach(() => { git('checkout', '-q', '--', '.'); git('clean', '-fdxq'); mkdirSync(join(root, 'public/posts'), { recursive: true }); mkdirSync(join(root, 'public/covers'), { recursive: true }); });

const B = 'talks/bookshop.yaml', text = (f: string) => readFileSync(join(root, 'content', f), 'utf8'), dirty = () => git('status', '--porcelain', '-uall').split('\n').filter(Boolean);
const store = (io?: Parameters<typeof createStore>[1]) => createStore(root, io);
const load = () => store().load().files;
const edited = (g: Graph, path: string[], v: string | number) => { const c = structuredClone(g); c.nodes[at(g, path)!] = { v }; return c; };
const change = (f: string, path: string[], v: string | number) => { const { print, graph } = load()[f]!; return { file: f, print, ops: diff(graph, edited(graph, path, v)) }; };
const ok = (s: Saved) => { if (!('ok' in s)) throw new Error(JSON.stringify(s)); return s; };
const FIRST = ['keeper', 'start', 'lines', '0', 'zh'];

test('不改就存，什么都不变；改一句，只有那个文件变', async () => {
  const f = load();
  ok(await store().save({ files: Object.keys(f).map((file) => ({ file, print: f[file]!.print, ops: [] })), create: [] })); expect(dirty()).toEqual([]);
  const s = ok(await store().save({ files: [change(B, FIRST, '门很轻。')], create: [] }));
  expect(dirty()).toEqual([` M content/${B}`]); expect(git('diff', '--stat')).toMatch(/1 insertion\(\+\), 1 deletion/);
  expect(json(s.files[B]!.graph, at(s.files[B]!.graph, FIRST)!)).toBe('门很轻。'); expect(s.files[B]!.print).toBe(load()[B]!.print);
});
test('文件刚被别人改过：不写，把新的交回来', async () => {
  const mine = change(B, FIRST, '我的'); writeFileSync(join(root, 'content', B), text(B).replace('门很重', '门很旧')); const now = text(B);
  const s = await store().save({ files: [mine], create: [] });
  expect('changed' in s && Object.keys(s.changed)).toEqual([B]); expect(text(B)).toBe(now);
});
test('会弄坏网站的不写；原来就坏的不拦；修好一处露出别的，存下来并说出来', async () => {
  const before = text(B), g = load()[B]!, bad = structuredClone(g.graph); bad.nodes[at(g.graph, ['keeper', 'start', 'lines', '1', 'who'])!] = { v: 'nobody' };
  const s = await store().save({ files: [{ file: B, print: g.print, ops: diff(g.graph, bad) }], create: [] });
  expect(s).toMatchObject({ errors: [{ file: B, path: ['keeper', 'start', 'lines', '1', 'who'] }] }); expect(text(B)).toBe(before);
  const empty = await store().save({ files: [change(B, FIRST, ' ')], create: [] }); expect(empty).toMatchObject({ errors: [{ file: B, path: FIRST, text: '不能空着' }] });
  // broken by hand, in another file
  writeFileSync(join(root, 'content/works/book-1-the-trial.yaml'), text('works/book-1-the-trial.yaml').replace('room: bookshop', 'room: nowhere').replace(/^year: .*$/m, 'year: abc'));
  ok(await store().save({ files: [change(B, FIRST, '照样存')], create: [] })); expect(text(B)).toContain('照样存');
  const fixed = ok(await store().save({ files: [change('works/book-1-the-trial.yaml', ['year'], 1925)], create: [] })); expect(fixed.also.join()).toMatch(/nowhere/);
});
test('有个文件坏到读不出来：别的照常', async () => {
  writeFileSync(join(root, 'content/ui.yaml'), 'a: "没有关上\n'); const all = store().load();
  expect(all.broken).toEqual(['ui.yaml']); expect(all.files[B]).toBeDefined(); expect(all.files['ui.yaml']).toBeUndefined();
  ok(await store().save({ files: [change(B, FIRST, '还能存')], create: [] }));
});
test('文件被占着：等一等再试；一直占着就说出来，写过的退回去', async () => {
  let n = 0; const busy = () => { throw Object.assign(new Error('busy'), { code: 'EPERM' }); };
  ok(await store({ rename: (a, b) => { if (n++ < 2) busy(); renameSync(a, b); } }).save({ files: [change(B, FIRST, '等到了')], create: [] })); expect(text(B)).toContain('等到了');
  const was = text(B), s = await store({ rename: (a, b) => { if (b.endsWith('ui.yaml')) busy(); renameSync(a, b); } }).save({ files: [change(B, FIRST, '写了又退'), change('ui.yaml', ['next', 'zh'], '下一句')], create: [] });
  expect('busy' in s && s.busy).toMatch(/没存上.*占用/); expect(text(B)).toBe(was); expect(text('ui.yaml')).not.toContain('下一句');
  expect(readdirSync(join(root, 'content'), { recursive: true }).filter((f) => !/\.(ya?ml|md|txt)$|^[a-z]+$/.test(String(f)))).toEqual([]); expect(readdirSync(join(root, '.edits')).filter((f) => /tmp/.test(f))).toEqual([]);
});
test('不认识的文件一律不写', async () => {
  for (const file of ['../x.yaml', 'talks/../../x.yaml', 'works/A.yaml', 'works/x.md', 'C:/x.yaml', 'skills.yaml', 'talks/new.yaml', 'posts/x.md', 'posts/README.txt', 'works\\x.yaml', '.env']) await expect(store().save({ files: [], create: [{ file, value: { id: 'x' } }] }), file).rejects.toThrow(/不能写/);
  for (const file of ['../package.json', 'nothing.yaml']) await expect(store().save({ files: [{ file, print: '', ops: [] }], create: [] }), file).rejects.toThrow(/不能写/);
  expect(() => store().picture('covers', '../x.jpg', new Uint8Array())).toThrow(/不能写/); expect(() => store().picture('covers', 'x.html', new Uint8Array())).toThrow(/不能写/); expect(() => store().picture('../x' as never, 'x.jpg', new Uint8Array())).toThrow(/不能写/); expect(() => store().draft('../x', {})).toThrow(/不能写/);
  expect(dirty()).toEqual([]);
});
test('图片：先放在一边，存了用它的文字才算数，不盖掉同名的', async () => {
  writeFileSync(join(root, 'public/covers/the-trial.jpg'), 'old'); const s = store(), name = s.picture('covers', 'the-trial.jpg', new Uint8Array([1, 2]));
  expect(name).toBe('the-trial-2.jpg'); expect(existsSync(join(root, 'public/covers', name))).toBe(false); expect([...s.pictureFile('covers', name)!]).toEqual([1, 2]); expect(s.picture('covers', 'the-trial.jpg', new Uint8Array([3]))).toBe('the-trial-3.jpg');
  ok(await s.save({ files: [change('works/book-1-the-trial.yaml', ['image'], name)], create: [] })); expect([...readFileSync(join(root, 'public/covers', name))]).toEqual([1, 2]); expect(readFileSync(join(root, 'public/covers/the-trial.jpg'), 'utf8')).toBe('old'); expect(existsSync(join(root, 'public/covers/the-trial-3.jpg'))).toBe(false);
  const p = s.picture('posts', 'a.png', new Uint8Array([9]));
  ok(await s.save({ files: [], create: [{ file: 'posts/x.zh.md', value: { meta: { title: { zh: '甲', en: `${TODO}甲` }, date: '2027-01-01' }, body: `![图](${p})\n` } }] })); expect(existsSync(join(root, 'public/posts/a.png'))).toBe(true);
  const lost = await s.save({ files: [], create: [{ file: 'posts/y.zh.md', value: { meta: { title: { zh: '乙', en: 'B' }, date: '2027-01-01' }, body: '![图](none.png)\n' } }] }); expect(lost).toMatchObject({ errors: [{ file: 'posts/y.zh.md' }] });
});
test('新文章：短名和别的重了就说；放上去以后草稿收走', async () => {
  const s = store(), value = (zh: string) => ({ meta: { title: { zh, en: 'T' }, date: '2027-01-01' }, body: '字\n' });
  s.draft('d1', { kind: 'post', body: { zh: '写到一半' } }); expect(s.load().drafts).toEqual({ d1: { kind: 'post', body: { zh: '写到一半' } } });
  for (const id of ['rules', 'introduction', 'self-control']) expect(await s.save({ files: [], create: [{ file: `posts/${id}.zh.md`, value: value('甲') }] }), id).toMatchObject({ errors: [{ text: '这个短名已经用过了，换一个' }] });
  expect(dirty()).toEqual([]);
  ok(await s.save({ files: [], create: [{ file: 'posts/x.zh.md', value: value('甲') }, { file: 'posts/x.en.md', value: value('甲') }], drafts: ['d1'] })); expect(dirty().sort()).toEqual(['?? content/posts/x.en.md', '?? content/posts/x.zh.md']); expect(s.load().drafts).toEqual({});
  expect(await s.save({ files: [], create: [{ file: 'posts/x.zh.md', value: value('乙') }] })).toMatchObject({ errors: [{ text: '这个短名已经用过了，换一个' }] });
});
test('留言、请翻译、没跟着改的英文，都记在 .edits/', async () => {
  const s = store(); s.note('talk:bookshop:keeper', '这里加一个选项'); s.note('me', ' '); s.translate('post:x', true); s.translate('post:y', true); s.translate('post:y', false);
  ok(await s.save({ files: [change(B, FIRST, '改')], create: [], stale: [{ file: B, was: '甲', zh: '改', en: 'x' }] }));
  expect(store().load().notes).toEqual({ notes: { 'talk:bookshop:keeper': '这里加一个选项' }, translate: ['post:x'], stale: [{ file: B, was: '甲', zh: '改', en: 'x' }] }); expect(dirty()).toEqual([` M content/${B}`]);
  s.stale([]); s.note('talk:bookshop:keeper', ''); expect(store().load().notes).toEqual({ notes: {}, translate: ['post:x'], stale: [] });
  s.note('me', '甲'); const slip = join(root, '.edits/notes.json'), aside = () => readdirSync(join(root, '.edits')).filter((f) => f.startsWith('notes-broken'));
  writeFileSync(slip, `\uFEFF${readFileSync(slip, 'utf8')}`); expect(store().load().notes.notes).toEqual({ me: '甲' });
  // looking never moves it; it is said, and kept once something is written over it
  writeFileSync(slip, '{坏了'); expect(store().load()).toMatchObject({ notes: { notes: {} }, broken: ['notes.json'] }); expect(readFileSync(slip, 'utf8')).toBe('{坏了'); expect(aside()).toEqual([]); s.note('me', '乙'); expect(aside()).toHaveLength(1); expect(store().load()).toMatchObject({ notes: { notes: { me: '乙' } }, broken: [] });
});
test('上次提交的样子；改回去以后，文件和提交的一个字节都不差', async () => {
  const head = store().head()!; expect(Object.keys(head).sort()).toEqual(Object.keys(load()).sort()); expect(json(head[B]!, at(head[B]!, FIRST)!)).toMatch(/^门很重/);
  // take out the original of a shared choice, save, and put it back
  const { print, graph } = load()[B]!, now = structuredClone(graph), list = now.nodes[at(now, ['keeper', 'start', 'choices'])!] as { seq: string[] }; list.seq.splice(2, 1); let n = 0; list.seq.push(plant(now, { zh: '新', en: 'New', end: true }, () => `+${++n}`));
  const saved = ok(await store().save({ files: [{ file: B, print, ops: diff(graph, now) }], create: [] })).files[B]!; expect(dirty()).toHaveLength(1);
  let g = saved.graph; for (let c = changes(head[B]!, g)[0]; c; c = changes(head[B]!, g)[0]) g = restore(head[B]!, g, c)!;
  ok(await store().save({ files: [{ file: B, print: saved.print, ops: diff(saved.graph, g) }], create: [] })); expect(dirty()).toEqual([]);
});
test('没有 git 也能用，只是看不了改动', () => {
  const bare = mkdtempSync(join(tmpdir(), 'offshore-bare-')); cpSync('content', join(bare, 'content'), { recursive: true });
  const env = process.env.GIT_CEILING_DIRECTORIES; process.env.GIT_CEILING_DIRECTORIES = tmpdir();
  expect(createStore(bare).head()).toBeUndefined(); expect(Object.keys(createStore(bare).load().files).length).toBeGreaterThan(60);
  if (env === undefined) delete process.env.GIT_CEILING_DIRECTORIES; else process.env.GIT_CEILING_DIRECTORIES = env; rmSync(bare, { recursive: true, force: true });
});
test('留言文件一直被占着：文字照样算存好了', async () => {
  const busy = (_a: string, b: string) => { if (b.endsWith('notes.json')) throw Object.assign(new Error('busy'), { code: 'EPERM' }); renameSync(_a, b); }, s = store({ rename: busy });
  ok(await s.save({ files: [], create: [{ file: 'posts/x.zh.md', value: { meta: { title: { zh: '甲', en: 'A' }, date: '2027-01-01' }, body: '字\n' } }], stale: [] })); expect(existsSync(join(root, 'content/posts/x.zh.md'))).toBe(true);
  let n = 0; const waits = store({ rename: (a, b) => { if (b.endsWith('notes.json') && n++ < 2) throw Object.assign(new Error('busy'), { code: 'EPERM' }); renameSync(a, b); } }); waits.note('me', '等到了'); expect(store().load().notes.notes.me).toBe('等到了');
});
test('文章文件夹里混进了别的东西：照样打得开，说一声', () => {
  writeFileSync(join(root, 'content/posts/新建 文本文档.txt'), ''); const l = store().load(); expect(l.broken).toEqual(['posts/新建 文本文档.txt']); expect(l.files[B]).toBeDefined();
});
test('说不清的错，不把英文原话搬出来', async () => {
  const s = await store().save({ files: [change('contact.yaml', ['0', 'url'], 'x')], create: [] }); expect('errors' in s && s.errors[0]!.text).toMatch(/^[^a-zA-Z]*Claude[^a-zA-Z]*$/);
});
test('留言文件只是一时被占着：等一等；等不到就报错，不把好好的文件当坏的挪走', () => {
  const s = store(); s.note('me', '甲'); s.stale([{ file: B, was: '甲', zh: '乙', en: 'x' }]); const slip = join(root, '.edits/notes.json'), was = readFileSync(slip, 'utf8'), aside = () => readdirSync(join(root, '.edits')).filter((f) => f.startsWith('notes-broken'));
  const read = (times: number) => { let n = 0; return store({ rename: renameSync, read: (f) => { if (f === slip && n++ < times) throw Object.assign(new Error('EBUSY: resource busy'), { code: 'EBUSY' }); return readFileSync(f, 'utf8'); } }); };
  read(2).note('now', '乙'); expect(store().load().notes).toMatchObject({ notes: { me: '甲', now: '乙' }, stale: [{ zh: '乙' }] }); expect(aside()).toEqual([]); expect(read(2).load().broken).toEqual([]);
  expect(() => read(99).note('about', '丙')).toThrow(/占用/); expect(() => read(99).load()).toThrow(/占用/); expect(aside()).toEqual([]); expect(JSON.parse(readFileSync(slip, 'utf8')).notes).toEqual({ ...JSON.parse(was).notes, now: '乙' });
});
