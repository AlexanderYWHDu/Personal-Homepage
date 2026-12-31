import { at, mapOf, type Json } from '../graph.ts';
import { passages, talkRoot } from '../talks.ts';
import { nameOf, type Files } from '../words.ts';

const NAMES: Record<string, string> = { zh: '中文', en: '英文', title: '标题', by: '作者', year: '年份', note: '一句介绍', image: '封面', links: '外链', name: '名字', url: '网址', plain: '平常的说明', about: '讲什么', facts: '资料', how: '怎么做的', state: '做到哪了', added: '放上来的日期', mine: '我的话', abstract: '摘要', label: '名目', text: '内容', lines: '说的话', choices: '选项', instead: '换一段说', who: '谁说', go: '接到', items: '条目', updated: '更新日期', body: '正文', date: '日期', memory: '想起它时的话', cares: '在意什么', intro: '自我介绍', value: '数值', length: '长度', draft: '草稿标记', talk: '对话', repo: '源代码的网址', from: '出发地' };
const HIDDEN = new Set(['zh', 'en', 'who', 'go', 'end', 'needs', 'gives']);
const quoted = (s: string) => (s ? `“${s.length > 22 ? `${s.slice(0, 22)}…` : s}”那段` : '还没写的那段');

const speaker = (files: Files, id: string) => ({ narr: '旁白', you: '你' })[id] ?? nameOf(files, 'keepers', id) ?? nameOf(files, 'skills', id) ?? '别人';
/** The passage a choice leads to, by how it begins; true is the end. */
function led(files: Files, file: string, talk: string | undefined, to: Json | undefined): string {
  if (to === true) return '结束';
  const p = talk !== undefined && files[file] && at(files[file]!, [talk]) !== undefined ? passages(files, file, talk).find((o) => o.name === to) : undefined, id = p?.id, g = files[file];
  if (!p) return '一段已经没有的话';
  const v = p.generated ?? undefined, first = v ? (v as { lines: { zh: string }[] }).lines[0]?.zh : String(((id && g ? g.nodes[at(g, [talk!, p.name, 'lines', 0, 'zh']) ?? ''] : undefined) as { v?: Json } | undefined)?.v ?? '');
  return p.name === 'start' ? '开头' : quoted(first ?? '');
}

/** Whatever has been changed at `path`, in words; the codes stay out of sight. */
export function words(files: Files, file: string, path: readonly string[], v: Json | undefined): string {
  const talk = talkRoot(file, path), key = path.at(-1);
  const go = (o: Json | undefined, k: string | undefined): string => {
    if (o === undefined || o === null) return '（没有）';
    if (k === 'who') return speaker(files, String(o));
    if (k === 'go' || k === 'end') return led(files, file, talk, o);
    if (k === 'image') return '一张图';
    if (typeof o === 'boolean') return k === 'draft' ? (o ? '标成草稿' : '不是草稿') : o ? '是' : '不是';
    if (typeof o !== 'object') return String(o) || '（空）';
    if (Array.isArray(o)) return o.map((x) => go(x, undefined)).join(' / ');
    if ('lines' in o) return `一段话：${go(o.lines, undefined)}`;
    const said = [o.zh, o.en].filter((x) => typeof x === 'string' && x).join('　'), rest = Object.entries(o).filter(([x, y]) => !HIDDEN.has(x) && typeof y !== 'boolean').map(([x, y]) => go(y, x));
    return [`${'who' in o ? `${speaker(files, String(o.who))}：` : ''}${said}`, ...rest, 'go' in o ? `接到${led(files, file, talk, o.go)}` : ''].filter(Boolean).join('　');
  };
  return go(v, key);
}
/** Where that is, inside its piece. */
export function place(files: Files, file: string, path: readonly string[]): string {
  const talk = talkRoot(file, path), rest = talk ? path.slice(2) : path, there = talk !== undefined && files[file] && Object.hasOwn(mapOf(files[file]!, files[file]!.root), talk), passage = talk && path[1] ? (there ? passages(files, file, talk).find((p) => p.name === path[1])?.title : undefined) ?? '一段话' : '';
  return [passage, ...rest.map((k) => (/^\d+$/.test(k) ? `第 ${Number(k) + 1} 条` : NAMES[k] ?? ''))].filter(Boolean).join(' › ');
}
