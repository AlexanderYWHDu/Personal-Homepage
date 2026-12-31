import { useState } from 'preact/hooks';
import type { Made } from '../fresh.ts';
import type { Json } from '../graph.ts';
import { makeText, makeWork, today, type Draft, type NewWork } from '../fresh.ts';
import { pieceAt, pieces, WORK_KINDS, type Kind } from '../pieces.ts';
import type { Files } from '../words.ts';
import { Box } from './Field.tsx';
import { AddPicture, NoteBox, slipIn, Translate } from './Piece.tsx';
import type { State } from './state.ts';

export const NAMES = { post: '文章', bottle: '漂流瓶', thought: '短文' } as const;
export const isDraft = (v: Json | undefined): boolean => !!v && typeof v === 'object' && 'kind' in v && String(v.kind) in NAMES;
export function begin(s: State, kind: Draft['kind']): string {
  const key = `${kind}-${Date.now().toString(36)}`;
  s.draft(key, { kind, title: { zh: '', en: '' }, date: kind === 'post' ? today() : '', body: { zh: '', en: '' }, slug: '' });
  return `draft:${key}`;
}
const Two = ({ label, value, onValue, long, loose }: { label: string; value: { zh: string; en: string }; onValue(v: { zh: string; en: string }): void; long?: boolean; loose?: boolean }) => <div class="pair">
  <Box label={`${label}，中文`} lang="zh" long={!!long} value={value.zh} onValue={(zh) => onValue({ ...value, zh })} empty={loose ? '中文、英文至少写一种' : ''} />
  <Box label={`${label}，英文`} lang="en" long={!!long} value={value.en} onValue={(en) => onValue({ ...value, en })} empty={loose ? '可以不写' : '空着就由 Claude 补'} /></div>;

/** Why it couldn’t be put on the site. What is wrong may stand on another page: then that one is named. */
export function trouble(s: State, files: Files, m: Extract<Made, { files: unknown }>): string {
  const p = s.problems.value[0];
  if (!p) return s.message.value?.bad ? s.message.value.text : '没放上去，再试一次';
  if (m.files.some((f) => f.file === p.file)) return p.text;
  return `这一页没问题，是“${pieces(files).find((o) => o.key === pieceAt(files, p.file, p.path))?.title ?? '别的地方'}”那一页还有没改好的：${p.text}。先去把那边改好`;
}

/** A text that is still on this computer only. */
export function DraftPage({ s, files, name, go }: { s: State; files: Files; name: string; go(key: string): void }) {
  const d = s.drafts.value[name] as unknown as Draft, [wrong, say] = useState(''), what = NAMES[d.kind], key = `draft:${name}`;
  const set = (v: Partial<Draft>) => { say(''); s.draft(name, { ...d, ...v } as unknown as Json); };
  const put = async () => {
    const m = makeText(files, d);
    if ('wrong' in m) { say(m.wrong); return; }
    if (!await s.save({ create: m.files, drafts: [name] })) { say(trouble(s, files, m)); return; }
    if (s.notes.value.translate.includes(key)) { s.translate(key, false); s.translate(m.key, true); }
    const note = s.notes.value.notes[key]; if (note) { s.note(m.key, note); s.note(key, ''); }
    go(m.key);
  };
  return <article>
    <header class="title"><p class="where">还没放上去，只在这台电脑上</p><h1>{d.title.zh || `新的${what}`}</h1></header>
    <section class="part">
      <div class="field"><p class="name">题目</p><Two label="题目" value={d.title} onValue={(title) => set({ title })} /></div>
      <div class="field"><p class="name">日期{d.kind !== 'post' && <small> 可以不写</small>}</p><div class="one"><Box label="日期" value={d.date} onValue={(date) => set({ date })} /></div></div>
      <div class="field withpicture"><p class="name">正文</p><Two label="正文" long loose value={d.body} onValue={(body) => set({ body })} />
        {d.kind === 'post' && <AddPicture s={s} onPut={(mark) => { const l = d.body.zh.trim() || !d.body.en.trim() ? 'zh' : 'en', box = document.querySelectorAll<HTMLTextAreaElement>('.withpicture textarea')[l === 'zh' ? 0 : 1]!; set({ body: { ...d.body, [l]: slipIn(d.body[l], mark, box) } }); }} />}</div>
      {!(d.body.zh.trim() && d.body.en.trim()) && <Translate s={s} piece={key} />}
      <div class="field"><p class="name">英文短名<small> 可以不写</small></p><p class="hint">会变成网址的一部分，比如 rainy-days。放上去以后别再改。想不出就空着，Claude 会提一个。</p><div class="one"><Box label="英文短名" value={d.slug} onValue={(slug) => set({ slug })} /></div></div>
      {wrong && <p class="wrong" role="alert">{wrong}</p>}
      <p><button type="button" class="main" onClick={() => void put()}>放上去</button> <button type="button" onClick={() => { const before = d, note = s.notes.value.notes[key] ?? '', asked = s.notes.value.translate.includes(key); s.draft(name, null); if (note) s.note(key, ''); if (asked) s.translate(key, false); s.message.value = { text: '丢掉了一篇没放上去的', undo: () => { s.draft(name, before as unknown as Json); if (note) s.note(key, note); if (asked) s.translate(key, true); s.message.value = null; go(key); } }; go(''); }}>不要了</button></p>
      <p class="hint">“放上去”只是放进网站的文件里，要等 Claude 看过、你点头以后才会公开。</p>
    </section>
    <NoteBox s={s} piece={key} />
  </article>;
}

/** Where it is kept until it has been added. */
const WORK = 'new-work';
export function NewWorkPage({ s, files, go }: { s: State; files: Files; go(key: string): void }) {
  const w = (s.drafts.value[WORK] as unknown as NewWork | undefined) ?? { kind: 'album', zh: '', en: '', by: '', note: '', noteEn: '' }, set = (v: NewWork) => s.draft(WORK, v as unknown as Json), [wrong, say] = useState(''), alone = w.kind === 'project' || w.kind === 'paper';
  const put = async () => { const m = makeWork(files, w); if ('wrong' in m) { say(m.wrong); return; } if (await s.save({ create: m.files, drafts: [WORK] })) go(m.key); else say(trouble(s, files, m)); };
  return <article><header class="title"><p class="where">作品</p><h1>加一件作品</h1></header><section class="part">
    <div class="field"><p class="name">类型</p><select aria-label="类型" value={w.kind} onChange={(e) => set({ ...w, kind: e.currentTarget.value as Kind })}>{WORK_KINDS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></div>
    <div class="field"><p class="name">标题</p><Two label="标题" value={w} onValue={(v) => { say(''); set({ ...w, zh: v.zh, en: v.en }); }} /></div>
    {!alone && <div class="field"><p class="name">作者</p><div class="one"><Box label="作者" value={w.by} onValue={(by) => { say(''); set({ ...w, by }); }} /></div></div>}
    <div class="field"><p class="name">一句介绍</p><Two label="一句介绍" value={{ zh: w.note, en: w.noteEn }} onValue={(v) => { say(''); set({ ...w, note: v.zh, noteEn: v.en }); }} /></div>
    {wrong && <p class="wrong" role="alert">{wrong}</p>}
    <p><button type="button" class="main" onClick={() => void put()}>加进去</button></p><p class="hint">别的以后再填。先收在柜子里，想上墙就留言。</p>
  </section></article>;
}
