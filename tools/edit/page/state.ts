import { batch, computed, signal, type ReadonlySignal, type Signal } from '@preact/signals';
import { alike, at, diff, json, mapOf, plant, seqOf, valueOf, type Graph, type Json, type Scalar } from '../graph.ts';
import { carry, matching, near, pathsOf, type Clash } from '../merge.ts';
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
export interface Message { text: string; bad?: true; /** takes the last step back */ undo?: () => void; /** the file that step was in */ file?: string }
/** Every open tab keeps what it hasn’t saved under a name of its own; what a closed one left behind is taken over by the next. */
export interface Tab { id: string; alive(): Promise<string[]> }
export type State = ReturnType<typeof createState>;

const KEEP = 'offshore-edit:', FILES = `${KEEP}file:`, CLASH = `${KEEP}clashes:`, NOTE = `${KEEP}note:`, DRAFT = `${KEEP}draft:`;
const RULES: Record<string, Rule> = { zh: 'zh', en: 'en', name: 'one', body: 'one', length: 'length', updated: 'day', added: 'day', url: 'url', repo: 'url', year: 'year' };
const WORDS = new Set(['zh', 'en', 'name', 'url']), MAY_GO = new Set(['about', 'facts', 'how', 'state']);

/** Nobody has written in it. A choice that leads somewhere has been meant, even without words. */
const blank = (v: Json, key = ''): boolean => (key === 'go' ? false : typeof v === 'string' ? !WORDS.has(key) || !v.trim() : v && typeof v === 'object' ? Object.entries(v).every(([k, o]) => blank(o as Json, k)) : true);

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
    const rule: Rule | undefined = path.includes('body') ? (key === 'body' ? 'body' : undefined) : file.startsWith('posts/') && key === 'date' ? 'day' : file === 'stats.yaml' || (file === 'skills.yaml' && key === 'value') ? 'five' : RULES[key], zh = siblings.get(id);
    const text = rule && wrong(rule, key === 'en' && zh ? String(valueOf(now, zh) ?? '') : typeof was === 'string' ? was : key === 'en' || key === 'zh' ? '' : String(v), String(v ?? ''));
    if (text) out.push({ file, id, path, text });
  }
  return out;
}

/** How much of what one file says another says too, from 0 to 1. */
function likeness(a: Graph, b: Graph): number {
  const words = (g: Graph) => Object.values(g.nodes).flatMap((n) => ('v' in n && typeof n.v === 'string' && n.v.trim() ? [n.v.trim()] : [])), x = words(a), y = new Set(words(b));
  return x.length ? x.filter((w) => y.has(w)).length / x.length : 0;
}
const kindOf = (file: string) => file.replace(/\/.*?((\.(zh|en))?\.\w+)$/, '/*$1');

