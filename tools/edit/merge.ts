import { alike, diff, json, mapOf, seqOf, valueOf, type Graph, type Json } from './graph.ts';

/** Where each node is first come upon, walking from the root. */
export function pathsOf(g: Graph): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  const walk = (id: string, path: string[]) => {
    if (out[id]) return;
    out[id] = path;
    for (const [k, c] of Object.entries(mapOf(g, id))) walk(c, [...path, k]);
    seqOf(g, id).forEach((c, i) => walk(c, [...path, String(i)]));
  };
  walk(g.root, []);
  return out;
}

/** The longest run of equal things two lists have in common, as pairs of positions. */
function common(a: Json[], b: Json[]): [number, number][] {
  const n = a.length, m = b.length, len = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0)), same = a.map((x) => b.map((y) => alike(x, y)));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) len[i]![j] = same[i]![j] ? len[i + 1]![j + 1]! + 1 : Math.max(len[i + 1]![j]!, len[i]![j + 1]!);
  const out: [number, number][] = [];
  for (let i = 0, j = 0; i < n && j < m;) if (same[i]![j]) { out.push([i, j]); i++; j++; } else if (len[i + 1]![j]! >= len[i]![j + 1]!) i++; else j++;
  return out;
}
/** What lies between the pairs, on either side. */
function gaps(pairs: [number, number][], n: number, m: number): [number[], number[]][] {
  const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);
  return [...pairs, [n, m] as [number, number]].map(([i, j], k) => { const [p, q] = k ? pairs[k - 1]! : [-1, -1]; return [range(p + 1, i), range(q + 1, j)]; });
}

export interface Clash { path: string[]; was?: Json; mine?: Json; theirs?: Json }

/** Which node of a newer file is which of the older one. Never by position alone, unless nothing in the list has changed. */
function matching(base: Graph, fresh: Graph): Map<string, string> {
  const out = new Map<string, string>();
  const pair = (b: string, f: string) => {
    if (out.has(b)) return;
    out.set(b, f);
    const theirs = mapOf(fresh, f);
    for (const [k, c] of Object.entries(mapOf(base, b))) if (theirs[k] !== undefined) pair(c, theirs[k]);
    const x = seqOf(base, b), y = seqOf(fresh, f), a = x.map((i) => json(base, i)), z = y.map((i) => json(fresh, i));
    if (alike(a, z)) { x.forEach((c, i) => pair(c, y[i]!)); return; }
    const once = (list: Json[], v: Json) => list.filter((o) => alike(o, v)).length === 1;
    const sure = a.flatMap((v, i) => (once(a, v) && once(z, v) ? [[i, z.findIndex((o) => alike(o, v))] as [number, number]] : []));
    for (const [i, j] of sure) pair(x[i]!, y[j]!);
    if (sure.some(([, j], i) => i && sure[i - 1]![1] > j)) return;                         // put in another order: what is left could be anything
    for (const [l, r] of gaps(sure, a.length, z.length)) if (l.length === r.length) l.forEach((i, k) => pair(x[i]!, y[r[k]!]!));
  };
  pair(base.root, fresh.root);
  return out;
}

