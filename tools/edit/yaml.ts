import { Alias, Document, isAlias, isCollection, isMap, isScalar, isSeq, parseDocument, Scalar, visit, type Node as YNode, type Pair, type YAMLMap, type YAMLSeq } from 'yaml';
import { childId, type Graph, type Json, type Note, type Op } from './graph.ts';

const PRINT = { lineWidth: 0 } as const;
type Doc = Document<YNode, false>;

/** A post: the lines between two `---`, and the text under them. */
const POST = /^(\s*---[ \t]*\n)([\s\S]*?)(\n---[ \t]*(?:\n|$))([\s\S]*)$/;
const tidy = (text: string) => text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');

function read(text: string): Doc {
  const d = parseDocument(text);
  if (d.errors[0]) throw d.errors[0];
  return d as unknown as Doc;
}

/** Every node under the path where it stands, and what each alias stands for. */
function survey(doc: Doc, root: string): { ids: Map<string, YNode>; targets: Map<Alias, YNode>; named: Map<YNode, string> } {
  const ids = new Map<string, YNode>(), named = new Map<YNode, string>(), targets = new Map<Alias, YNode>(), anchors = new Map<string, YNode>();
  const walk = (n: YNode | null, id: string) => {
    if (!n) return;
    if (isAlias(n)) { targets.set(n, anchors.get(n.source)!); return; }
    ids.set(id, n); named.set(n, id);
    if ((n as YAMLMap).anchor) anchors.set((n as YAMLMap).anchor!, n);
    if (isMap(n)) for (const p of n.items) walk(p.value as YNode | null, childId(id, String((p.key as Scalar).value)));
    else if (isSeq(n)) n.items.forEach((o, i) => walk(o as YNode, childId(id, i)));
  };
  walk(doc.contents, root);
  return { ids, targets, named };
}

const said = (s: string | null | undefined) => s?.split('\n').map((l) => l.trim()).join('\n').trim() || undefined;

function chart(text: string, root: string, out: Graph['nodes']): void {
  const doc = read(text), { ids, targets, named } = survey(doc, root);
  const idOf = (n: unknown, where: string): string => {
    if (n === null) { out[where] = { v: null }; return where; }
    return named.get(isAlias(n) ? targets.get(n)! : (n as YNode))!;
  };
  for (const [id, n] of ids) {
    if (isScalar(n)) out[id] = { v: n.value as string };
    else if (isSeq(n)) out[id] = { seq: n.items.map((o, i) => idOf(o, childId(id, i))) };
    else if (isMap(n)) {
      const map: Record<string, string> = {}, notes: Record<string, Note> = {};
      n.items.forEach((p, i) => {
        const key = p.key as Scalar, k = String(key.value), over = said(key.commentBefore ?? (i === 0 ? (n.commentBefore ?? (n === doc.contents ? doc.commentBefore : undefined)) : undefined)), side = said((p.value as YNode | null)?.comment);
        map[k] = idOf(p.value, childId(id, k));
        if (over || side) notes[k] = { ...(over ? { over } : {}), ...(side ? { side } : {}) };
      });
      out[id] = { map, ...(Object.keys(notes).length ? { notes } : {}) };
    }
  }
}

/** `posts/*.md` reads as { meta, body }, `papers/*.md` as { body }. */
export function open(name: string, raw: string): Graph {
  const text = tidy(raw), nodes: Graph['nodes'] = {};
  if (!name.endsWith('.md')) { chart(text, '', nodes); if (!nodes['']) nodes[''] = { map: {} }; return { root: '', nodes }; }
  const m = name.startsWith('posts/') ? POST.exec(text) : null;
  if (m) chart(m[2]!, '/meta', nodes);
  nodes['/body'] = { v: m ? m[4]! : text };
  nodes[''] = { map: { ...(m ? { meta: '/meta' } : {}), body: '/body' } };
  return { root: '', nodes };
}

const tail = (s: string) => /\n*$/.exec(s)![0];
/** The page shows a long text without the line ends after it; they come back as they were. */
const ended = (was: string, is: string) => (is.trim() === '' || tail(is) ? is : is + tail(was));

function make(doc: Doc, value: Json, like?: YNode): YNode {
  const n = doc.createNode(value) as YNode;
  visit(n as never, { Scalar(_, s) { if (typeof s.value === 'string' && s.value.includes('\n')) s.type = Scalar.BLOCK_LITERAL; } });
  if (isCollection(n) && isCollection(like) && like.flow) n.flow = true;
  return n;
}