export function createState(api: Api, storage: Storage | null, tab: Tab = { id: '1', alive: async () => ['1'] }) {
  const FILE = `${FILES}${tab.id}:`, CLASHES = `${CLASH}${tab.id}`;
  const files = signal<Record<string, Opened>>({}), notes = signal<Notes>({ notes: {}, translate: [], stale: [] }), drafts = signal<Record<string, Json>>({}), broken = signal<string[]>([]), pictures = signal<Loaded['pictures']>({ covers: [], posts: [] }), waiting = signal<string[]>([]);
  const problems = signal<Trouble[]>([]), clashes = signal<FileClash[]>([]), message = signal<Message | null>(null), busy = signal(false), renamed = signal<Record<string, string>>({});
  let shifted: ((file: string, follow: (id: string) => string | undefined, /** its name by now */ to: string) => void) | undefined;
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
    const was = files.value[file], r = mine && mine.base !== mine.now ? carry(mine.base, mine.now, graph) : undefined, old = mine?.now ?? was?.now;
    let same: Map<string, string> | undefined;
    const follow = r?.follow ?? ((id: string) => (same ??= old ? matching(old, graph) : new Map()).get(id));
    if (was && was.print !== print && message.value?.file === file) message.value = null;                     // it would take back what somebody else has written since
    if (clashes.value.some((c) => c.file === file && c.at !== undefined) && old) setClashes(clashes.value.map((c) => { if (c.file !== file || c.at === undefined) return c; const { at: from, ...rest } = c, to = follow(from); return to === undefined ? rest : { ...rest, at: to }; }));
    put(file, { print, base: graph, now: r?.now ?? graph }); if (r) addClashes(file, r.clashes);
    shifted?.(file, follow, file);
    return !r?.clashes.length;
  }
  /** Where a file that isn’t there any more has gone: to one of its kind that is new here and says mostly the same. */
  function heir(file: string, says: Graph, l: Loaded, known: string[] = []): string | undefined {
    const [best] = Object.entries(l.files).filter(([n]) => !known.includes(n) && kindOf(n) === kindOf(file)).map(([n, f]) => [n, likeness(says, f.graph)] as const).sort((a, b) => b[1] - a[1]);
    return best && best[1] >= 0.5 ? best[0] : undefined;
  }
  /** Words for a file that has gone: they go along to its new name, or are shown to be saved by hand. */
  function gone(file: string, f: Opened, to: string | undefined): void {
    keep(FILE + file, undefined);
    if (to !== undefined) { renamed.value = { ...renamed.value, [file]: to }; setClashes(clashes.value.map((c) => (c.file === file ? { ...c, file: to } : c))); const t = files.value[to]!, r = carry(f.base, f.now, t.now); put(to, { ...t, now: r.now }); addClashes(to, r.clashes); shifted?.(file, r.follow, to); return; }
    if (f.base === f.now) return;
    const paths = pathsOf(f.now), was = pathsOf(f.base);
    addClashes(file, diff(f.base, f.now).flatMap((op): Clash[] => {
      if ('set' in op) return [{ path: paths[op.set] ?? was[op.set]!, was: valueOf(f.base, op.set)!, mine: op.to }];
      if ('put' in op) return op.to === undefined ? [] : [{ path: [...(paths[op.put] ?? was[op.put]!), op.key], mine: op.to }];
      return [{ path: paths[op.list] ?? was[op.list]!, mine: json(f.now, op.list) }];
    }));
  }
  /** All at once: half of it would show a page whose file has gone and not where to. */
  const adopt = (l: Loaded, first: boolean): void => batch(() => {
    const next = { ...files.value };
    const lost = Object.entries(first ? Object.fromEntries(keptUnder(FILE).map((k) => [k.slice(FILE.length), kept<Opened>(k)!])) : next).filter(([n, f]) => f && !l.files[n] && !l.broken.includes(n)), known = first ? [] : Object.keys(files.value);
    for (const [n] of lost) delete next[n];
    files.value = next; broken.value = l.broken; pictures.value = l.pictures; waiting.value = l.waiting;
    for (const [n, f] of Object.entries(l.files)) {
      const here = first ? kept<Opened>(FILE + n) : files.value[n];
      if (here && here.print === f.print) { if (first) put(n, { ...here, base: f.graph }); } else take(n, f.print, f.graph, here);
    }
    for (const [n, f] of lost) gone(n, f, heir(n, f.base, l, known));
    notes.value = { ...l.notes, notes: { ...l.notes.notes } }; drafts.value = { ...l.drafts };
    // Written here but never sent off
    for (const k of keptUnder(NOTE)) note(k.slice(NOTE.length), kept<string>(k) ?? '');
    for (const k of keptUnder(DRAFT)) draft(k.slice(DRAFT.length), kept<{ v: Json | null }>(k)?.v ?? null);
  });

  /** What tabs that have been closed never saved. */
  async function inherit(l: Loaded): Promise<void> {
    const alive = new Set([...await tab.alive(), tab.id]), left = (prefix: string) => keptUnder(prefix).filter((k) => !alive.has(k.slice(prefix.length).split(':')[0]!));
    for (const k of left(FILES)) {
      const n = k.slice(FILES.length).replace(/^[^:]*:/, ''), theirs = kept<Opened>(k), f = files.value[n];
      if (theirs && f) { const r = theirs.print === f.print && f.base === f.now ? { now: theirs.now, clashes: [] } : carry(theirs.base, theirs.now, f.now); put(n, { ...f, now: r.now }); addClashes(n, r.clashes); } else if (theirs) gone(n, theirs, heir(n, theirs.base, l));
      keep(k, undefined);
    }
    for (const k of left(CLASH)) { setClashes([...clashes.value, ...kept<FileClash[]>(k) ?? []]); keep(k, undefined); }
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
    message.value = { text, file, undo: () => { put(file, { ...files.value[file]!, now: before.now }); message.value = null; } };
  }
  const listed = (g: Graph, id: string, change: (seq: string[]) => void) => { const seq = [...seqOf(g, id)]; change(seq); g.nodes[id] = { seq }; };

  function flush(): Promise<unknown> {
    clearTimeout(timer); timer = undefined;
    const now = [...later]; later.clear();
    for (const [k, send] of now) chain = chain.then(() => send().then(() => { if (!later.has(k)) keep(k, undefined); }, () => { if (!later.has(k)) later.set(k, send); }));                 // it goes along next time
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
        if (!sent.length && !more.create?.length) {
          await flush();
          const there = Object.keys(notes.value.notes).length > 0;
          message.value = later.size ? { bad: true, text: `${there ? '留言' : '刚写的'}还没送出去：本机服务没开着。字都还在，再双击一次“改内容”，回来再按保存。` } : { text: there ? '没有别的要存，留言都记下了' : '没有要存的' };
          return !later.size;
        }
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
        message.value = { text: r.also.length ? '存好了。另外看出来几处原来就有的问题，请让 Claude 看一下。' : '存好了' };
        return true;
      }
    } catch (e) {
      message.value = { bad: true, text: /fetch|network|本机服务/i.test((e as Error).message) ? '存不了：本机服务没开着。写的字都还在，再双击一次“改内容”，回来再存。' : `没存上：${(e as Error).message}。写的字都还在。` };
      return false;
    } finally { busy.value = false; }
  }

  return {
    files, notes, drafts, broken, pictures, dirty, problems, clashes, message, busy, renamed, note, draft, save, name,
    async load() { clashes.value = kept<FileClash[]>(CLASHES) ?? []; const l = await api.all(); adopt(l, true); await inherit(l); },
    /** Looks whether anybody else has changed something meanwhile. */
    async refresh() { if (busy.value) return; try { const l = await api.all(); if (!busy.value) adopt(l, false); if (later.size) void flush(); } catch { /* it will say so when it can’t save */ } },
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
        const g = files.value[c.file]?.now, n = c.at === undefined ? undefined : g?.nodes[c.at], id = c.key === undefined ? c.at : n && 'map' in n ? n.map[c.key] : undefined;
        if (!g || !n) { message.value = { bad: true, text: '原来那一处已经没有了，放不回去。把字复制走，自己找个地方写。' }; return; }
        // Only over what was shown beside it, never over whatever may stand there by now
        if (!near(id === undefined ? undefined : json(g, id), c.theirs)) { message.value = { bad: true, text: '那一处后来又变了，没有替换。要用就把字复制过去。' }; return; }
        edit(c.file, (x) => {
          if (c.key !== undefined) setField(x, c.at!, c.key, c.mine);
          else if (Array.isArray(c.mine)) { const free = [...seqOf(x, c.at)]; x.nodes[c.at!] = { seq: c.mine.map((v) => { const i = free.findIndex((o) => alike(json(x, o), v)); return i < 0 ? plant(x, v, name) : free.splice(i, 1)[0]!; }) }; }      // what is still the same stays shared
          else x.nodes[c.at!] = { v: c.mine as Scalar };
        });
      }
      setClashes(clashes.value.filter((o) => o !== c));
    },
    /** The English is fine as it is. */
    settled(file: string, zh: string, en: string) { const post = (f: string) => (f.startsWith('posts/') ? f.replace(/\.(zh|en)\.md$/, '') : f); notes.value = { ...notes.value, stale: notes.value.stale.filter((s) => !(post(s.file) === post(file) && s.zh === zh.trimEnd() && s.en === en.trimEnd())) }; later.set('stale', () => api.stale(notes.value.stale)); void flush(); },
    translate(piece: string, on: boolean) { notes.value = { ...notes.value, translate: [...notes.value.translate.filter((p) => p !== piece), ...(on ? [piece] : [])] }; later.set(`translate:${piece}`, () => api.translate(piece, on)); void flush(); },
    /** Calls back whenever a file has been read anew, so that the cursor can go where its line has gone. */
    onShift(f: NonNullable<typeof shifted>) { shifted = f; },
    /** Until everything has been sent off. */
    idle: () => flush(),
  };
}
export type { Signal };
