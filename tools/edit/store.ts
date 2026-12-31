import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pictures as shown } from '../../src/ashore/markdown.ts';
import { inspect } from '../../src/content/check.ts';
import { parseTexts, readTexts } from '../../src/content/plugin.ts';
import { alike, json, mapOf, seqOf, type Graph, type Json, type Op } from './graph.ts';
import type { Stale } from './words.ts';
import { apply, open, write } from './yaml.ts';

export interface Loaded { files: Record<string, { print: string; graph: Graph }>; /** files that can’t be read at all */ broken: string[]; notes: Notes; drafts: Record<string, Json>; pictures: Record<Pictures, string[]>; /** covers that aren’t on the site yet */ waiting: string[] }
export interface Notes { /** by the piece they are about */ notes: Record<string, string>; /** pieces to be translated */ translate: string[]; stale: Stale[] }
export type Pictures = 'covers' | 'posts';
export interface Save { files: { file: string; /** of the text these changes were made to */ print: string; ops: Op[] }[]; create: { file: string; value: Json }[]; stale?: Stale[]; /** drafts that are done with once this is saved */ drafts?: string[] }
export interface Problem { file: string; path: string[]; text: string }
export type Saved = { ok: true; files: Loaded['files']; /** what has come to light by it */ also: string[] } | { changed: Loaded['files'] } | { errors: Problem[] } | { busy: string };
export type Store = ReturnType<typeof createStore>;

const KNOWN = /^(?:(?:talks|works|bottles|thoughts|shelves)\/[a-z0-9-]+\.ya?ml|(?:posts|papers)\/[a-z0-9-]+\.(?:zh|en)\.md|[a-z]+\.yaml)$/;
const NEW = /^(?:(?:works|bottles|thoughts)\/[a-z0-9-]+\.yaml|(?:posts|papers)\/[a-z0-9-]+\.(?:zh|en)\.md)$/;
const PICTURE = /^[a-z0-9-]+\.(?:jpg|jpeg|png|webp|gif)$/, KEY = /^[a-z0-9-]+$/;
const refuse = (what: string): never => { throw new Error(`不能写 ${what}`); };
const printOf = (text: string) => createHash('sha1').update(text).digest('hex');
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const nap = (ms: number) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
const isBusy = (e: unknown) => ['EPERM', 'EBUSY', 'EACCES'].includes((e as NodeJS.ErrnoException).code ?? '');

/** Reading a file takes a while and most of them are as they were a moment ago. */
function remember<T>(read: (name: string, text: string) => T): (name: string, text: string) => T {
  const known = new Map<string, T>();
  return (name, text) => { const key = `${name}\n${text}`; if (!known.has(key)) { if (known.size > 400) known.clear(); known.set(key, read(name, text)); } return known.get(key)!; };
}
const readable = remember((name, text) => { try { return open(name, text); } catch { return undefined; } });
const parsedOnce = remember((name, text): { v: unknown } | undefined => { try { return { v: parseTexts({ [name]: text })[name] }; } catch { return undefined; } });

/** What the checks say, in words for somebody who has never seen the files. */
function explain(error: string): Problem {
  const [, file = '', rest = ''] = /^(\S+?\.(?:ya?ml|md)): (.*)$/s.exec(error) ?? ['', '', error], [, where = '', said = rest] = /^(\S+) (.*)$/s.exec(rest) ?? [];
  const path = /^[\w:.+-]+$/.test(where) ? where.split('.') : [];
  if (/^[a-z-]+:/.test(path[0] ?? '')) path[0] = file.startsWith('works/') ? 'talk' : path[0]!.replace(/^[a-z-]+:/, '');
  const text = /重复/.test(rest) ? '这个短名已经用过了，换一个' : /^不能为空/.test(said) ? '不能空着' : /没有总能选的选项/.test(rest) ? '至少要留一个随时都能选的选项'
    : /节点不存在/.test(rest) ? '接到的那一段不见了' : /^Too small|>=1/.test(said) ? '至少要有一条' : !/\p{Script=Han}/u.test(rest) ? '这样写网站读不懂，改一下，或者留言让 Claude 看' : path.length ? said : rest;
  return { file, path, text };
}

