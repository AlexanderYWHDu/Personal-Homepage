import { useEffect, useState } from 'preact/hooks';
import type { Graph } from '../graph.ts';
import { valueOf, at } from '../graph.ts';
import { changes, restore, restoreWhole, type Change } from '../merge.ts';
import { pieceAt, type Piece } from '../pieces.ts';
import { talkRoot } from '../talks.ts';
import type { Files } from '../words.ts';
import { head } from './api.ts';
import { place, words } from './say.ts';
import type { State } from './state.ts';

export function Changes({ s, files, list, go }: { s: State; files: Files; list: Piece[]; go(key: string): void }) {
  const [old, setOld] = useState<Record<string, Graph> | null | undefined>(undefined), [failed, fail] = useState('');
  useEffect(() => { head().then(setOld, (e: Error) => fail(e.message)); }, []);
  if (failed) return <article><h1>我改了什么</h1><p class="warn">看不了：{failed}</p></article>;
  if (old === undefined) return <article><h1>我改了什么</h1><p>正在比对……</p></article>;
  if (old === null) return <article><h1>我改了什么</h1><p>这个文件夹没有记录可以比。</p></article>;
  const groups = new Map<string, { file: string; change?: Change }[]>(), put = (key: string, v: { file: string; change?: Change }) => groups.set(key, [...(groups.get(key) ?? []), v]);
  for (const [file, g] of Object.entries(files)) {
    if (!old[file]) { put(pieceAt(files, file, []), { file }); continue; }
    for (const c of changes(old[file], g)) put(pieceAt(files, file, c.path), { file, change: c });
  }
  const back = (file: string, c: Change) => { const was = old[file]!, g = files[file]!, next = restore(was, g, c) ?? restoreWhole(was, g, c.path.slice(0, talkRoot(file, c.path) ? 2 : 1)); s.step(file, '还原了，还没保存', (x) => { x.nodes = { ...next.nodes }; }); };
  const notes = Object.entries(s.notes.value.notes), titleOf = (key: string) => list.find((p) => p.key === key)?.title ?? (key.startsWith('draft:') ? `没放上去的《${(s.drafts.value[key.slice(6)] as { title?: { zh?: string } } | undefined)?.title?.zh || '没有题目'}》` : '一份已经没有的内容');
  return <article class="changes"><header class="title"><h1>我改了什么</h1><p class="hint">和上次记录的样子比，还没保存的也算。改完对 Claude 说“看一下我改的”。</p></header>
    {!groups.size && !notes.length && <p>什么都没改。</p>}
    {[...groups].map(([key, items]) => <section key={key} class="part"><h2><a href={`#${key}`} onClick={() => go(key)}>{titleOf(key)}</a></h2>
      {items.map(({ file, change: c }, i) => (c ? <div class="change" key={i}>
        <h3>{place(files, file, c.path)}<small>{{ text: '', added: '　新加的', gone: '　删掉了', moved: '　换了位置', led: '' }[c.kind]}</small></h3>
        {c.kind !== 'added' && c.kind !== 'moved' && <p class="was"><span>原来</span>{words({ ...files, [file]: old[file]! }, file, c.path, c.was)}</p>}
        {c.kind !== 'gone' && <p class="is"><span>{c.kind === 'moved' ? '内容' : '现在'}</span>{words(files, file, c.path, c.is)}</p>}
        <button type="button" onClick={() => back(file, c)} aria-label={`还原：${place(files, file, c.path)}`}>还原</button>
      </div> : <p key={i}>新加的{/\.(zh|en)\.md$/.test(file) ? (file.endsWith('.zh.md') ? '，中文版' : '，英文版') : ''}。{valueOf(files[file]!, at(files[file]!, ['draft'])) ? '标着草稿。' : ''}不要了就留言给 Claude。</p>))}
    </section>)}
    {notes.length > 0 && <section class="part"><h2>留给 Claude 的话</h2>{notes.map(([key, t]) => <p key={key}><a href={`#${key}`} onClick={() => go(key)}>{titleOf(key)}</a>：{t}</p>)}</section>}
  </article>;
}
