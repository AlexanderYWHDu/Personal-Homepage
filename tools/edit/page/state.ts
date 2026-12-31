import { computed, signal, type ReadonlySignal, type Signal } from '@preact/signals';
import { alike, at, diff, json, mapOf, plant, seqOf, valueOf, type Graph, type Json, type Scalar } from '../graph.ts';
import { carry, pathsOf, type Clash } from '../merge.ts';
import type { Loaded, Notes, Pictures, Save, Saved } from '../store.ts';
import { restale, TODO, wrong, type Rule, type Stale } from '../words.ts';

export interface Api {
  all(): Promise<Loaded>; save(s: Save): Promise<Saved>; note(piece: string, text: string): Promise<unknown>; translate(piece: string, on: boolean): Promise<unknown>;
  stale(list: Stale[]): Promise<unknown>; draft(key: string, value: Json | null): Promise<unknown>;
}
/** A file as it was read, and as it is being changed. */
export interface Opened { print: string; base: Graph; now: Graph }
export interface Trouble { file: string; id?: string; path: string[]; text: string }
export interface FileClash extends Clash { file: string }
export interface Message { text: string; bad?: true; /** takes the last step back */ undo?: () => void }
export type State = ReturnType<typeof createState>;

const KEEP = 'offshore-edit:', FILE = `${KEEP}file:`, CLASHES = `${KEEP}clashes`, NOTE = `${KEEP}note:`, DRAFT = `${KEEP}draft:`;
const RULES: Record<string, Rule> = { zh: 'zh', en: 'en', name: 'one', body: 'one', length: 'length', updated: 'day', added: 'day', url: 'url', repo: 'url', year: 'year' };
const WORDS = new Set(['zh', 'en', 'name', 'url']), MAY_GO = new Set(['about', 'facts', 'how', 'state']);

const blank = (v: Json, key = ''): boolean => (typeof v === 'string' ? !WORDS.has(key) || !v.trim() : v && typeof v === 'object' ? Object.entries(v).every(([k, o]) => blank(o as Json, k)) : true);

/** What goes into the file for what is on the page: rows nobody has written in are dropped, and English that is still missing is marked. */
export function ready(base: Graph, now: Graph): Graph {
  const g: Graph = { root: now.root, nodes: { ...now.nodes } }, paths = pathsOf(g);
  for (const [id, path] of Object.entries(paths)) {
    const n = g.nodes[id]!;
    if ('seq' in n) {
      const left = n.seq.filter((c) => base.nodes[c] || !blank(json(g, c)));
      if (left.length < n.seq.length) g.nodes[id] = { seq: left.length || MAY_GO.has(path.at(-1)!) || base.nodes[id] ? left : n.seq.slice(0, 1) };
    }
  }
  for (const [id, path] of Object.entries(paths)) {
    const n = g.nodes[id]!;
    if (!('map' in n)) continue;
    for (const k of Object.keys(n.map)) if (MAY_GO.has(k) && path.length === 0 && 'seq' in g.nodes[n.map[k]!]! && !seqOf(g, n.map[k]).length) { const { [k]: _, ...map } = (g.nodes[id] as { map: Record<string, string> }).map; g.nodes[id] = { ...n, map }; }
    const zh = valueOf(g, n.map.zh), en = valueOf(g, n.map.en);
    if (path.at(-1) === 'body') { for (const k of ['zh', 'en'] as const) if (n.map[k] && !String(valueOf(g, n.map[k]) ?? '').trim() && String(valueOf(g, n.map[k === 'zh' ? 'en' : 'zh']) ?? '').trim()) { const { [k]: _, ...map } = n.map; g.nodes[id] = { ...n, map }; } continue; }
    if (typeof zh === 'string' && typeof en === 'string' && zh.trim() && (!en.trim() || en.startsWith(TODO))) g.nodes[n.map.en!] = { v: `${TODO}${zh}` };
  }
  return g;
}

/** What is wrong with what has been changed. */
export function faults(file: string, base: Graph, now: Graph): Trouble[] {
  const out: Trouble[] = [], paths = pathsOf(now);
  const siblings = new Map<string, string | undefined>();
  for (const n of Object.values(now.nodes)) if ('map' in n && n.map.en) siblings.set(n.map.en, n.map.zh);
  for (const [id, path] of Object.entries(paths)) {
    const v = valueOf(now, id), was = valueOf(base, id), key = path.at(-1) ?? '';
    if (v === undefined || (base.nodes[id] && v === was)) continue;
    const rule = file === 'stats.yaml' || (file === 'skills.yaml' && key === 'value') ? 'five' : RULES[key], zh = siblings.get(id);
    const text = rule && wrong(rule, key === 'en' && zh ? String(valueOf(now, zh) ?? '') : typeof was === 'string' ? was : key === 'en' || key === 'zh' ? '' : String(v), String(v ?? ''));
    if (text) out.push({ file, id, path, text });
  }
  return out;
}

