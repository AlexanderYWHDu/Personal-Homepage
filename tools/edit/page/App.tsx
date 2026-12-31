import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { at } from '../graph.ts';
import { pieceAt, pieces, type Hit } from '../pieces.ts';
import type { Files } from '../words.ts';
import { Changes } from './Changes.tsx';
import { cellAt, focusSoon } from './Field.tsx';
import { DraftPage, NewWorkPage } from './New.tsx';
import { Piece } from './Piece.tsx';
import { place, words } from './say.ts';
import { Side } from './Side.tsx';
import type { State } from './state.ts';

const hash = () => decodeURIComponent(location.hash.slice(1));

export function App({ s }: { s: State }) {
  const [here, setHere] = useState(hash), files: Files = useMemo(() => Object.fromEntries(Object.entries(s.files.value).map(([n, f]) => [n, f.now])), [s.files.value]), list = useMemo(() => pieces(files), [files]);
  const go = (key: string) => { if (hash() !== key) history.pushState(null, '', `#${key}`); setHere(key); document.querySelector('main')?.scrollTo(0, 0); };
  const show = (h: Hit, words: string) => { go(h.piece); const id = at(files[h.file]!, h.path); if (id !== undefined) focusSoon(cellAt(h.file, id), words); };
  const faulty = () => { const p = s.problems.value.find((o) => o.id !== undefined); if (p) show({ piece: list.find((x) => x.files.includes(p.file) && (x.kind !== 'talk' || x.key.endsWith(`:${p.path[0]}`)))?.key ?? here, file: p.file, path: p.path, text: '' }, ''); };
  const save = async () => { const ok = await s.save(); if (!ok) faulty(); return ok; };
  useEffect(() => {
    const move = () => setHere(hash()), back = () => { if (document.visibilityState === 'visible') void s.refresh(); };
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void save(); } };
    addEventListener('popstate', move); addEventListener('hashchange', move); addEventListener('focus', back); addEventListener('keydown', key);
    return () => { removeEventListener('popstate', move); removeEventListener('hashchange', move); removeEventListener('focus', back); removeEventListener('keydown', key); };
  });
  /** Saved first, so that what is shown is what has been written. The window opens at once: later the browser wouldn’t let it. */
  const look = async (url: string) => { const w = open('about:blank', '_blank'); if (s.dirty.value.length && !await save()) { w?.close(); return; } if (w) w.location.href = url; };
  const play = (talk: string, node: string) => void look(`/edit/play?talk=${encodeURIComponent(talk)}&node=${encodeURIComponent(node)}`);
  const p = list.find((o) => o.key === here), draft = here.startsWith('draft:') && s.drafts.value[here.slice(6)] ? here.slice(6) : undefined, n = s.dirty.value.length, m = s.message.value;
  // Its file may have been given another name meanwhile
  const last = useRef<string | undefined>(undefined), next = !p && last.current !== undefined ? s.renamed.value[last.current] : undefined, moved = next !== undefined ? list.find((o) => o.files.includes(next))?.key : undefined;
  useEffect(() => { if (moved !== undefined) { history.replaceState(null, '', `#${moved}`); setHere(moved); } });
  if (p) last.current = p.files[0]; else if (moved === undefined) last.current = undefined;
  useEffect(() => { document.title = `${n ? '● ' : ''}${p?.title ?? '改内容'}`; });
  return <>
    <a class="skip" href="#main" onClick={(e) => { e.preventDefault(); document.querySelector<HTMLElement>('main')!.focus(); }}>跳到正文</a>
    <header class="bar">
      <button type="button" class="home" onClick={() => go('')}>改内容</button>
      <span class="grow" />
      {p && (p.see || p.kind === 'talk') && <button type="button" onClick={() => (p.kind === 'talk' ? play(p.key.slice(5), 'start') : void look(p.see!))}>看效果</button>}
      <button type="button" onClick={() => go('changes')} aria-current={here === 'changes' ? 'page' : undefined}>我改了什么</button>
      <button type="button" class="main" disabled={s.busy.value} onClick={() => void save()}>{s.busy.value ? '正在存……' : n ? '保存 ●' : '保存'}</button>
    </header>
    <Side s={s} files={files} list={list} here={here} go={go} show={show} />
    <main id="main" tabIndex={-1}>
      {s.broken.value.length > 0 && <p class="warn banner">有个文件写坏了，请让 Claude 看一下。别的照样能改，你没存的字也都还在。</p>}
      {s.clashes.value.length > 0 && <section class="clashes" aria-label="撞上了"><h2>这几处别人也改过，留哪个？</h2>{s.clashes.value.map((c, i) => { const where = [files[c.file] ? list.find((o) => o.key === pieceAt(files, c.file, c.path))?.title : undefined, place(files, c.file, c.path)].filter(Boolean).join(' › '); return <div class="clash" key={i} role="group" aria-label={where}><p class="where">{where}</p>
        <div><h3>你写的</h3><p>{words(files, c.file, c.path, c.mine)}</p>{c.at !== undefined && <button type="button" onClick={() => s.settle(c, 'mine')}>用我写的</button>}</div>
        {c.at !== undefined ? <div><h3>文件里现在的</h3><p>{words(files, c.file, c.path, c.theirs)}</p><button type="button" onClick={() => s.settle(c, 'theirs')}>用现在的</button></div>
          : <div><h3>原来那一处已经没有了</h3><p>还要的话，先把左边的字复制走，放到别处。</p><button type="button" onClick={() => s.settle(c, 'theirs')}>不用了</button></div>}</div>; })}</section>}
      {here === 'changes' ? <Changes s={s} files={files} list={list} go={go} /> : here === 'new:work' ? <NewWorkPage s={s} files={files} go={go} /> : draft ? <DraftPage key={draft} s={s} files={files} name={draft} go={go} />
        : p ? <Piece key={p.key} s={s} files={files} p={p} go={go} play={play} /> : <article class="start"><h1>想改哪里？</h1>
          <p>记得原话，就在左上角“找一句话”里打几个字，中文、英文都行。</p><p>不记得就从左边的目录里找。改完按“保存”，再对 Claude 说“看一下我改的”。</p>
          <p class="hint">保存只写进这台电脑上的文件，不会发布。写到一半关掉也没关系，下次打开还在。</p></article>}
    </main>
    <div class={`message${m?.bad ? ' bad' : ''}`} role="status" aria-live="polite">{m && <><span>{m.text}</span>{m.undo && <button type="button" onClick={m.undo}>放回去</button>}<button type="button" class="link" onClick={() => { s.message.value = null; }}>知道了</button></>}</div>
  </>;
}
