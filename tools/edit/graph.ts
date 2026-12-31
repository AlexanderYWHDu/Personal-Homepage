/** What a content file holds, laid out flat: every node under the path where it really stands, so that a line shared by five passages is one node. Used by the page and by the server. */
export type Scalar = string | number | boolean | null;
export type Json = Scalar | Json[] | { [k: string]: Json };
/** What a comment in the file says about a field: above it, or at the end of its line. */
export interface Note { over?: string; side?: string }
export type Node = { v: Scalar } | { map: Record<string, string>; notes?: Record<string, Note> } | { seq: string[] };
export interface Graph { root: string; nodes: Record<string, Node> }
export type Op =
  | { /** a piece of text or a number */ set: string; to: Scalar }
  | { /** a field of a map; without `to` it goes */ put: string; key: string; to?: Json }
  | { /** a list: what stays, by id, and what is new */ list: string; to: (string | { new: Json })[] };

export const childId = (parent: string, key: string | number): string => `${parent}/${String(key).replaceAll('~', '~0').replaceAll('/', '~1')}`;

export const mapOf = (g: Graph, id: string | undefined): Record<string, string> => { const n = id === undefined ? undefined : g.nodes[id]; return n && 'map' in n ? n.map : {}; };
export const seqOf = (g: Graph, id: string | undefined): readonly string[] => { const n = id === undefined ? undefined : g.nodes[id]; return n && 'seq' in n ? n.seq : []; };
export const valueOf = (g: Graph, id: string | undefined): Scalar | undefined => { const n = id === undefined ? undefined : g.nodes[id]; return n && 'v' in n ? n.v : undefined; };

export function json(g: Graph, id: string): Json {
  const n = g.nodes[id]!;
  if ('v' in n) return n.v;
  if ('seq' in n) return n.seq.map((i) => json(g, i));
  return Object.fromEntries(Object.entries(n.map).map(([k, i]) => [k, json(g, i)]));
}

/** The node a path leads to, through whatever is shared on the way. */
export function at(g: Graph, path: readonly (string | number)[], from = g.root): string | undefined {
  let id: string | undefined = from;
  for (const k of path) { id = seqOf(g, id)[Number(k)] ?? mapOf(g, id)[String(k)]; if (id === undefined) return undefined; }
  return id;
}

/** Every node, with where it is used: `<parent>/<key>`. More than one means it is shared. */
export function uses(g: Graph): Record<string, string[]> {
  const out: Record<string, string[]> = { [g.root]: [''] }, seen = new Set<string>();
  const walk = (id: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    const n = g.nodes[id]!, below: [string | number, string][] = 'map' in n ? Object.entries(n.map) : 'seq' in n ? n.seq.map((c, i) => [i, c]) : [];
    for (const [k, c] of below) { (out[c] ??= []).push(childId(id, k)); walk(c); }
  };
  walk(g.root);
  return out;
}

/** Puts a value into the graph under new ids; `name` hands them out. */
export function plant(g: Graph, value: Json, name: () => string): string {
  const id = name();
  g.nodes[id] = Array.isArray(value) ? { seq: value.map((v) => plant(g, v, name)) }
    : value !== null && typeof value === 'object' ? { map: Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plant(g, v, name)])) } : { v: value };
  return id;
}

export const alike = (a: Json | undefined, b: Json | undefined): boolean => {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false;
  const x = Object.entries(a), y = b as Record<string, Json>;
  return x.length === Object.keys(y).length && x.every(([k, v]) => k in y && alike(v, y[k]));
};

/** The fewest operations that make `now` out of `base`. Anything whose id `base` does not know is new. */
export function diff(base: Graph, now: Graph): Op[] {
  const ops: Op[] = [], seen = new Set<string>();
  const walk = (id: string) => {
    if (seen.has(id) || !base.nodes[id]) return;
    seen.add(id);
    const was = base.nodes[id]!, is = now.nodes[id]!;
    if ('v' in was && 'v' in is) { if (was.v !== is.v) ops.push({ set: id, to: is.v }); return; }
    if ('seq' in was && 'seq' in is) {
      if (was.seq.length !== is.seq.length || was.seq.some((c, i) => c !== is.seq[i])) ops.push({ list: id, to: is.seq.map((c) => (base.nodes[c] ? c : { new: json(now, c) })) });
      is.seq.forEach(walk);
      return;
    }
    if (!('map' in was) || !('map' in is)) throw new Error(`${id} 换了种类`);
    for (const k of new Set([...Object.keys(was.map), ...Object.keys(is.map)])) {
      const c = is.map[k];
      if (c === undefined) ops.push({ put: id, key: k });
      else if (c !== was.map[k]) ops.push({ put: id, key: k, to: json(now, c) });
      else walk(c);
    }
  };
  walk(now.root);
  return ops;
}
