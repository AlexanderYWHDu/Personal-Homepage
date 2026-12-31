import { TODO } from '../../src/content/check.ts';
import { mapOf, seqOf, valueOf, type Graph, type Json } from './graph.ts';

/** Every content file, by its name under content/. */
export type Files = Record<string, Graph>;
export { TODO };

/** What the site fills in by itself. `{name}` may come and go as one likes. */
export const tokens = (s: string): string[] => (s.match(/\{[a-z]+\}/gi) ?? []).filter((t) => t !== '{name}');
const FILLED: Record<string, string> = { '{n}': '数字', '{at}': '时间', '{length}': '时间', '{date}': '日期', '{lat}': '纬度', '{lon}': '经度' };

export type Rule = 'zh' | 'en' | 'one' | 'any' | 'length' | 'day' | 'url' | 'year' | 'five' | /** a long text: whatever stands in it is shown as it is */ 'body';
const EMPTY: Partial<Record<Rule, string>> = { zh: '中文不能空着', en: '英文不能空着', one: '这一格不能空着', five: '要填 1 到 5', url: '网址不能空着', day: '日期不能空着', body: '正文不能空着' };

/** Why these words can’t stay as they are, in words for somebody who has never seen the files. */
export function wrong(rule: Rule, was: string, is: string): string | undefined {
  if (!is.trim()) return EMPTY[rule];
  if (rule === 'body') return undefined;
  const left = tokens(is);
  for (const t of tokens(was.replace(TODO, ''))) { const i = left.indexOf(t); if (i < 0) return `${t} 会换成${FILLED[t] ?? '别的字'}，不能删掉`; left.splice(i, 1); }
  if (left[0]) return `${left[0]} 在这里${tokens(was).includes(left[0]) ? '只能有一个' : '不会换成别的，会原样显示出来，请去掉'}`;
  if (rule === 'length' && !/^\d+:[0-5]\d$/.test(is)) return '长度写成 分:秒，比如 1:05';
  if (rule === 'day') {
    if (!/^\d{4}-\d\d-\d\d$/.test(is)) return '日期要写全，比如 2027-01-15';
    const d = new Date(`${is}T00:00:00Z`); if (Number.isNaN(+d) || !d.toISOString().startsWith(is)) return '没有这一天';
  }
  if (rule === 'url' && !/^(https?:\/\/|mailto:)\S+$/.test(is)) return '网址要以 https:// 开头，邮箱要以 mailto: 开头';
  if (rule === 'year' && !/^\d{4}$/.test(is.trim())) return '年份写成四位数，比如 2019';
  if (rule === 'five' && !/^[1-5]$/.test(is.trim())) return EMPTY.five;
  return undefined;
}

/** A long text without the one line end it closes with, which is the file’s and not the writer’s; and what to keep of what has been typed. An Enter at the very end has to stay one. */
export const longShown = (kept: string): string => kept.replace(/\n$/, '');
export const longKept = (was: string | undefined, typed: string): string => (typed.trim() ? `${typed}${was === undefined || was.endsWith('\n') || typed.endsWith('\n') ? '\n' : ''}` : '');

const zhOf = (g: Graph | undefined, id: string | undefined) => (g ? String(valueOf(g, mapOf(g, id).zh) ?? '') : '');
/** The Chinese name of a row in one of the tables. */
export function nameOf(files: Files, table: 'places' | 'keepers' | 'keys' | 'items' | 'skills', id: string, by = 'id'): string | undefined {
  const g = files[`${table}.yaml`];
  const row = g && seqOf(g, g.root).find((r) => valueOf(g, mapOf(g, r)[by]) === id);
  return row ? zhOf(g, mapOf(g, row).name) : undefined;
}
export function workOf(files: Files, id: string): { file: string; title: string } | undefined {
  for (const [file, g] of Object.entries(files)) if (file.startsWith('works/') && valueOf(g, mapOf(g, g.root).id) === id) return { file, title: zhOf(g, mapOf(g, g.root).title) };
  return undefined;
}
/** What a talk is about: whom one speaks to or what one looks at. */
export function talkName(files: Files, talk: string): string {
  const [place = '', id = ''] = talk.split(':'), ui = files['ui.yaml'];
  if (place === 'work') return `《${workOf(files, id)?.title ?? '一件作品'}》`;
  if (id === 'keeper') return nameOf(files, 'keepers', place, 'place') ?? '看店的';
  if (id === 'intro') return '醒来（最开头）';
  if (id === 'arrive') return '第一次走进来';
  if (id === 'lit') return '钥匙到手以后';
  return (place === 'corridor' ? nameOf(files, 'places', id) : undefined) ?? (zhOf(ui, ui && mapOf(ui, ui.root)[talk]) || nameOf(files, 'places', id) || nameOf(files, 'items', id) || '一样东西');
}

