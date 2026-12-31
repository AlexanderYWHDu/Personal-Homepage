import { at, mapOf, valueOf, type Json } from './graph.ts';
import type { Kind } from './pieces.ts';
import { TODO, type Files } from './words.ts';

/** Something new that isn’t part of the site yet. */
export interface Draft { kind: 'post' | 'bottle' | 'thought'; title: { zh: string; en: string }; date: string; body: { zh: string; en: string }; /** what will stand in its address */ slug: string }
export interface NewWork { kind: Kind; zh: string; en: string; by: string; note: string; noteEn: string }
export type Made = { files: { file: string; value: Json }[]; key: string } | { wrong: string };

const ROOMS: Record<Kind, [kind: string, room: string, file: string]> = { album: ['album', 'record-shop', ''], book: ['book', 'bookshop', 'book-'], film: ['film', 'screening-room', 'film-'], anime: ['anime', 'anime-room', 'anime-'], novels: ['game', 'arcade', 'game-'], games: ['game', 'arcade', 'game-'], project: ['project', 'workshop', 'project-'], paper: ['paper', 'contemplation', 'paper-'] };
const two = (n: number) => String(n).padStart(2, '0');
export const today = (d = new Date()): string => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const slugOf = (s: string): string => s.normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/, '');
const both = (zh: string, en: string) => ({ zh: zh.trim(), en: en.trim() || `${TODO}${zh.trim()}` });
const stem = (f: string) => f.replace(/^.*\//, '').replace(/(\.(zh|en))?\.(ya?ml|md)$/, '');
const idIn = (files: Files, f: string) => String(valueOf(files[f]!, at(files[f]!, ['id'])) ?? '');

/** The names that stand in an address already. */
export function taken(files: Files): Set<string> { return new Set(Object.keys(files).flatMap((f) => (/^(posts|papers)\//.test(f) ? [stem(f)] : /^(bottles|thoughts|works)\//.test(f) ? [idIn(files, f)] : []))); }
const unused = (want: string, used: Set<string>) => { let id = want; for (let i = 2; used.has(id); i++) id = `${want}-${i}`; return id; };
const nextNumber = (files: Files, dir: string, before: string) => Math.max(0, ...Object.keys(files).filter((f) => f.startsWith(`${dir}/`)).map((f) => Number(new RegExp(`^${before}(\\d+)-`).exec(stem(f))?.[1] ?? 0))) + 1;

export function makeWork(files: Files, w: NewWork, day = today()): Made {
  const [kind, room, name] = ROOMS[w.kind], alone = kind === 'project' || kind === 'paper';
  if (!w.zh.trim()) return { wrong: '标题不能空着' };
  if (!w.note.trim()) return { wrong: '写一句介绍，以后可以再改' };
  if (!alone && !w.by.trim()) return { wrong: '作者不能空着' };
  const id = unused(slugOf(w.en) || slugOf(w.zh) || `work-${day}`, taken(files));
  return { key: `work:${id}`, files: [{ file: `works/${name}${nextNumber(files, 'works', name)}-${id}.yaml`, value: { id, kind, room, ...(room === 'arcade' ? { wall: w.kind } : {}), featured: false, title: both(w.zh, w.en), ...(alone ? {} : { by: w.by.trim() }), links: [], note: both(w.note, w.noteEn), added: day } }] };
}

/** A text without the empty lines around it; the indent of its first line belongs to it. */
const whole = (s: string) => `${s.replace(/^(?:[^\S\n]*\n)+/, '').trimEnd()}\n`;

export function makeText(files: Files, d: Draft, day = today()): Made {
  if (!d.title.zh.trim()) return { wrong: '题目不能空着' };
  if (!d.body.zh.trim() && !d.body.en.trim()) return { wrong: '正文还没写，中文、英文至少写一种' };
  const slug = d.slug.trim(), used = taken(files);
  if (slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { wrong: '短名只能用小写英文字母、数字和连字符，比如 rainy-days' };
  if (used.has(slug)) return { wrong: '这个短名已经用过了，换一个' };
  if (d.kind === 'post' && !/^\d{4}-\d\d-\d\d$/.test(d.date.trim())) return { wrong: '日期要写全，比如 2027-01-15' };
  const id = slug || unused(day, used), title = both(d.title.zh, d.title.en), text = (l: 'zh' | 'en') => whole(d.body[l]), langs = (['zh', 'en'] as const).filter((l) => d.body[l].trim());
  if (d.kind === 'post') return { key: `post:${id}`, files: langs.map((l) => ({ file: `posts/${id}.${l}.md`, value: { meta: { title, date: d.date.trim() }, body: text(l) } })) };
  const dir = `${d.kind}s`;
  return { key: `${d.kind}:${id}`, files: [{ file: `${dir}/${two(nextNumber(files, dir, ''))}-${id}.yaml`, value: { id, title, ...(d.date.trim() ? { date: d.date.trim() } : {}), body: Object.fromEntries(langs.map((l) => [l, text(l)])) } }] };
}

/** The other language of a post or a paper, which gets a file of its own. */
export function makeVersion(files: Files, file: string, lang: 'zh' | 'en', body: string): Made {
  if (!body.trim()) return { wrong: '还没写' };
  const g = files[file]!, to = file.replace(/\.(zh|en)\.md$/, `.${lang}.md`), meta = mapOf(g, g.root).meta;
  const value = (id: string): Json => { const n = g.nodes[id]!; return 'v' in n ? n.v : 'map' in n ? Object.fromEntries(Object.entries(n.map).map(([k, c]) => [k, value(c)])) : n.seq.map(value); };
  return { key: `${file.startsWith('posts/') ? 'post' : 'paper'}:${stem(file)}`, files: [{ file: to, value: { ...(meta ? { meta: value(meta) } : {}), body: whole(body) } }] };
}
