import { useState } from 'preact/hooks';
import { at, json, mapOf, valueOf } from '../graph.ts';
import { makeVersion } from '../fresh.ts';
import { fieldsOf, type Piece as P, type Section } from '../pieces.ts';
import { talkId } from '../talks.ts';
import { needsText, type Files } from '../words.ts';
import { Box, Entry, focusSoon, now } from './Field.tsx';
import { takePicture } from './picture.ts';
import { trouble } from './New.tsx';
import type { State } from './state.ts';
import { Talk } from './Talk.tsx';

export function NoteBox({ s, piece }: { s: State; piece: string }) {
  return <section class="note"><h2>留言给 Claude</h2><p class="hint">想改又不知道怎么改的，写在这里，例如“这里加一个选项，问谁告发的，你帮我写”。想删掉一整份，也写在这里。写了就自动记下，不用按保存。</p>
    <Box label="留言给 Claude" long value={s.notes.value.notes[piece] ?? ''} onValue={(v) => s.note(piece, v)} /></section>;
}
export function Translate({ s, piece }: { s: State; piece: string }) {
  return <label class="tick"><input type="checkbox" checked={s.notes.value.translate.includes(piece)} onChange={(e) => s.translate(piece, e.currentTarget.checked)} /> 请 Claude 翻译另一种语言</label>;
}
/** Puts a picture into a text, where the cursor was. */
export function AddPicture({ onPut, s }: { onPut(mark: string, box: HTMLTextAreaElement | null): void; s: State }) {
  const [state, say] = useState('');
  return <p class="addpicture"><label class="button">插一张图<input type="file" accept="image/*" aria-label="插一张图" onChange={async (e) => {
    const f = e.currentTarget.files?.[0], box = e.currentTarget.closest('.withpicture')?.querySelector('textarea') ?? null; e.currentTarget.value = '';
    if (!f) return;
    say('正在缩小……');
    try { const n = await takePicture('posts', f); s.shown('posts', n); onPut(`![写一句图里是什么](${n})`, box); say('放进去了，方括号里写一句图里是什么'); } catch (x) { say((x as Error).message); }
  }} /></label> <span role="status">{state}</span></p>;
}
export const slipIn = (text: string, mark: string, box: HTMLTextAreaElement | null) => { const at = box ? box.selectionStart : text.length; return `${text.slice(0, at).replace(/\n*$/, (m) => (at ? '\n\n' : m))}${mark}\n\n${text.slice(at).replace(/^\n+/, '')}`; };

/** The other language of a post or a paper that has only one. */
function Version({ s, files, p, go }: { s: State; files: Files; p: P; go(key: string): void }) {
  const lang = p.files[0]!.endsWith('.zh.md') ? 'en' : 'zh', key = `v-${p.key.replace(':', '-')}-${lang}`, name = lang === 'zh' ? '中文' : '英文', d = s.drafts.value[key] as { body: string } | undefined, [wrong, say] = useState('');
  if (!d) return <p class="missing">还没有{name}版，网页上会注明，不写也行。<button type="button" onClick={() => { s.draft(key, { body: '' }); focusSoon('.version textarea'); }}>写一份{name}</button></p>;
  const put = async () => { const m = makeVersion(files, p.files[0]!, lang, d.body); if ('wrong' in m) { say(m.wrong); return; } if (await s.save({ create: m.files, drafts: [key] })) go(m.key); else say(trouble(s, files, m)); };
  return <section class="version"><h2>{name}正文</h2><p class="hint">还没放进网站。</p><Box label={`${name}正文`} long lang={lang} value={d.body} onValue={(v) => { say(''); s.draft(key, { body: v }); }} {...(wrong ? { wrong } : {})} />
    <button type="button" class="main" onClick={() => void put()}>放进网站</button> <button type="button" onClick={() => { const before = d; s.draft(key, null); s.message.value = { text: `丢掉了没放进网站的${name}正文`, undo: () => { s.draft(key, before); s.message.value = null; } }; focusSoon('.message button'); }}>不要了</button></section>;
}

function Part({ s, section }: { s: State; section: Section }) {
  const { file, at: root, fields } = section, post = file.startsWith('posts/');
  return <section class="part">
    {section.title && <h2>{section.title}</h2>}{section.hint && <p class="hint">{section.hint}</p>}
    {fields.map((f) => (f.as === 'whole' && post ? <div class="withpicture" key={f.key}><Entry s={s} file={file} at={root} spec={f} /><AddPicture s={s} onPut={(mark, box) => { const g = now(s, file), id = mapOf(g, root)[f.key]!; s.set(file, id, slipIn(String(valueOf(g, id) ?? ''), mark, box)); }} /></div>
      : <Entry key={f.key} s={s} file={file} at={root} spec={f} />))}
  </section>;
}

export function Piece({ s, files, p, go, play }: { s: State; files: Files; p: P; go(key: string): void; play(talk: string, node: string): void }) {
  const file = p.files[0]!, g = now(s, file), root = mapOf(g, g.root), text = p.kind === 'text', flag = text && !file.endsWith('.md') || p.key === 'about', body = text && !file.endsWith('.md') ? mapOf(g, root.body) : undefined;
  const talkKey = p.kind === 'talk' ? p.key.slice(p.key.lastIndexOf(':') + 1) : 'talk';
  const lacks = body ? !(body.zh && body.en) : text && p.files.length < 2;
  return <article key={p.key}>
    <header class="title"><p class="where">{p.section}{p.group ? ` › ${p.group}` : ''}</p><h1>{p.title}</h1></header>
    {p.key.startsWith('bottle:') && <p class="hint">{root.needs ? `${needsText(json(g, root.needs), files)}漂到沙滩上。` : '一开始就在沙滩上。'}</p>}
    {p.kind === 'work' && <p class="hint">{valueOf(g, root.featured) ? '挂在墙上。' : '收在柜子里，没有上墙。'}想上墙、下架或者删掉，留言给 Claude。</p>}
    {fieldsOf(p, files).map((x, i) => <Part key={`${x.file}${i}`} s={s} section={x} />)}
    {flag && <label class="tick"><input type="checkbox" checked={!!root.draft} onChange={(e) => s.put(file, g.root, 'draft', e.currentTarget.checked ? true : undefined)} /> 标成草稿（会公开，只是不让搜索引擎收录）</label>}
    {text && file.endsWith('.md') && p.files.length < 2 && <Version s={s} files={files} p={p} go={go} />}
    {lacks && <Translate s={s} piece={p.key} />}
    {p.kind === 'work' && <h2>游戏里的对话</h2>}
    {(p.kind === 'work' || p.kind === 'talk') && (at(g, [talkKey]) !== undefined || p.kind === 'work') && <Talk s={s} files={files} file={file} root={talkKey} under={p.kind === 'work' ? 2 : 1} onPlay={(node) => play(talkId(files, file, talkKey), node)} />}
    <NoteBox s={s} piece={p.key} />
  </article>;
}