/** Brings what was changed between `base` and `now` over to a newer file. What no longer fits is left alone and handed back. */
export function carry(base: Graph, now: Graph, fresh: Graph): { now: Graph; clashes: Clash[] } {
  const out = structuredClone(fresh), clashes: Clash[] = [], to = matching(base, fresh), paths = pathsOf(base);
  const over = (id: string): string => {
    if (base.nodes[id]) { const f = to.get(id); if (f !== undefined) return f; }
    const n = now.nodes[id]!;
    out.nodes[id] = 'v' in n ? n : 'seq' in n ? { seq: n.seq.map(over) } : { map: Object.fromEntries(Object.entries(n.map).map(([k, c]) => [k, over(c)])) };
    return id;
  };
  const clash = (path: string[], was: Json | undefined, mine: Json | undefined, theirs: Json | undefined) => { if (!alike(mine, theirs)) clashes.push({ path, ...(was !== undefined ? { was } : {}), ...(mine !== undefined ? { mine } : {}), theirs }); };
  for (const op of diff(base, now)) {
    if ('set' in op) {
      const f = to.get(op.set), was = valueOf(base, op.set), theirs = valueOf(fresh, f);
      if (f !== undefined && theirs === was) out.nodes[f] = { v: op.to }; else clash(paths[op.set]!, was, op.to, theirs);
    } else if ('put' in op) {
      const f = to.get(op.put), b = mapOf(base, op.put)[op.key], t = mapOf(fresh, f)[op.key], was = b === undefined ? undefined : json(base, b), theirs = t === undefined ? undefined : json(fresh, t);
      if (f === undefined || !alike(was, theirs)) { clash([...paths[op.put]!, op.key], was, op.to, theirs); continue; }
      if (op.to === undefined) delete mapOf(out, f)[op.key]; else mapOf(out, f)[op.key] = over(mapOf(now, op.put)[op.key]!);
    } else {
      const f = to.get(op.list), was = seqOf(base, op.list), theirs = seqOf(fresh, f);
      if (f !== undefined && was.length === theirs.length && was.every((c, i) => to.get(c) === theirs[i])) out.nodes[f] = { seq: seqOf(now, op.list).map(over) };
      else clash(paths[op.list]!, json(base, op.list), json(now, op.list), f !== undefined ? json(fresh, f) : undefined);
    }
  }
  return { now: out, clashes };
}

export interface Change {
  /** where it is now, or where it was if it is gone */ path: string[]; kind: 'text' | 'added' | 'gone' | 'moved'; was?: Json; is?: Json;
  /** what to put it back with: the node then and now, and the map or list it hangs in */ then?: string; id?: string; into?: string; key?: string; index?: number;
}

const leaves = (v: Json): string[] => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, o]) => (k === 'who' ? [] : leaves(o as Json))) : []);
const akin = (a: Json, b: Json): number => { const y = leaves(b); return leaves(a).filter((s) => y.includes(s)).length; };

function compare(head: Graph, now: Graph): { list: Change[]; pairs: Map<string, string> } {
  const list: Change[] = [], pairs = new Map<string, string>(), done = new Set<string>();
  const walk = (h: string, n: string, path: string[], into: string, key: string) => {
    if (done.has(`${h} ${n}`)) return;
    done.add(`${h} ${n}`);
    if (!pairs.has(h)) pairs.set(h, n);
    const a = head.nodes[h]!, b = now.nodes[n]!;
    if ('map' in a && 'map' in b) {
      for (const k of new Set([...Object.keys(a.map), ...Object.keys(b.map)])) {
        const x = a.map[k], y = b.map[k], here = { path: [...path, k], into: n, key: k };
        if (y === undefined) list.push({ ...here, kind: 'gone', was: json(head, x!), then: x! });
        else if (x === undefined) list.push({ ...here, kind: 'added', is: json(now, y), id: y });
        else walk(x, y, here.path, n, k);
      }
    } else if ('seq' in a && 'seq' in b) {
      const from = list.length, A = a.seq.map((i) => json(head, i)), B = b.seq.map((i) => json(now, i)), same = common(A, B), partner = new Map<number, number>(same);
      const loose = gaps(same, A.length, B.length), left = new Set(loose.flatMap(([l]) => l)), come = new Set(loose.flatMap(([, r]) => r));
      const moved: [number, number][] = [];
      for (const i of [...left]) { const j = [...come].find((o) => alike(A[i], B[o])); if (j !== undefined) { moved.push([i, j]); left.delete(i); come.delete(j); } }
      for (const [l, r] of loose) {
        const x = l.filter((i) => left.has(i)), y = r.filter((j) => come.has(j));
        for (const i of x) { const best = y.filter((j) => come.has(j)).sort((p, q) => akin(A[i]!, B[q]!) - akin(A[i]!, B[p]!))[0]; if (best !== undefined && (akin(A[i]!, B[best]!) > 0 || x.length === y.length)) { partner.set(i, best); left.delete(i); come.delete(best); } }
      }
      /** Where something that stood at `i` belongs now: right after what still stands before it. */
      const place = (i: number) => { for (let k = i - 1; k >= 0; k--) { const j = partner.get(k); if (j !== undefined) return j + 1; } return 0; };
      for (const [i, j] of [...partner].sort((p, q) => p[1] - q[1])) walk(a.seq[i]!, b.seq[j]!, [...path, String(j)], n, String(j));
      for (const [i, j] of moved) { list.push({ path: [...path, String(j)], kind: 'moved', was: A[i]!, is: B[j]!, id: b.seq[j]!, then: a.seq[i]!, into: n, key: String(j), index: place(i) }); if (!pairs.has(a.seq[i]!)) pairs.set(a.seq[i]!, b.seq[j]!); }
      for (const j of come) list.push({ path: [...path, String(j)], kind: 'added', is: B[j]!, id: b.seq[j]!, into: n, key: String(j) });
      for (const i of left) list.push({ path: [...path, String(i)], kind: 'gone', was: A[i]!, then: a.seq[i]!, into: n, index: place(i) });
      list.push(...list.splice(from).sort((p, q) => Number(p.path[path.length]) - Number(q.path[path.length])));      // in the order they are read
    } else if (!('v' in a && 'v' in b && a.v === b.v)) list.push({ path, kind: 'text', was: json(head, h), is: json(now, n), id: n, then: h, into, key });
  };
  walk(head.root, now.root, [], '', '');
  return { list, pairs };
}

