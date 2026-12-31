import { plainTalk } from '../../src/content/validate.ts';
import { at, json, mapOf, seqOf, valueOf, type Graph, type Json } from './graph.ts';
import { needsText, talkName, type Files } from './words.ts';

export interface Way { from: string; kind: 'start' | 'choice' | 'instead'; text: string }
export interface Passage {
  name: string; /** the node, unless the site makes this passage up by itself */ id?: string; generated?: Json;
  ways: Way[]; /** nothing leads here */ lost: boolean; /** how one gets here */ title: string;
}
type Spoken = { lines: Json[]; choices: { zh: string; go?: string }[]; instead?: { needs: Json; go: string }[] };

/** The talks a file holds, by the key they stand under. A work has one, written or not. */
export const talksIn = (files: Files, file: string): string[] => (file.startsWith('talks/') ? Object.keys(mapOf(files[file]!, files[file]!.root)) : file.startsWith('works/') ? ['talk'] : []);
/** The id the game knows a talk by. */
export const talkId = (files: Files, file: string, key: string): string => (file.startsWith('works/') ? `work:${String(valueOf(files[file]!, at(files[file]!, ['id'])))}` : `${file.replace(/^talks\/|\.yaml$/g, '')}:${key}`);
/** The key of the talk a path lies in, if it lies in one. */
export const talkRoot = (file: string, path: readonly string[]): string | undefined => (file.startsWith('talks/') || (file.startsWith('works/') && path[0] === 'talk') ? path[0] : undefined);

/** What the site says by itself about a work, where nothing has been written. */
export function made(files: Files, file: string): Record<string, Json> {
  if (!file.startsWith('works/')) return {};
  const g = files[file]!, w = json(g, g.root) as Record<string, Json>;
  const text = w.kind === 'paper' && Object.keys(files).some((f) => f.startsWith(`papers/${String(w.id)}.`)) ? { en: 'x' } : undefined;
  return w.note && (w.kind === 'paper' || !w.talk) ? plainTalk({ links: [], ...w, ...(text ? { text } : {}) } as never) as unknown as Record<string, Json> : {};
}

export function passages(files: Files, file: string, key: string): Passage[] {
  const g = files[file]!, root = at(g, [key]), ids = mapOf(g, root), auto = made(files, file);
  const nodes: Record<string, Spoken> = {};
  for (const [k, v] of Object.entries({ ...auto, ...(root === undefined ? {} : json(g, root) as Record<string, Json>) })) nodes[k] = v as unknown as Spoken;
  const names = Object.keys(nodes).sort((a, b) => Number(b === 'start') - Number(a === 'start'));
  const ways = Object.fromEntries(names.map((k) => [k, k === 'start' ? [{ from: '', kind: 'start', text: '' }] : []])) as Record<string, Way[]>;
  for (const k of names) {
    for (const c of nodes[k]!.choices ?? []) if (c.go !== undefined && !ways[c.go]?.some((w) => w.from === k && w.text === c.zh)) ways[c.go]?.push({ from: k, kind: 'choice', text: c.zh });
    for (const o of nodes[k]!.instead ?? []) ways[o.go]?.push({ from: k, kind: 'instead', text: needsText(o.needs, files) });
  }
  const reached = new Set<string>();
  const walk = (k: string) => { if (reached.has(k) || !nodes[k]) return; reached.add(k); for (const c of nodes[k]!.choices ?? []) if (c.go !== undefined) walk(c.go); for (const o of nodes[k]!.instead ?? []) walk(o.go); };
  walk('start');
  const title = (k: string, deep = 0): string => {
    const [w, ...more] = [...new Map(ways[k]!.map((o) => [`${o.kind}${o.text}`, o])).values()];
    if (!w) return '没有接到这里的选项';
    if (w.kind === 'start') return '开头';
    const quoted = /^[“（(]/.test(w.text) ? w.text : `“${w.text}”`;
    return w.kind === 'choice' ? `选了${[quoted, ...more.filter((o) => o.kind === 'choice').slice(0, 1).map((o) => (/^[“（(]/.test(o.text) ? o.text : `“${o.text}”`))].join('或')}${more.length > 1 ? `等 ${more.length + 1} 处` : ''}以后` : `${w.text}，代替${deep > 2 || w.from === k ? '原来那段' : w.from === 'start' ? '开头' : `${title(w.from, deep + 1)}的那段`}`;
  };
  return names.map((k) => ({ name: k, ...(ids[k] !== undefined ? { id: ids[k] } : { generated: auto[k]! }), ways: ways[k]!, lost: !reached.has(k), title: title(k) }));
}

export interface Home { talk: string; node: string }
/** Which passages each line, choice and list of them is part of. */
export function homes(g: Graph, file: string): Record<string, Home[]> {
  const out: Record<string, Home[]> = {};
  const add = (id: string, h: Home) => { const l = (out[id] ??= []); if (!l.some((o) => o.talk === h.talk && o.node === h.node)) l.push(h); };
  for (const [talk, t] of Object.entries(file.startsWith('works/') ? { talk: at(g, ['talk']) } : mapOf(g, g.root))) for (const [node, n] of Object.entries(mapOf(g, t))) for (const part of ['lines', 'choices']) {
    const list = mapOf(g, n)[part];
    if (list === undefined) continue;
    add(list, { talk, node }); for (const id of seqOf(g, list)) add(id, { talk, node });
  }
  return out;
}
export { talkName };