function change(text: string, root: string, ops: Op[]): string {
  const doc = read(text), { ids, targets } = survey(doc, root);
  if (!doc.contents) doc.contents = doc.createNode({}) as never;
  const get = (id: string) => { const n = ids.get(id) ?? (id === root ? doc.contents : undefined); if (!n) throw new Error(`没有这一处：${id}`); return n; };
  let count = 0;
  const free = () => { const used = new Set([...ids.values()].map((n) => (n as YAMLMap).anchor)); do count++; while (used.has(`s${count}`)); return `s${count}`; };
  const pointTo = (n: YNode) => { (n as YAMLMap).anchor ??= free(); const a = new Alias((n as YAMLMap).anchor!); targets.set(a, n); return a; };

  // Lists are read before anything moves
  const slots = new Map(ops.flatMap((o) => ('list' in o ? [[o.list, [...(get(o.list) as YAMLSeq<YNode>).items]] as const] : [])));
  for (const o of ops) {
    if ('set' in o) {
      const n = get(o.set) as Scalar;
      const was = n.value;
      n.value = typeof was === 'string' && typeof o.to === 'string' && n.type === Scalar.BLOCK_LITERAL ? ended(was, o.to) : o.to;
      delete n.source;
      if (typeof n.value === 'string' && n.value.includes('\n') && (n.type === Scalar.PLAIN || !n.type)) n.type = Scalar.BLOCK_LITERAL;
    } else if ('put' in o) {
      const m = get(o.put) as YAMLMap;
      if (o.to === undefined) m.delete(o.key);
      else {
        const pair = m.items.find((p) => String((p.key as Scalar).value) === o.key) as Pair | undefined, node = make(doc, o.to, pair ? targets.get(pair.value as Alias) ?? (pair.value as YNode) : undefined);
        if (pair) pair.value = node; else m.add(doc.createPair(o.key, node) as never);
      }
    } else {
      const list = get(o.list) as YAMLSeq<YNode>, left = [...slots.get(o.list)!];
      const like = left.map((n) => targets.get(n as Alias) ?? n)[0];
      list.items = o.to.map((t) => {
        if (typeof t !== 'string') return make(doc, t.new, like);
        const n = get(t), i = left.findIndex((x) => (targets.get(x as Alias) ?? x) === n);
        return i < 0 ? pointTo(n) : left.splice(i, 1)[0]!;
      });
    }
  }
  settle(doc, targets, free);
  return doc.toString(PRINT);
}

/** An alias may only stand after what it stands for. Where the original has been taken out or has moved behind it, the first place that still needs it gets the original. */
function settle(doc: Doc, targets: Map<Alias, YNode>, free: () => string): void {
  const placed = new Set<YNode>();
  const put = (n: YNode | null): YNode | null => {
    if (!n) return n;
    const real = isAlias(n) ? targets.get(n)! : n;
    if (placed.has(real)) {
      if (isAlias(n)) return n;
      (real as YAMLMap).anchor ??= free();
      const a = new Alias((real as YAMLMap).anchor!); targets.set(a, real); return a;
    }
    placed.add(real);
    if (isMap(real)) for (const p of real.items) p.value = put(p.value as YNode | null);
    else if (isSeq(real)) real.items = real.items.map((o) => put(o as YNode));
    return real;
  };
  doc.contents = put(doc.contents) as never;
  // A name may have been used twice: every alias must still find its own
  for (let again = true; again;) {
    again = false;
    const last = new Map<string, YNode>();
    visit(doc as never, { Node(_, n) {
      if (!isAlias(n)) { if ((n as YAMLMap).anchor) last.set((n as YAMLMap).anchor!, n as YNode); return undefined; }
      const real = targets.get(n)! as YAMLMap;
      if (last.get(n.source) === real) return undefined;
      real.anchor = free();
      for (const [a, t] of targets) if (t === real) a.source = real.anchor;
      again = true;
      return visit.BREAK;
    } });
  }
}

const under = (o: Op, id: string) => { const at = 'set' in o ? o.set : 'put' in o ? o.put : o.list; return at === id || at.startsWith(`${id}/`); };

export function apply(name: string, raw: string, ops: Op[]): string {
  const text = tidy(raw);
  if (!ops.length) return text;
  if (!name.endsWith('.md')) return change(text, '', ops);
  const m = name.startsWith('posts/') ? POST.exec(text) : null, was = m ? m[4]! : text, head = ops.filter((o) => under(o, '/meta')), set = ops.find((o) => 'set' in o && o.set === '/body') as { to: string } | undefined;
  if (head.length + (set ? 1 : 0) !== ops.length) throw new Error(`${name} 里没有这一处`);
  const body = set ? ended(was, set.to) : was;
  return m ? m[1]! + (head.length ? change(m[2]!, '/meta', head).replace(/\n$/, '') : m[2]!) + m[3]! + body : body;
}

/** A new file. */
export function write(name: string, value: Json): string {
  const print = (v: Json) => { const doc = new Document() as unknown as Doc; doc.contents = make(doc, v) as never; return doc.toString(PRINT); };
  if (!name.endsWith('.md')) return print(value);
  const { meta, body } = value as { meta?: Json; body: string };
  return `${meta ? `---\n${print(meta)}---\n` : ''}${body}`;
}