/** What differs from the last commit, matched by what it says and not by its number. */
export const changes = (head: Graph, now: Graph): Change[] => compare(head, now).list;

/** Puts what `head` has at `id` into `out`; a thing that is still used somewhere is the same thing again. `deep` also puts back what has changed inside it. */
function graft(head: Graph, out: Graph, pairs: Map<string, string>, id: string, deep: boolean): string {
  const made = new Map<string, string>();
  let count = 0;
  const go = (h: string): string => {
    const n = head.nodes[h]!, known = pairs.get(h);
    if (made.has(h)) return made.get(h)!;
    if (known !== undefined && !deep) return known;
    let to = known;
    if (to === undefined) do to = `+r${++count}`; while (out.nodes[to]);
    made.set(h, to); out.nodes[to] ??= { v: null };
    const old = out.nodes[to]!, notes = 'map' in old ? old.notes : undefined;
    out.nodes[to] = 'v' in n ? { v: n.v } : 'seq' in n ? { seq: n.seq.map(go) } : { map: Object.fromEntries(Object.entries(n.map).map(([k, c]) => [k, go(c)])), ...(notes ? { notes } : {}) };
    return to;
  };
  return go(id);
}

/** Takes one change back. Undefined where it would not come out as it was: then the whole passage has to go back. */
export function restore(head: Graph, now: Graph, c: Change): Graph | undefined {
  const { list: before, pairs } = compare(head, now), out = structuredClone(now), into = out.nodes[c.into!]!;
  if (c.kind === 'text') {
    const n = head.nodes[c.then!]!;
    if ('v' in n && 'v' in now.nodes[c.id!]!) out.nodes[c.id!] = { v: n.v };
    else { pairs.delete(c.then!); const id = graft(head, out, pairs, c.then!, false); if ('map' in into) into.map[c.key!] = id; else if ('seq' in into) into.seq[Number(c.key)] = id; }
  } else if ('map' in into) {
    if (c.kind === 'added') delete into.map[c.key!]; else into.map[c.key!] = graft(head, out, pairs, c.then!, false);
  } else if ('seq' in into) {
    if (c.kind === 'added') into.seq.splice(Number(c.key), 1);
    else if (c.kind === 'gone') into.seq.splice(c.index!, 0, graft(head, out, pairs, c.then!, false));
    else { const from = Number(c.key), [item] = into.seq.splice(from, 1); into.seq.splice(c.index! > from ? c.index! - 1 : c.index!, 0, item!); }
  }
  return changes(head, out).length < before.length ? out : undefined;
}

/** Puts a whole part back, with everything in it. */
export function restoreWhole(head: Graph, now: Graph, path: string[]): Graph {
  const { pairs } = compare(head, now), out = structuredClone(now);
  let h = head.root, n = out.root;
  for (const [i, k] of path.entries()) {
    const x = mapOf(head, h)[k] ?? seqOf(head, h)[Number(k)], y = mapOf(out, n)[k];
    if (x === undefined) { delete mapOf(out, n)[k]; return out; }
    if (i === path.length - 1 || y === undefined) { mapOf(out, n)[k] = graft(head, out, pairs, x, true); return out; }
    h = x; n = y;
  }
  graft(head, out, pairs, head.root, true);
  return out;
}
