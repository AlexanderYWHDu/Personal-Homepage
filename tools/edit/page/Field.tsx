import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { mapOf, seqOf, valueOf, type Graph, type Json, type Scalar } from '../graph.ts';
import type { Field as Spec } from '../pieces.ts';
import { isStale, longKept, longShown, TODO } from '../words.ts';
import { takePicture } from './picture.ts';
import type { State } from './state.ts';

export const now = (s: State, file: string): Graph => s.files.value[file]!.now;
/** Puts the cursor somewhere as soon as it is on the page. What has just been added is drawn before the next key can come in, so it is looked for right then; a frame later, the first letter would have gone elsewhere. */
export function focusSoon(selector: string, pick?: string, tries = 20): void {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) { const again = () => focusSoon(selector, pick, tries - 1); if (tries === 20) queueMicrotask(again); else if (tries) requestAnimationFrame(again); return; }
  el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true });
  const at = pick && el instanceof HTMLTextAreaElement ? el.value.toLowerCase().indexOf(pick.trim().toLowerCase()) : -1;
  if (at >= 0) (el as HTMLTextAreaElement).setSelectionRange(at, at + pick!.trim().length);
}
/** After a file has been read anew its lines may stand elsewhere: the cursor goes along with the one it was in. */
export function keepCursor(s: State): void {
  s.onShift((file, follow, to) => {
    const el = document.activeElement, cell = el instanceof HTMLTextAreaElement ? el.dataset.cell : undefined;
    if (!(el instanceof HTMLTextAreaElement) || !cell?.startsWith(`${file}|`)) return undefined;
    const id = follow(cell.slice(file.length + 1)), from = el.selectionStart, till = el.selectionEnd, part = partOf(el);
    return () => queueMicrotask(() => {                                        // once it has been drawn
      // What is shared stands in several passages: the one the cursor is in comes first
      const all = id === undefined ? [] : [...document.querySelectorAll<HTMLTextAreaElement>(cellAt(to, id))], next = all.find((o) => o === el) ?? all.find((o) => partOf(o) === part) ?? all[0];
      if (!next) { el.blur(); return; }                                       // better nowhere than in somebody else’s line
      if (next !== document.activeElement) { next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest' }); }
      if (next.selectionStart !== from || next.selectionEnd !== till) next.setSelectionRange(from, till);
    });
  });
}
/** The passage something stands in, as the beginning of a selector; nothing outside of a conversation. */
const partOf = (el: Element): string => { const id = el.closest('.passage')?.id; return id ? `#${CSS.escape(id)} ` : ''; };
export const cellAt = (file: string, id: string) => `[data-cell="${CSS.escape(`${file}|${id}`)}"]`;
/** The first box of something: where to begin writing in what has just been added. */
export function firstBox(g: Graph, id: string): string { const m = mapOf(g, id), next = m.zh ?? Object.values(m).find((c) => !('v' in g.nodes[c]!)) ?? Object.values(m)[0]; return next === undefined || next === id ? id : firstBox(g, next); }

const grows = CSS.supports('field-sizing', 'content');
interface BoxProps { label: string; value: string; onValue(v: string): void; cell?: string; wrong?: string; long?: boolean; lang?: 'zh' | 'en'; empty?: string; children?: ComponentChildren }
/** One box to write in. A short text has no lines of its own: Enter does nothing, and what is pasted runs on. */
export function Box({ label, value, onValue, cell, wrong, long, lang, empty, children }: BoxProps) {
  const el = useRef<HTMLTextAreaElement>(null), many = long || value.includes('\n');
  useLayoutEffect(() => { if (!grows && el.current) { el.current.style.height = 'auto'; el.current.style.height = `${el.current.scrollHeight + 2}px`; } }, [value]);
  return <div class={`box${long ? ' long' : ''}${wrong ? ' bad' : ''}`}>
    <textarea ref={el} aria-label={label} rows={1} spellcheck={lang === 'en'} lang={lang === 'en' ? 'en' : 'zh-CN'} value={value} placeholder={empty} {...(cell ? { 'data-cell': cell } : {})} {...(wrong ? { 'aria-invalid': 'true' as const } : {})}
      onKeyDown={(e) => { if (e.key === 'Enter' && !many && !e.isComposing) e.preventDefault(); }}
      onInput={(e) => { const v = e.currentTarget.value; onValue(many ? v : v.replace(/\s*[\r\n]+\s*/g, ' ')); }} />
    {wrong && <p class="wrong" role="alert">{wrong}</p>}
    {children}
  </div>;
}

const faultOf = (s: State, file: string, id: string | undefined) => (id === undefined ? undefined : s.problems.value.find((p) => p.file === file && p.id === id)?.text);
const str = (v: Scalar | undefined) => (v === undefined || v === null ? '' : String(v));
const asKept = (s: State, file: string, id: string | undefined) => valueOf(s.files.value[file]!.base, id) as string | undefined;
const cellOf = (file: string, id: string | undefined) => (id === undefined ? {} : { cell: `${file}|${id}` });

interface PairProps { s: State; file: string; /** the map with zh and en, if it is there */ id: string | undefined; label: string; long?: boolean; /** what to do with words for a pair that isn’t there yet, or with one that has been emptied */ make?(v: Json | undefined): void; /** either language may be missing */ loose?: boolean }
/** Chinese on the left, English on the right. */
export function Pair({ s, file, id, label, long, make, loose }: PairProps) {
  const g = now(s, file), m = mapOf(g, id), zh = str(valueOf(g, m.zh)), en = str(valueOf(g, m.en)), todo = en.startsWith(TODO), seen = todo ? '' : en, name = label || (zh.length > 24 ? `${zh.slice(0, 24)}…` : zh) || '新的';
  const write = (l: 'zh' | 'en', typed: string) => {
    const v = long ? longKept(asKept(s, file, m[l]), typed) : typed;
    const other = l === 'zh' ? seen : zh;
    if (id === undefined) { if (v.trim()) make?.({ zh: l === 'zh' ? v : '', en: l === 'en' ? v : '' }); } else if (make && !v.trim() && !other.trim()) make(undefined); else if (m[l] === undefined) s.put(file, id, l, v); else s.set(file, m[l], v);
  };
  const stale = !!zh && !!seen && isStale(s.notes.value.stale, file, zh.trimEnd(), en.trimEnd());
  const trim = (v: string) => (long ? longShown(v) : v);
  const named = /^(talks\/|bottles\/|about\.yaml$)/.test(file) && `${zh}${seen}`.includes('{name}');
  return <div class="pair">
    <Box label={`${name}，中文`} lang="zh" value={trim(zh)} long={long} onValue={(v) => write('zh', v)} {...cellOf(file, m.zh)} wrong={faultOf(s, file, m.zh) ?? faultOf(s, file, id)} empty={loose ? '没有中文版，可以不写' : '中文'} />
    <Box label={`${name}，英文`} lang="en" value={trim(seen)} long={long} onValue={(v) => write('en', v)} {...cellOf(file, m.en)} wrong={faultOf(s, file, m.en)} empty={loose ? '没有英文版，可以不写' : zh.trim() ? '还没有英文，空着就由 Claude 补' : '英文'}>
      {stale && <p class="stale">英文还没跟着改 <button type="button" onClick={() => s.settled(file, zh, en)}>英文不用改</button></p>}
    </Box>
    {named && <p class="hint wide">{'{name}'} 会换成你的名字</p>}
  </div>;
}

function Cover({ s, file, at, spec, title }: { s: State; file: string; at: string; spec: Spec; title: string }) {
  const [state, say] = useState(''), g = now(s, file), name = str(valueOf(g, mapOf(g, at)[spec.key])), there = s.pictures.value.covers.includes(name), id = str(valueOf(g, mapOf(g, at).id));
  const pick = async (f: File | undefined) => {
    if (!f) return;
    say('正在缩小……');
    try { const n = await takePicture('covers', f, id); s.shown('covers', n); s.put(file, at, spec.key, n); say('换好了，还没保存'); } catch (e) { say((e as Error).message); }
  };
  return <div class="cover">
    {there ? <img src={`/edit/picture/covers/${name}`} alt={`${title}的封面`} /> : <span class="none">还没有封面</span>}
    <label class="button">{there ? '换一张' : '选一张图'}<input type="file" accept="image/*" aria-label={`${title}的封面`} onChange={(e) => { void pick(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} /></label>
    <span role="status">{state}</span>
  </div>;
}

/** Up, down and away, for one entry of a list. `what` is what it is called. */
export function Tools({ s, file, list, index, count, what, keep, onGone }: { s: State; file: string; list: string; index: number; count: number; what: string; /** why it can’t go */ keep?: string; onGone?(): void }) {
  // The cursor goes along, to the same button; at either end that one is off, so to the other
  const go = (part: string, to: number, way: 'up' | 'down') => { s.move(file, list, index, to); focusSoon(`${part}[data-tool="${CSS.escape(`${file}|${list}|${to}|${to === 0 ? 'down' : to === count - 1 ? 'up' : way}`)}"]`); };
  /** Then to the one before it, or to the button that brings it back. */
  const gone = (part: string) => { if (onGone) onGone(); else s.remove(file, list, index, `一${what}`); const near = Math.max(0, Math.min(index, count - 2)); focusSoon(count > 1 ? `${part}[data-tool="${CSS.escape(`${file}|${list}|${near}|gone`)}"]:not(:disabled), .message button` : '.message button'); };
  const tool = (way: string) => ({ type: 'button' as const, 'data-tool': `${file}|${list}|${index}|${way}` });
  return <span class="tools">
    <button {...tool('up')} disabled={index === 0} aria-label={`第 ${index + 1} ${what}，上移`} title="上移" onClick={(e) => go(partOf(e.currentTarget), index - 1, 'up')}>↑</button>
    <button {...tool('down')} disabled={index === count - 1} aria-label={`第 ${index + 1} ${what}，下移`} title="下移" onClick={(e) => go(partOf(e.currentTarget), index + 1, 'down')}>↓</button>
    <button {...tool('gone')} disabled={!!keep} aria-label={`删掉第 ${index + 1} ${what}`} title={keep ?? '删掉'} onClick={(e) => gone(partOf(e.currentTarget))}>删</button>
  </span>;
}

function List({ s, file, at, spec }: { s: State; file: string; at: string; spec: Spec }) {
  const g = now(s, file), id = spec.key === '' ? at : mapOf(g, at)[spec.key], items = seqOf(g, id), full = spec.most !== undefined && items.length >= spec.most;
  const add = () => {
    if (id === undefined || !('seq' in g.nodes[id]!)) s.put(file, at, spec.key, [spec.blank!]); else s.insert(file, id, items.length, spec.blank!);
    const next = now(s, file), list = seqOf(next, spec.key === '' ? at : mapOf(next, at)[spec.key]); focusSoon(cellAt(file, firstBox(next, list.at(-1)!)));
  };
  const last = items.length <= (spec.least ?? 0);
  return <div class="list">
    {items.map((item, i) => <div class="row" key={i} role="group" aria-label={`${spec.label}，第 ${i + 1} 条`}>
      <div class="cells">{spec.row!.map((r) => <Entry key={r.key} s={s} file={file} at={item} spec={{ ...r, label: r.key === '' ? `${spec.label}第 ${i + 1} 条` : `${spec.label}第 ${i + 1} 条，${r.label}` }} short={r.key === '' ? undefined : r.label} />)}</div>
      <Tools s={s} file={file} list={id!} index={i} count={items.length} what="条" {...(last && !spec.free ? { keep: '至少要留一条' } : {})} {...(last && spec.free ? { onGone: () => s.step(file, `删掉了“${spec.label}”`, (x) => { const { [spec.key]: _, ...map } = mapOf(x, at); x.nodes[at] = { ...x.nodes[at]!, map } as Graph['nodes'][string]; }) } : {})} />
    </div>)}
    {full ? <p class="hint">最多 {spec.most} 条，已经满了</p> : <button type="button" class="add" aria-label={`${spec.label}，加一条`} onClick={add}>＋ 加一条</button>}
  </div>;
}

function By({ s, file, at, spec }: { s: State; file: string; at: string; spec: Spec }) {
  const g = now(s, file), id = mapOf(g, at)[spec.key], one = id === undefined || 'v' in g.nodes[id]!, v = str(valueOf(g, id));
  return <div class="by">
    {one ? <Box label={spec.label} value={v} {...cellOf(file, id)} wrong={faultOf(s, file, id)} onValue={(x) => s.put(file, at, spec.key, spec.free && !x.trim() ? undefined : x)} /> : <Pair s={s} file={file} id={id} label={spec.label} />}
    <label class="tick"><input type="checkbox" checked={!one} onChange={(e) => s.put(file, at, spec.key, e.currentTarget.checked ? { zh: v, en: v } : str(valueOf(g, mapOf(g, id).zh)))} /> 中英文写法不同</label>
  </div>;
}

const NUMBERS = new Set(['year', 'five']);
/** One field, whatever kind it is, without its heading. */
function Input({ s, file, at, spec }: { s: State; file: string; at: string; spec: Spec }) {
  const g = now(s, file), id = spec.key === '' ? at : mapOf(g, at)[spec.key];
  if (spec.as === 'pair' || spec.as === 'long') return <Pair s={s} file={file} id={id} label={spec.label} long={spec.as === 'long'} loose={spec.key === 'body'} {...(spec.free ? { make: (v) => s.put(file, at, spec.key, v) } : {})} />;
  if (spec.as === 'list') return <List s={s} file={file} at={at} spec={spec} />;
  if (spec.as === 'by') return <By s={s} file={file} at={at} spec={spec} />;
  if (spec.as === 'cover') return <Cover s={s} file={file} at={at} spec={spec} title={str(valueOf(g, mapOf(g, mapOf(g, at).title).zh))} />;
  const write = (v: string) => s.put(file, at, spec.key, spec.free && !v.trim() ? undefined : NUMBERS.has(spec.as) && /^\d+$/.test(v.trim()) ? Number(v) : spec.as === 'whole' ? longKept(asKept(s, file, id), v) : v);
  return <div class={spec.as === 'whole' ? '' : 'one'}><Box label={spec.label} long={spec.as === 'whole'} value={spec.as === 'whole' ? longShown(str(valueOf(g, id))) : str(valueOf(g, id))} {...cellOf(file, id)} wrong={faultOf(s, file, id)} onValue={write} /></div>;
}
export function Entry({ s, file, at, spec, short }: { s: State; file: string; at: string; spec: Spec; short?: string | undefined }) {
  const label = short ?? spec.label, named = label && !(spec.key === '' && short === undefined);
  return <div class={`field as-${spec.as}`}>
    {named && <p class="name">{label}{spec.free && <small> 可以不写</small>}</p>}
    {spec.hint && <p class="hint">{spec.hint}</p>}
    <Input s={s} file={file} at={at} spec={spec} />
  </div>;
}
