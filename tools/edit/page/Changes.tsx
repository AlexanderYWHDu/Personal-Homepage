import { useEffect, useState } from 'preact/hooks';
import type { Graph, Json } from '../graph.ts';
import { valueOf, at } from '../graph.ts';
import { changes, restore, restoreWhole, type Change } from '../merge.ts';
import { pieceAt, type Piece } from '../pieces.ts';
import { passages, talkRoot } from '../talks.ts';
import type { Files } from '../words.ts';
import { head } from './api.ts';
import type { State } from './state.ts';

const NAMES: Record<string, string> = { zh: '中文', en: '英文', title: '标题', by: '作者', year: '年份', note: '一句介绍', image: '封面', links: '外链', name: '名字', url: '网址', plain: '平常的说明', about: '讲什么', facts: '资料', how: '怎么做的', state: '做到哪了', added: '放上来的日期', mine: '我的话', abstract: '摘要', label: '名目', text: '内容', lines: '说的话', choices: '选项', instead: '换一段说', who: '谁说', go: '接到', end: '接到', items: '条目', updated: '更新日期', body: '正文', date: '日期', memory: '想起它时的话', cares: '在意什么', intro: '自我介绍', value: '数值', length: '长度', draft: '草稿标记', talk: '对话', repo: '源代码的网址', from: '出发地' };
/** Words out of whatever was changed; the codes stay out of sight. */
function words(v: Json | undefined): string {
  if (v === undefined || v === null) return '（没有）';
  if (typeof v !== 'object') return String(v) || '（空）';
  if (Array.isArray(v)) return v.map(words).join(' / ');
  if ('lines' in v) return `一段话：${words(v.lines as Json)}`;
  return [v.zh, v.en, ...Object.entries(v).filter(([k, o]) => !['zh', 'en', 'who', 'go', 'end', 'needs', 'gives'].includes(k) && typeof o !== 'boolean').map(([, o]) => words(o))].filter((o) => typeof o === 'string' && o).join('　');
}
function place(files: Files, file: string, path: string[]): string {
  const talk = talkRoot(file, path), rest = talk ? path.slice(2) : path, passage = talk && path[1] ? passages(files, file, talk).find((p) => p.name === path[1])?.title ?? '一段话' : '';
  return [passage, ...rest.map((k) => (/^\d+$/.test(k) ? `第 ${Number(k) + 1} 条` : NAMES[k] ?? ''))].filter(Boolean).join(' › ');
}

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
  const notes = Object.entries(s.notes.value.notes), titleOf = (key: string) => list.find((p) => p.key === key)?.title ?? '一份已经没有的内容';
  return <article class="changes"><header class="title"><h1>我改了什么</h1><p class="hint">和上次记录的样子比，还没保存的也算。改完对 Claude 说“看一下我改的”。</p></header>
    {!groups.size && !notes.length && <p>什么都没改。</p>}
    {[...groups].map(([key, items]) => <section key={key} class="part"><h2><a href={`#${key}`} onClick={() => go(key)}>{titleOf(key)}</a></h2>
      {items.map(({ file, change: c }, i) => (c ? <div class="change" key={i}>
        <h3>{place(files, file, c.path)}<small>{{ text: '', added: '　新加的', gone: '　删掉了', moved: '　换了位置' }[c.kind]}</small></h3>
        {c.kind !== 'added' && c.kind !== 'moved' && <p class="was"><span>原来</span>{words(c.was)}</p>}
        {c.kind !== 'gone' && <p class="is"><span>{c.kind === 'moved' ? '内容' : '现在'}</span>{words(c.is)}</p>}
        <button type="button" onClick={() => back(file, c)} aria-label={`还原：${place(files, file, c.path)}`}>还原</button>
      </div> : <p key={i}>新加的{/\.(zh|en)\.md$/.test(file) ? (file.endsWith('.zh.md') ? '，中文版' : '，英文版') : ''}。{valueOf(files[file]!, at(files[file]!, ['draft'])) ? '标着草稿。' : ''}不要了就留言给 Claude。</p>))}
    </section>)}
    {notes.length > 0 && <section class="part"><h2>留给 Claude 的话</h2>{notes.map(([key, t]) => <p key={key}><a href={`#${key}`} onClick={() => go(key)}>{titleOf(key)}</a>：{t}</p>)}</section>}
  </article>;
}