/** When something is offered: “拿到书店的钥匙，并且看过登记簿以后”. */
export function needsText(needs: Json, files: Files): string {
  const n = needs as Record<string, string | true>, place = (id: unknown) => nameOf(files, 'places', String(id)) ?? '那里', key = (id: unknown) => nameOf(files, 'keys', String(id)) ?? '钥匙';
  const talk = (id: string) => (id.endsWith(':keeper') ? `和${talkName(files, id)}说过话` : `看过${talkName(files, id)}`);
  const done: string[] = [];
  if (n.been) done.push(`去过${place(n.been)}`);
  if (n.hasKey) done.push(`拿到${key(n.hasKey)}`);
  if (n.allKeys) done.push('集齐所有房间的钥匙');
  if (n.anyWork) done.push(`看过${place(n.anyWork)}里随便哪件作品`);
  if (n.wall) done.push(`看完${place(n.wall)}墙上的作品`);
  if (n.seen) done.push(talk(String(n.seen)));
  if (n.hasItem) done.push(`看过${nameOf(files, 'items', String(n.hasItem)) ?? '一样东西'}`);
  if (n.ended) done.push('翻到过日志最后一页');
  if (n.stuck) done.push(`在${place(n.stuck)}看过三样东西，还没找到钥匙`);
  return [...(done.length ? [`${done.join('，并且')}以后`] : []), ...(n.lacksKey ? [`还没拿到${key(n.lacksKey)}的时候`] : [])].join('，');
}

/** What a choice does besides leading on. Undefined for one that only does that. */
export function effectText(choice: Json, files: Files): string | undefined {
  const c = choice as Record<string, string | true | undefined>, out: string[] = [];
  if (c.gives) out.push(`拿到${nameOf(files, 'keys', String(c.gives)) ?? '一把钥匙'}`);
  if (c.enter) out.push(`走到${nameOf(files, 'places', String(c.enter)) ?? '别处'}`);
  if (c.links) out.push('打开作品的外链');
  if (c.read) out.push('打开论文全文');
  if (c.map) out.push('打开地图');
  if (c.turn) out.push('转过身去');
  if (c.bottles) out.push('打开漂流瓶');
  if (c.page) out.push('翻到日志最后一页');
  return out.join('，') || undefined;
}

/** Chinese that has been changed while its English has not. Known by what it says, so that it is still known after it has moved. */
export interface Stale { file: string; /** the Chinese the English was written for */ was: string; zh: string; en: string }
export const isStale = (list: Stale[], file: string, zh: string, en: string): boolean => list.some((s) => s.file === file && s.zh === zh && s.en === en);

/** The marks for a file after it has been changed from `before` to `after`; both share their ids. */
export function restale(old: Stale[], file: string, before: Graph, after: Graph): Stale[] {
  const out = old.filter((s) => s.file !== file), words = (g: Graph, id: string) => { const m = mapOf(g, id), zh = valueOf(g, m.zh), en = valueOf(g, m.en); return typeof zh === 'string' && typeof en === 'string' ? { zh: zh.trimEnd(), en: en.trimEnd() } : undefined; };
  for (const id of Object.keys(after.nodes)) {
    const b = before.nodes[id] ? words(before, id) : undefined, a = words(after, id);
    if (!a || !b || a.en !== b.en || !a.en.trim() || a.en.startsWith(TODO)) continue;
    const was = old.find((s) => s.file === file && s.zh === b.zh && s.en === b.en)?.was ?? b.zh;
    if (a.zh !== was && !isStale(out, file, a.zh, a.en)) out.push({ file, was, zh: a.zh, en: a.en });
  }
  return out;
}
