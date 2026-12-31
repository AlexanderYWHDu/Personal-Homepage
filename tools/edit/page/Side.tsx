import { useState } from 'preact/hooks';
import type { Draft } from '../fresh.ts';
import { find, type Hit, type Piece } from '../pieces.ts';
import { mapOf } from '../graph.ts';
import type { Files } from '../words.ts';
import { TODO } from '../words.ts';
import { begin, isDraft, NAMES } from './New.tsx';
import type { State } from './state.ts';

const MANY = 60;
/** The words around what was looked for. */
function around(text: string, want: string): string { const i = text.toLowerCase().indexOf(want.trim().toLowerCase()), from = Math.max(0, i - 14); return `${from ? '…' : ''}${text.slice(from, from + 70).replace(/\s+/g, ' ')}${text.length > from + 70 ? '…' : ''}`; }

export function Side({ s, files, list, here, go, show }: { s: State; files: Files; list: Piece[]; here: string; go(key: string): void; show(h: Hit, words: string): void }) {
  const [words, look] = useState(''), hits = words.trim() ? find(files, words) : [], drafts = Object.entries(s.drafts.value).filter(([, v]) => isDraft(v)) as unknown as [string, Draft][];
  const sections = [...new Set(list.map((p) => p.section))], dirty = s.dirty.value, waiting = (p: Piece) => p.files.some((f) => { const g = files[f]!, from = p.kind === 'talk' ? mapOf(g, g.root)[p.key.slice(p.key.lastIndexOf(':') + 1)] : g.root, seen = new Set<string>(); const todo = (id: string): boolean => { if (seen.has(id)) return false; seen.add(id); const n = g.nodes[id]!; return 'v' in n ? typeof n.v === 'string' && n.v.startsWith(TODO) : ('seq' in n ? n.seq : Object.values(n.map)).some(todo); }; return from !== undefined && todo(from); });
  const changed = (p: Piece) => p.kind !== 'talk' ? p.files.some((f) => dirty.includes(f)) : p.files.some((f) => { const o = s.files.value[f]; const at = `/${p.key.slice(p.key.lastIndexOf(':') + 1)}`; return !!o && o.base !== o.now && Object.keys({ ...o.base.nodes, ...o.now.nodes }).some((id) => (id === at || id.startsWith(`${at}/`)) && o.base.nodes[id] !== o.now.nodes[id] && JSON.stringify(o.base.nodes[id]) !== JSON.stringify(o.now.nodes[id])); });
  const Item = (p: Piece) => <li key={p.key}><a href={`#${p.key}`} aria-current={here === p.key ? 'page' : undefined} onClick={() => go(p.key)}>{p.title}
    {changed(p) && <span class="mark">没保存</span>}{s.notes.value.notes[p.key] && <span class="mark">有留言</span>}{waiting(p) && <span class="mark">缺英文</span>}</a></li>;
  const fresh = (kind: Draft['kind']) => <>{drafts.filter(([, d]) => d.kind === kind).map(([k, d]) => <li key={k}><a href={`#draft:${k}`} aria-current={here === `draft:${k}` ? 'page' : undefined} onClick={() => go(`draft:${k}`)}>{d.title.zh || '（没有题目）'}<span class="mark">没放上去</span></a></li>)}
    <li><button type="button" class="new" onClick={() => go(begin(s, kind))}>＋ 写一{kind === 'bottle' ? '只新瓶子' : `篇${NAMES[kind]}`}</button></li></>;
  return <nav aria-label="目录">
    <div class="search"><label for="find">找一句话</label><input id="find" type="search" value={words} placeholder="在网站或游戏里看到的半句话" onInput={(e) => look(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter' && hits[0]) show(hits[0], words); }} /></div>
    {words.trim() ? <div class="hits"><p role="status">{hits.length ? `找到 ${hits.length} 处${hits.length > MANY ? `，先列 ${MANY} 处` : ''}` : '没有找到，换几个字试试'}</p>
      <ul>{hits.slice(0, MANY).map((h) => { const p = list.find((o) => o.key === h.piece); return <li key={`${h.file}${h.path.join('/')}`}><button type="button" onClick={() => show(h, words)}><span>{around(h.text, words)}</span><small>{p ? [p.section, p.group, p.title].filter(Boolean).join(' › ') : ''}</small></button></li>; })}</ul></div>
      : sections.map((name) => { const mine = list.filter((p) => p.section === name), groups = [...new Set(mine.map((p) => p.group))]; if (name === '瓶子和文章' && !groups.includes('文章')) groups.unshift('文章'); return <section key={name}><h2>{name}</h2>
        {groups.map((g) => { const there = mine.filter((p) => p.group === g), kind = (Object.entries(NAMES) as [Draft['kind'], string][]).find(([, n]) => n === g)?.[0], open = there.some((p) => p.key === here) || here.startsWith(`draft:${kind}-`); return g === undefined ? <ul key="">{there.map(Item)}</ul> : <details key={g} open={open}><summary>{g} <small>{there.length}</small></summary><ul>{there.map(Item)}{kind && fresh(kind)}</ul></details>; })}
        {name === '作品' && <ul><li><button type="button" class="new" onClick={() => go('new:work')}>＋ 加一件作品</button></li></ul>}
      </section>; })}
  </nav>;
}