export function createState(api: Api, storage: Storage | null) {
  const files = signal<Record<string, Opened>>({}), notes = signal<Notes>({ notes: {}, translate: [], stale: [] }), drafts = signal<Record<string, Json>>({}), broken = signal<string[]>([]), pictures = signal<Loaded['pictures']>({ covers: [], posts: [] }), waiting = signal<string[]>([]);
  const problems = signal<Trouble[]>([]), clashes = signal<FileClash[]>([]), message = signal<Message | null>(null), busy = signal(false);
  const dirty: ReadonlySignal<string[]> = computed(() => Object.entries(files.value).filter(([n, f]) => f.base !== f.now || awaits(n, f)).map(([n]) => n));
  /** A work can have named its cover long before there was one; then nothing in the file changes when it comes. */
  const awaits = (n: string, f: Opened) => waiting.value.length > 0 && n.startsWith('works/') && waiting.value.includes(String(valueOf(f.now, mapOf(f.now, f.now.root).image)));
  let count = 0, full = false, chain: Promise<unknown> = Promise.resolve(), timer: ReturnType<typeof setTimeout> | undefined;
  const later = new Map<string, () => Promise<unknown>>(), start = Date.now().toString(36);
  const name = () => `+${start}-${++count}`;

  function keep(key: string, value: unknown): void {
    try { if (value === undefined) storage?.removeItem(key); else storage?.setItem(key, JSON.stringify(value)); } catch { if (!full) { full = true; message.value = { bad: true, text: '浏览器存不下草稿了。写的字还在这一页上，先存一次，别关掉。' }; } }
  }
  const kept = <T>(key: string): T | undefined => { try { const v = storage?.getItem(key); return v ? JSON.parse(v) as T : undefined; } catch { return undefined; } };
  const keptUnder = (prefix: string) => { const out: string[] = []; try { for (let i = 0; i < (storage?.length ?? 0); i++) { const k = storage!.key(i)!; if (k.startsWith(prefix)) out.push(k); } } catch { /* nothing to be had */ } return out; };

  function put(file: string, f: Opened): void {
    const same = f.now === f.base || !diff(f.base, f.now).length, o = same ? { ...f, now: f.base } : f;
    files.value = { ...files.value, [file]: o };
    keep(FILE + file, same ? undefined : o);
  }
  const addClashes = (file: string, list: Clash[]) => { if (list.length) setClashes([...clashes.value, ...list.map((c) => ({ ...c, file }))]); };
  const setClashes = (list: FileClash[]) => { clashes.value = list; keep(CLASHES, list.length ? list : undefined); };

  /** A file as it is on the disk by now, with what has been changed here brought over. False if something didn’t fit. */
  function take(file: string, print: string, graph: Graph, mine?: { base: Graph; now: Graph }): boolean {
    if (!mine || mine.base === mine.now) { put(file, { print, base: graph, now: graph }); return true; }
    const r = carry(mine.base, mine.now, graph);
    put(file, { print, base: graph, now: r.now }); addClashes(file, r.clashes);
    return !r.clashes.length;
  }
  function adopt(l: Loaded, first: boolean): void {
    const next = { ...files.value };
    for (const n of Object.keys(next)) if (!l.files[n] && !l.broken.includes(n)) delete next[n];
    files.value = next; broken.value = l.broken; pictures.value = l.pictures; waiting.value = l.waiting;
    for (const [n, f] of Object.entries(l.files)) {
      const here = first ? kept<Opened>(FILE + n) : files.value[n];
      if (here && here.print === f.print) { if (first) put(n, { ...here, base: f.graph }); } else take(n, f.print, f.graph, here);
    }
    notes.value = { ...l.notes, notes: { ...l.notes.notes } }; drafts.value = { ...l.drafts };
    // Written here but never sent off
    for (const k of keptUnder(NOTE)) note(k.slice(NOTE.length), kept<string>(k) ?? '');
    for (const k of keptUnder(DRAFT)) draft(k.slice(DRAFT.length), kept<{ v: Json | null }>(k)?.v ?? null);
  }

  /** Every change to a file goes through here. Two languages of one post share what stands above the text. */
  function edit(file: string, change: (g: Graph) => void): void {
    const f = files.value[file]; if (!f) return;
    const now: Graph = { root: f.now.root, nodes: { ...f.now.nodes } };
    change(now); put(file, { ...f, now });
    const other = /^posts\/.*\.(zh|en)\.md$/.test(file) ? file.replace(/\.(zh|en)\.md$/, (m) => (m === '.zh.md' ? '.en.md' : '.zh.md')) : '', g = files.value[other];
    if (g && at(now, ['meta'])) {
      const twin: Graph = { root: g.now.root, nodes: { ...g.now.nodes } }, a = mapOf(now, at(now, ['meta'])), head = at(twin, ['meta'])!;
      let changed = false;
      for (const k of new Set([...Object.keys(a), ...Object.keys(mapOf(twin, head))])) {
        const mine = a[k] === undefined ? undefined : json(now, a[k]), theirs = mapOf(twin, head)[k], t = theirs === undefined ? undefined : json(twin, theirs);
        if (alike(mine, t)) continue;
        changed = true;
        for (const l of ['zh', 'en']) if (k === 'title' && theirs) twin.nodes[mapOf(twin, theirs)[l]!] = { v: valueOf(now, mapOf(now, a[k])[l]) ?? '' };
        if (k !== 'title') setField(twin, head, k, mine);
      }
      if (changed) put(other, { ...g, now: twin });
    }
    if (problems.value.length) problems.value = problems.value.filter((p) => p.file !== file || (p.id !== undefined && files.value[file]!.now.nodes[p.id] === f.now.nodes[p.id] && f.now.nodes[p.id] !== undefined));
    if (message.value && !message.value.bad) message.value = null;
  }
  function setField(g: Graph, map: string, key: string, value: Json | undefined): void {
    const n = g.nodes[map] as { map: Record<string, string> }, old = n.map[key];
    if (value === undefined) { const { [key]: _, ...rest } = n.map; g.nodes[map] = { ...n, map: rest }; return; }
    if (old !== undefined && (value === null || typeof value !== 'object') && 'v' in g.nodes[old]!) { g.nodes[old] = { v: value }; return; }
    g.nodes[map] = { ...n, map: { ...n.map, [key]: plant(g, value, name) } };
  }
  /** With a way back, for as long as nothing else has been changed. */
  function step(file: string, text: string, change: (g: Graph) => void): void {
    const before = files.value[file]!;
    edit(file, change);
    message.value = { text, undo: () => { put(file, { ...files.value[file]!, now: before.now }); message.value = null; } };
  }
  const listed = (g: Graph, id: string, change: (seq: string[]) => void) => { const seq = [...seqOf(g, id)]; change(seq); g.nodes[id] = { seq }; };

  function flush(): Promise<unknown> {
    clearTimeout(timer); timer = undefined;
    const now = [...later]; later.clear();
    for (const [k, send] of now) chain = chain.then(() => send().then(() => { if (!later.has(k)) keep(k, undefined); }, () => {}));
    return chain;
  }
  const soon = (key: string, value: unknown, send: () => Promise<unknown>) => { keep(key, value); later.set(key, send); clearTimeout(timer); timer = setTimeout(() => void flush(), 400); };
  function note(piece: string, text: string): void {
    const { [piece]: _, ...rest } = notes.value.notes; notes.value = { ...notes.value, notes: text.trim() ? { ...rest, [piece]: text } : rest };
    soon(NOTE + piece, text, () => api.note(piece, text));
  }
  function draft(key: string, value: Json | null): void {
    const { [key]: _, ...rest } = drafts.value; drafts.value = value === null ? rest : { ...rest, [key]: value };
    soon(DRAFT + key, { v: value }, () => api.draft(key, value));
  }

  async function save(more: Partial<Pick<Save, 'create' | 'drafts'>> = {}): Promise<boolean> {
    if (busy.value) return false;
    busy.value = true;
    try {
      for (let tries = 0; ; tries++) {
        for (const n of dirty.value) { const f = files.value[n]!; put(n, { ...f, now: ready(f.base, f.now) }); }
        const sent = dirty.value.map((n) => [n, files.value[n]!] as const), bad = sent.flatMap(([n, f]) => faults(n, f.base, f.now));
        problems.value = bad;
        if (bad.length) { message.value = { bad: true, text: `还没存：有 ${bad.length} 处要先改一下` }; return false; }
        if (!sent.length && !more.create?.length) { message.value = { text: '没有要存的' }; void flush(); return true; }
        let stale = notes.value.stale;
        for (const [n, f] of sent) stale = restale(stale, n, f.base, f.now);
        await flush();                                                      // a draft must not come in after it has been put on the site
        const r = await api.save({ files: sent.map(([file, f]) => ({ file, print: f.print, ops: diff(f.base, f.now) })), create: more.create ?? [], stale, ...(more.drafts ? { drafts: more.drafts } : {}) });
        if ('changed' in r) {
          const fits = Object.entries(r.changed).map(([n, f]) => take(n, f.print, f.graph, files.value[n])).every(Boolean);
          if (fits && tries < 3) continue;
          message.value = { bad: true, text: '文件刚被别的程序改过，有几处和你写的撞上了。选好留哪个，再存一次。' }; return false;
        }
        if ('busy' in r) { message.value = { bad: true, text: r.busy }; return false; }
        if ('errors' in r) {
          problems.value = r.errors.map((p) => { const g = files.value[p.file]?.now, id = g && at(g, p.path); return { ...p, ...(id !== undefined && id !== '' ? { id } : {}) }; });
          message.value = { bad: true, text: `没存：${r.errors.length > 1 ? `有 ${r.errors.length} 处不对` : r.errors[0]!.text}` }; return false;
        }
        for (const [n, f] of Object.entries(r.files)) {
          const mine = sent.find(([o]) => o === n)?.[1], here = files.value[n];
          take(n, f.print, f.graph, mine && here && here.now !== mine.now ? { base: mine.now, now: here.now } : undefined);
        }
        waiting.value = waiting.value.filter((p) => !sent.some(([, f]) => valueOf(f.now, mapOf(f.now, f.now.root).image) === p));
        notes.value = { ...notes.value, stale };
        if (more.drafts?.length) { drafts.value = Object.fromEntries(Object.entries(drafts.value).filter(([k]) => !more.drafts!.includes(k))); for (const k of more.drafts) { later.delete(DRAFT + k); keep(DRAFT + k, undefined); } }
        message.value = { text: r.also.length ? `存好了。另外看出来几处原来就有的问题，请让 Claude 看一下：${r.also.join('；')}` : '存好了' };
        return true;
      }
    } catch (e) {
      message.value = { bad: true, text: /fetch|network/i.test((e as Error).message) ? '存不了：本机服务没开着。写的字都还在，再双击一次“改内容”，回来再存。' : `没存上：${(e as Error).message}。写的字都还在。` };
      return false;
    } finally { busy.value = false; }
  }

  return {
    files, notes, drafts, broken, pictures, dirty, problems, clashes, message, busy, note, draft, save, name,
    async load() { clashes.value = kept<FileClash[]>(CLASHES) ?? []; adopt(await api.all(), true); },
    /** Looks whether anybody else has changed something meanwhile. */
    async refresh() { if (busy.value) return; try { const l = await api.all(); if (!busy.value) adopt(l, false); } catch { /* it will say so when it can’t save */ } },
    /** The words of one box. */
    set(file: string, id: string, value: Scalar) { edit(file, (g) => { g.nodes[id] = { v: value }; }); },
    /** A field of its own; undefined takes it away. */
    put(file: string, map: string, key: string, value: Json | undefined) { edit(file, (g) => setField(g, map, key, value)); },
    insert(file: string, list: string, index: number, value: Json) { edit(file, (g) => { const id = plant(g, value, name); listed(g, list, (s) => s.splice(index, 0, id)); }); },
    remove(file: string, list: string, index: number, what = '一条') { step(file, `删掉了${what}`, (g) => listed(g, list, (s) => s.splice(index, 1))); },
    move(file: string, list: string, from: number, to: number) { edit(file, (g) => listed(g, list, (s) => { s.splice(to, 0, ...s.splice(from, 1)); })); },
    edit, step,
    /** A picture that has just been handed over. */
    shown(kind: Pictures, name: string) { pictures.value = { ...pictures.value, [kind]: [...pictures.value[kind], name] }; if (kind === 'covers') waiting.value = [...waiting.value, name]; },
    /** Puts a whole file back to something else. */
    swap(file: string, now: Graph) { edit(file, (g) => { g.nodes = { ...now.nodes }; }); },
    settle(c: FileClash, keepWhich: 'mine' | 'theirs') {
      if (keepWhich === 'mine') {
        const g = files.value[c.file]?.now, into = g && at(g, c.path.slice(0, -1)), key = c.path.at(-1)!, id = g && at(g, c.path);
        if (!g || into === undefined || !('map' in g.nodes[into]!)) { message.value = { bad: true, text: '原来那一处已经没有了，放不回去。把字复制走，自己找个地方写。' }; return; }
        if (id !== undefined && 'v' in g.nodes[id]! && (typeof c.mine !== 'object' || c.mine === null)) edit(c.file, (x) => { x.nodes[id] = { v: c.mine as Scalar }; }); else edit(c.file, (x) => setField(x, into, key, c.mine));
      }
      setClashes(clashes.value.filter((o) => o !== c));
    },
    /** The English is fine as it is. */
    settled(file: string, zh: string, en: string) { notes.value = { ...notes.value, stale: notes.value.stale.filter((s) => !(s.file === file && s.zh === zh.trimEnd() && s.en === en.trimEnd())) }; const list = notes.value.stale; chain = chain.then(() => api.stale(list).catch(() => {})); },
    translate(piece: string, on: boolean) { notes.value = { ...notes.value, translate: [...notes.value.translate.filter((p) => p !== piece), ...(on ? [piece] : [])] }; chain = chain.then(() => api.translate(piece, on).catch(() => {})); },
    /** Until everything has been sent off. */
    idle: () => flush(),
  };
}
export type { Signal };