/** The same content, shared in the same places. */
function same(a: Graph, b: Graph): boolean {
  const shares = (g: Graph) => {
    const by = new Map<string, string[]>(), walk = (id: string, path: string) => { by.set(id, [...(by.get(id) ?? []), path]); for (const [k, c] of Object.entries(mapOf(g, id))) walk(c, `${path}/${k}`); seqOf(g, id).forEach((c, i) => walk(c, `${path}/${i}`)); };
    walk(g.root, ''); return [...by.values()].filter((p) => p.length > 1).map((p) => p.sort().join(' ')).sort();
  };
  return alike(json(a, a.root), json(b, b.root)) && alike(shares(a), shares(b));
}
const remarks = (text: string) => (text.match(/(?:^|\s)#.*$/gm) ?? []).map((s) => s.trim()).sort();

/** The content on this disk, and what the editor keeps beside it in .edits/. */
export function createStore(root = process.cwd(), io: { rename(from: string, to: string): void; read?(file: string): string } = { rename: renameSync }) {
  const dir = resolve(root, 'content'), edits = resolve(root, '.edits'), shelf = (kind: Pictures) => resolve(root, 'public', kind), aside = (kind: Pictures) => join(edits, 'pictures', kind), fresh = join(edits, 'new'), slip = join(edits, 'notes.json');
  const listed = (d: string) => (existsSync(d) ? readdirSync(d) : []);
  const kindOk = (kind: Pictures) => (kind === 'covers' || kind === 'posts' ? kind : refuse(kind));
  let last: { commit: string; texts: Record<string, string> } | undefined, turn: Promise<unknown> = Promise.resolve();

  function files(texts: Record<string, string>, only?: string[]): Pick<Loaded, 'files' | 'broken'> {
    const out: Loaded['files'] = {}, broken: string[] = [];
    for (const [name, text] of Object.entries(texts)) { if (!KNOWN.test(name) || (only && !only.includes(name))) continue; const graph = readable(name, text); if (graph) out[name] = { print: printOf(text), graph }; else broken.push(name); }
    return { files: out, broken };
  }
  /** Written next to where it goes and then moved there, so that nobody ever reads half a file. */
  async function put(target: string, text: string): Promise<void> {
    mkdirSync(edits, { recursive: true });
    const tmp = join(edits, `tmp-${process.pid}-${printOf(target).slice(0, 8)}`);
    try {
      writeFileSync(tmp, text);
      for (let i = 0; ; i++) try { io.rename(tmp, target); return; } catch (e) { if (!isBusy(e) || i >= 5) throw e; await wait(60 * (i + 1)); }
    } finally { rmSync(tmp, { force: true }); }
  }
  /** Undefined if somebody has left them so that they can’t be read. */
  function readNotes(): Notes | undefined {
    const none: Notes = { notes: {}, translate: [], stale: [] };
    if (!existsSync(slip)) return none;
    // In use for the moment is not the same as broken
    let text = '';
    for (let i = 0; ; i++) try { text = (io.read ?? ((f: string) => readFileSync(f, 'utf8')))(slip); break; } catch (e) { if (!isBusy(e)) throw e; if (i >= 5) throw new Error('留言文件正被别的程序占用，过一会儿再试'); nap(40 * (i + 1)); }
    try { return { ...none, ...JSON.parse(text.replace(/^\uFEFF/, '')) as Notes }; } catch { return undefined; }
  }
  /** The same for something small that has to be there at once. */
  function swap(from: string, to: string): void { for (let i = 0; ; i++) try { io.rename(from, to); return; } catch (e) { if (!isBusy(e) || i >= 5) throw e; nap(40 * (i + 1)); } }
  const writeNotes = (change: (n: Notes) => void) => {
    const read = readNotes(), n = read ?? { notes: {}, translate: [], stale: [] };
    if (!read) swap(slip, join(edits, `notes-broken-${Date.now()}.json`));                // kept, for Claude to look at
    change(n); mkdirSync(edits, { recursive: true }); const tmp = join(edits, 'notes.tmp'); writeFileSync(tmp, `${JSON.stringify(n, null, 2)}\n`); swap(tmp, slip);
  };

  /** The texts of the last commit; undefined where there is no git to ask. */
  function committed(): Record<string, string> | undefined {
    const git = (args: string[], input?: string) => spawnSync('git', args, { cwd: root, input, maxBuffer: 1 << 28, windowsHide: true });
    const commit = git(['rev-parse', 'HEAD']);
    if (commit.status !== 0) return undefined;
    const id = commit.stdout.toString().trim();
    if (last?.commit === id) return last.texts;
    const names = git(['ls-tree', '-r', '-z', '--name-only', 'HEAD', 'content/']).stdout.toString().split('\0').filter((n) => KNOWN.test(n.replace(/^content\//, '')));
    const out = git(['cat-file', '--batch'], names.map((n) => `HEAD:./${n}\n`).join('')).stdout, texts: Record<string, string> = {};
    for (let at = 0, i = 0; i < names.length; i++) { const end = out.indexOf(10, at), size = Number(out.subarray(at, end).toString().split(' ')[2]); texts[names[i]!.slice('content/'.length)] = out.subarray(end + 1, end + 1 + size).toString(); at = end + size + 2; }
    last = { commit: id, texts };
    return texts;
  }

  /** Every error there is, and every picture that is named. Files that can’t be read count as one error each. */
  function look(texts: Record<string, string>): { errors: string[]; named: Record<Pictures, Set<string>> } {
    const parsed: Record<string, unknown> = {}, errors: string[] = [], named = { covers: new Set<string>(), posts: new Set<string>() };
    for (const [name, text] of Object.entries(texts)) { const p = parsedOnce(name, text); if (p) parsed[name] = structuredClone(p.v); else errors.push(`${name}: 读不出来`); }      // the checks take away pictures that aren’t there
    for (const [name, v] of Object.entries(parsed)) {
      if (name.startsWith('works/')) { const i = (v as { image?: unknown } | null)?.image; if (typeof i === 'string') named.covers.add(i); }
      if (name.startsWith('posts/')) { const { meta, body } = v as { meta?: { image?: unknown }; body: string }; for (const i of [meta?.image, ...shown(body)]) if (typeof i === 'string') named.posts.add(i); }
    }
    const there = (kind: string, name: string) => existsSync(join(root, 'public', kind, name)) || (PICTURE.test(name) && existsSync(join(edits, 'pictures', kind, name)));
    return { errors: [...errors, ...inspect(parsed, there).errors], named };
  }

  async function save(s: Save): Promise<Saved> {
    const texts = readTexts(dir, []), next = { ...texts };
    for (const f of s.files) if (!KNOWN.test(f.file) || !Object.hasOwn(texts, f.file)) refuse(f.file);
    for (const f of s.create) if (!NEW.test(f.file)) refuse(f.file);
    for (const k of s.drafts ?? []) if (!KEY.test(k)) refuse(k);
    const others = s.files.filter((f) => printOf(texts[f.file]!) !== f.print).map((f) => f.file);
    if (others.length) return { changed: files(texts, others).files };
    const twice = s.create.filter((f) => Object.hasOwn(texts, f.file));
    if (twice.length) return { errors: twice.map((f) => ({ file: f.file, path: ['id'], text: '这个短名已经用过了，换一个' })) };

    const head = committed();
    for (const f of s.files) if (f.ops.length) {
      let text = apply(f.file, texts[f.file]!, f.ops);
      const was = head?.[f.file];                                                  // changed back to what was committed: then as it was committed, to the byte
      if (was !== undefined && was !== text && !was.includes('\r') && alike(remarks(was), remarks(texts[f.file]!)) && same(open(f.file, was), open(f.file, text))) text = was;
      next[f.file] = text;
    }
    for (const f of s.create) next[f.file] = write(f.file, f.value);

    // Not one error more than there was. A line may have another number by now, so numbers don’t count.
    const before = look(texts).errors, { errors: after, named } = look(next), bare = (e: string) => e.replace(/\.\d+(?=[. ])/g, '.*'), left = before.map(bare), more: string[] = [];
    for (const e of after) { const i = left.indexOf(bare(e)); if (i < 0) more.push(e); else left.splice(i, 1); }
    const touched = (p: Problem) => s.create.some((f) => f.file === p.file) || s.files.some((f) => f.file === p.file && f.ops.some((o) => { const at = `${'set' in o ? o.set : 'put' in o ? `${o.put}/${o.key}` : o.list}/`, here = `/${p.path.join('/')}/`; return here.startsWith(at) || at.startsWith(here); }));
    const [bad, also] = [more.filter((e) => !left.length || touched(explain(e))), more.filter((e) => left.length && !touched(explain(e)))];
    // What is wrong elsewhere because of it would only confuse
    if (bad.length) { const all = bad.map(explain), here = all.filter((p) => touched(p)); return { errors: here.length ? here : all }; }

    for (const kind of ['covers', 'posts'] as const) for (const name of named[kind]) if (PICTURE.test(name) && existsSync(join(aside(kind), name)) && !existsSync(join(shelf(kind), name))) { mkdirSync(shelf(kind), { recursive: true }); copyFileSync(join(aside(kind), name), join(shelf(kind), name)); rmSync(join(aside(kind), name)); }
    const done: string[] = [], changed = Object.keys(next).filter((n) => next[n] !== texts[n]);
    try {
      for (const n of changed) { mkdirSync(join(dir, n, '..'), { recursive: true }); await put(join(dir, n), next[n]!); done.push(n); }
    } catch (e) {
      for (const n of done) if (texts[n] === undefined) rmSync(join(dir, n), { force: true }); else await put(join(dir, n), texts[n]!);
      if (isBusy(e)) return { busy: '没存上，文件正被别的程序占用。你写的都还在，过一会儿再存一次。' };
      throw e;
    }
    // The words are where they belong. If this doesn’t work out it isn’t worth saying they aren’t; the page sends its marks along every time
    try { if (s.stale) writeNotes((n) => { n.stale = s.stale!; }); } catch { /* next time */ }
    for (const k of s.drafts ?? []) try { rmSync(join(fresh, `${k}.json`), { force: true, maxRetries: 5, retryDelay: 60 }); } catch { /* it shows up again as a draft */ }
    return { ok: true, files: files(next, [...s.files, ...s.create].map((f) => f.file)).files, also: also.map((e) => explain(e)).map((p) => `${p.file}：${p.text}`) };
  }

  return {
    load(): Loaded {
      const drafts: Record<string, Json> = {};
      for (const f of listed(fresh)) if (/^[a-z0-9-]+\.json$/.test(f)) try { drafts[f.slice(0, -5)] = JSON.parse(readFileSync(join(fresh, f), 'utf8')) as Json; } catch { /* half written: the browser still has it */ }
      const all = (kind: Pictures) => [...new Set([...listed(shelf(kind)), ...listed(aside(kind))])];
      const stray: string[] = [], read = files(readTexts(dir, stray)), notes = readNotes();
      return { files: read.files, broken: [...read.broken, ...stray, ...(notes ? [] : ['notes.json'])], notes: notes ?? { notes: {}, translate: [], stale: [] }, drafts, pictures: { covers: all('covers'), posts: all('posts') }, waiting: listed(aside('covers')).filter((n) => !existsSync(join(shelf('covers'), n))) };
    },
    head(): Record<string, Graph> | undefined { const t = committed(); return t && Object.fromEntries(Object.entries(files(t).files).map(([n, f]) => [n, f.graph])); },
    /** One at a time: the second waits, and then finds the file changed. */
    save(s: Save): Promise<Saved> { const mine = turn.then(() => save(s)); turn = mine.catch(() => {}); return mine; },
    note(piece: string, text: string) { writeNotes((n) => { if (text.trim()) n.notes[piece] = text; else delete n.notes[piece]; }); },
    translate(piece: string, on: boolean) { writeNotes((n) => { n.translate = [...n.translate.filter((p) => p !== piece), ...(on ? [piece] : [])]; }); },
    stale(list: Stale[]) { writeNotes((n) => { n.stale = list; }); },
    draft(key: string, value: Json | null) { if (!KEY.test(key)) refuse(key); mkdirSync(fresh, { recursive: true }); if (value === null) rmSync(join(fresh, `${key}.json`), { force: true }); else writeFileSync(join(fresh, `${key}.json`), `${JSON.stringify(value, null, 2)}\n`); },
    /** Puts a picture aside until something that has been saved shows it. Gives the name it got. */
    picture(kind: Pictures, name: string, bytes: Uint8Array): string {
      kindOk(kind); if (!PICTURE.test(name)) refuse(name);
      const [, stem, end] = /^(.*)(\.[a-z]+)$/.exec(name)!; let free = name;
      for (let i = 2; existsSync(join(shelf(kind), free)) || existsSync(join(aside(kind), free)); i++) free = `${stem}-${i}${end}`;
      mkdirSync(aside(kind), { recursive: true }); writeFileSync(join(aside(kind), free), bytes);
      return free;
    },
    pictureFile(kind: Pictures, name: string): Uint8Array | undefined { if (!['covers', 'posts'].includes(kind) || !PICTURE.test(name)) return undefined; const f = [join(shelf(kind), name), join(aside(kind), name)].find((p) => existsSync(p)); return f === undefined ? undefined : readFileSync(f); },
  };
}
