import { z } from 'zod';
import { broken, pictures } from '../ashore/markdown.ts';
import type { Bottle, Choice, Lang, Needs, Post, ShelfEntry, Site, SiteWork, Talk, Text, Track, Work } from './types.ts';

const str = z.string().refine((s) => s.trim() !== '', '不能为空');
const text = z.strictObject({ zh: str, en: str });
const url = z.string().regex(/^https?:\/\//, '链接必须以 http:// 或 https:// 开头');
const id = z.string().regex(/^[a-z0-9-]+$/, '编号只能用小写字母、数字和连字符');
const needs = z.strictObject({ anyWork: z.string().optional(), stuck: z.string().optional(), lacksKey: z.string().optional(), hasKey: z.string().optional(), seen: z.string().optional(), wall: z.string().optional(), hasItem: z.string().optional(), allKeys: z.literal(true).optional(), been: z.string().optional(), ended: z.literal(true).optional() });
const choice = z.strictObject({
  zh: str, en: str, go: z.string().optional(), end: z.literal(true).optional(), links: z.literal(true).optional(), map: z.literal(true).optional(), turn: z.literal(true).optional(), bottles: z.literal(true).optional(),
  enter: z.string().optional(), read: z.literal(true).optional(), page: z.literal(true).optional(), gives: z.string().optional(), needs: needs.optional(),
}).refine((c) => [c.go, c.end, c.links, c.map, c.turn, c.bottles, c.enter, c.read, c.page].filter((v) => v !== undefined).length === 1, 'go、end、links、map、turn、bottles、enter、read、page 必须恰好写一个');
const node = z.strictObject({
  lines: z.array(z.strictObject({ who: z.string(), zh: str, en: str })).min(1),
  choices: z.array(choice).min(1),
  instead: z.array(z.strictObject({ needs, go: z.string() })).optional(),
});
const talk = z.record(z.string(), node).refine((t) => 'start' in t, '缺少 start 节点');
/** A day there really is, all of it written out. */
const day = z.string('要写全年月日，加引号，比如 "2026-12-29"').refine((s) => { const at = new Date(`${s}T00:00:00Z`); return /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(+at) && at.toISOString().startsWith(s); }, '要写全年月日，比如 "2026-12-29"');
const rows = z.array(z.strictObject({ label: text, text })).min(1), said = z.array(text).min(1);
const work = z.strictObject({
  id, kind: z.enum(['album', 'book', 'film', 'anime', 'project', 'game', 'paper']), room: z.string(), wall: z.string().optional(), featured: z.boolean(),
  title: text, by: z.union([str.transform((s) => ({ zh: s, en: s })), text]).optional(), year: z.number().int().optional(), image: z.string().optional(),
  links: z.array(z.strictObject({ name: str, url })).default([]), note: text, abstract: text.optional(), talk: talk.optional(),
  added: day.optional(), plain: text.optional(), about: said.max(4, '最多四句').optional(), facts: rows.optional(), mine: text.optional(), how: said.optional(), state: said.optional(),
}).refine((w) => w.by || w.kind === 'project' || w.kind === 'paper', { path: ['by'], message: '缺少作者，只有项目和论文可以不写' })
  .refine((w) => !w.how || w.kind === 'project', { path: ['how'], message: '只有项目能写' }).refine((w) => !w.state || w.kind === 'project', { path: ['state'], message: '只有项目能写' });
const point = z.strictObject({ x: z.number().min(0).max(100), y: z.number().min(0).max(100) });
const value5 = z.number().int().min(1).max(5);
const skillTable = z.array(z.strictObject({ id, stat: z.enum(['mind', 'spirit', 'body', 'hands']), name: text, cares: text, intro: text, value: value5 }));
const statTable = z.strictObject({ mind: value5, spirit: value5, body: value5, hands: value5 });
const itemTable = z.array(z.strictObject({ id, place: z.string(), name: text, memory: text, plain: text.optional() }));
const shelf = z.record(z.string(), z.array(z.strictObject({ name: text, image: z.string().optional() })).nullable());
/** Whether the calendar has it. A year alone, or words, may stand; a month or a day written out has to exist. */
function there(date?: string): boolean {
  const [, y, m, d] = /^(\d{4})\s*[-./年]\s*(\d+)(?:\s*[-./月]\s*(\d+))?/.exec(date ?? '') ?? []; if (!y) return true;
  const at = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d ?? 1))); return at.getUTCMonth() === Number(m) - 1 && at.getUTCDate() === Number(d ?? 1);
}
/** Left empty is not written. YAML reads a bare 2026.10 as the number 2026.1, so only whole years may go without quotes. */
const date = z.union([z.string().transform((s) => s.trim() || undefined), z.number().int().transform(String), z.null().transform(() => undefined)], '日期要加引号，比如 "2026.10"')
  .refine((s) => there(s), { error: (o) => `${String(o.input)}：没有这一天` }).optional();
const meTable = z.strictObject({ name: str, repo: url.optional(), from: text.nullish().transform((v) => v ?? undefined), date });
const letter = {
  id, draft: z.literal(true).optional(), title: text, date,
  body: z.strictObject({ zh: str.optional(), en: str.optional() }).refine((b) => b.zh !== undefined || b.en !== undefined, '至少写一种语言'), image: z.string().optional(),
};
const bottle = z.strictObject({ ...letter, needs: needs.optional(), soot: z.literal(true).optional() }), thought = z.strictObject(letter);
const postHead = z.strictObject({ title: text, date, image: str.nullish().transform((v) => v ?? undefined) }, { error: (o) => (o.code === 'unrecognized_keys' ? `不认识 ${o.keys.join('、')}，开头只能写 title、date、image` : '开头要有 --- 包起来的几行，写 title 和 date') });
const trackTable = z.array(z.strictObject({ id, title: text, file: str, length: z.string('长度要加引号，比如 "1:05"').regex(/^\d+:[0-5]\d$/, '长度写成 分:秒，比如 "1:05"').optional() }));
const wallTable = z.array(z.strictObject({ id, slots: z.number().int().min(0), browse: z.string() }));
const keeperTable = z.array(z.strictObject({ id, place: z.string(), name: text }));
const placeTable = z.array(z.strictObject({ id, name: text, open: z.boolean(), level: z.enum(['ground', 'below']).default('ground'), over: z.string().optional(), needs: needs.optional(), before: z.strictObject({ name: text, until: needs }).optional(), walls: wallTable, key: z.string().optional(), map: point }));
const keyTable = z.array(z.strictObject({ id, place: z.string(), name: text, memory: text }));
const aboutTable = z.strictObject({ draft: z.literal(true).optional(), who: text.nullish().transform((v) => v ?? undefined), text });
const nowTable = z.strictObject({ updated: day, items: z.array(z.strictObject({ label: text, text })).nullish().transform((v) => v ?? []) });
const uiTable = z.record(z.string(), text);
const contactTable = z.array(z.strictObject({ name: text, url: z.string().regex(/^(https?:\/\/|mailto:)/) }));

/** What a thing has to say when nobody has written it a talk: its note, and the ways into it. */
export function plainTalk(w: Omit<Work, 'wall'>): Talk {
  const ways: Choice[] = [
    ...(w.text ? [{ zh: '读全文。', en: 'Read the whole thing.', read: true as const }] : []),
    ...(w.links.length ? [w.kind === 'paper' ? { zh: '去看原文。', en: 'Read the original.', links: true as const } : { zh: '去找来看看。', en: 'Go and look it up.', links: true as const }] : []),
    { zh: '放回墙上。', en: 'Leave it on the wall.', end: true as const },
  ];
  return {
    start: { lines: [{ who: 'narr', ...w.note }], choices: [...(w.abstract ? [{ zh: '看摘要。', en: 'Read the abstract.', go: 'abstract' }] : []), ...ways] },
    ...(w.abstract ? { abstract: { lines: [{ who: 'narr', ...w.abstract }], choices: ways } } : {}),
  };
}

/** Writes the owner's name wherever the text says `{name}`. */
const named = <T>(v: T, name: string): T => (typeof v === 'string' ? v.replaceAll('{name}', name)
  : Array.isArray(v) ? v.map((o) => named(o, name)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, o]) => [k, named(o, name)])) : v) as T;

export interface Result { content?: Site; errors: string[]; warnings: string[] }

/** files: path relative to content/ -> parsed YAML, or the text itself for papers/*.md. Every error reads "<file>: <field> <reason>". */
export function validate(files: Record<string, unknown>): Result {
  const errors: string[] = [], warnings: string[] = [];
  const parse = <S extends z.ZodType>(file: string, schema: S, data: unknown): z.output<S> | undefined => {
    const r = schema.safeParse(data);
    if (r.success) return r.data;
    for (const i of r.error.issues) errors.push(`${file}: ${i.path.join('.') || '（整个文件）'} ${i.message}`);
    return undefined;
  };
  const table = <S extends z.ZodType>(file: string, schema: S) => parse(file, schema, files[file]);

  const skills = table('skills.yaml', skillTable), keepers = table('keepers.yaml', keeperTable);
  const places = table('places.yaml', placeTable), keys = table('keys.yaml', keyTable);
  const ui = table('ui.yaml', uiTable), contact = table('contact.yaml', contactTable);
  const me = table('me.yaml', meTable), stats = table('stats.yaml', statTable), items = table('items.yaml', itemTable);
  const about = table('about.yaml', aboutTable), now = files['now.yaml'] == null ? null : table('now.yaml', nowTable);
  const copy = files['ashore.yaml'] == null ? {} : table('ashore.yaml', uiTable);
  const found: { file: string; bottle: Bottle }[] = [], shelves: Record<string, ShelfEntry[]> = {}, cabinets: { file: string; place: string; holds: Record<string, ShelfEntry[] | null> }[] = [];
  const written: [string, string][] = [], thoughts: Bottle[] = [], papers = new Map<string, Partial<Text>>(), unread = new Set<string>();
  const works: SiteWork[] = [], talks: Record<string, Talk> = {}, source: Record<string, string> = {};

  const inOrder = Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1));   // by file name, whatever order the disk gives
  for (const [file, data] of inOrder) if (file.startsWith('papers/')) {
    const [, of, lang] = /^papers\/([a-z0-9-]+)\.(zh|en)\.md$/.exec(file) ?? [];
    if (!of) errors.push(`${file}: 文件名要写成 <论文编号>.zh.md 或 <论文编号>.en.md`);
    else if (typeof data !== 'string' || !data.trim()) errors.push(`${file}: （整个文件） 不能为空`);
    else { papers.set(of, { ...papers.get(of), [lang as Lang]: data }); unread.add(file); }
  }
  const posts = new Map<string, Post>();
  for (const [file, data] of inOrder) if (file.startsWith('posts/')) {
    const [, of, lang] = /^posts\/([a-z0-9-]+)\.(zh|en)\.md$/.exec(file) ?? [], { meta, body } = data as { meta?: unknown; body: string };
    if (!of) { errors.push(`${file}: 文件名要写成 <编号>.zh.md 或 <编号>.en.md`); continue; }
    const head = parse(file, postHead, meta), before = posts.get(of);
    if (!body.trim()) errors.push(`${file}: （正文） 不能为空`);
    for (const src of pictures(body)) {
      if (!/^[^/\\:]+$/.test(src)) errors.push(`${file}: 图片 ${src} 要先放进 public/posts/，正文里只写文件名`);
      else if (/[#?%]/.test(src)) errors.push(`${file}: 图片 ${src} 的文件名里不能有 # ? %，改个名字`);
    }
    for (const o of broken(body)) errors.push(`${file}: 图片没有读出来：${o}。文件名里不能有空格，括号要用半角的，紧挨着写：![说明](文件名.jpg)`);
    if (!head) continue;
    const { title, image, date } = head;
    if (!date) { errors.push(`${file}: date 要写日期，比如 "2027-01-15"`); continue; }
    if (!before) written.push([of, file]);
    if (before) for (const [k, same] of Object.entries({ title: before.title.zh === title.zh && before.title.en === title.en, date: before.date === date, image: before.image === image })) if (!same) errors.push(`${file}: ${k} 和另一种语言那一份不一样`);
    posts.set(of, { id: of, title, date, ...(image ? { image } : {}), body: { ...before?.body, [lang as Lang]: body } });
  }
  for (const [file, data] of inOrder) {
    if (file.startsWith('works/')) {
      const w = parse(file, work, data);
      if (!w) continue;
      const { talk: t, ...rest } = w, text = w.kind === 'paper' ? papers.get(w.id) : undefined;
      if (works.some((o) => o.id === w.id)) { errors.push(`${file}: id 作品编号重复 ${w.id}`); continue; }
      const whole = { ...rest, ...(text ? { text } : {}) };
      for (const l of ['zh', 'en']) if (text) unread.delete(`papers/${w.id}.${l}.md`);
      works.push(whole as SiteWork);                                                // the wall is filled in below, once the places are known
      talks[`work:${w.id}`] = { ...(w.kind === 'paper' || !t ? plainTalk(whole) : {}), ...t }; source[`work:${w.id}`] = file;
      if (!w.added) warnings.push(`${file}: 没写 added，不会出现在主页的“最近”和 RSS 里`);
      if (!w.image && w.kind !== 'paper') warnings.push(`${file}: ${w.id} 没有封面，显示占位图`);
    } else if (file.startsWith('talks/')) {
      const set = parse(file, z.record(z.string(), talk), data);
      const place = file.slice('talks/'.length).replace(/\.ya?ml$/, '');
      for (const [name, t] of Object.entries(set ?? {})) { talks[`${place}:${name}`] = t; source[`${place}:${name}`] = file; }
    } else if (file.startsWith('bottles/')) {
      const b = parse(file, bottle, data);
      if (!b) continue;
      if (found.some((o) => o.bottle.id === b.id)) { errors.push(`${file}: id 瓶子编号重复 ${b.id}`); continue; }
      found.push({ file, bottle: b as Bottle });
      if (b.draft) warnings.push(`${file}: 还是草稿，改完删掉 draft`);
    } else if (file.startsWith('thoughts/')) {
      const b = parse(file, thought, data);
      if (!b) continue;
      if (thoughts.some((o) => o.id === b.id)) { errors.push(`${file}: id 短文编号重复 ${b.id}`); continue; }
      thoughts.push(b as Bottle); written.push([b.id, file]);
      if (b.draft) warnings.push(`${file}: 还是草稿，改完删掉 draft`);
    } else if (file.startsWith('shelves/')) {
      const holds = parse(file, shelf, data);
      if (holds) cabinets.push({ file, place: file.slice('shelves/'.length).replace(/\.ya?ml$/, ''), holds });
    }
  }
  const wordless = works.filter((w) => !w.mine).map((w) => w.id);
  if (wordless.length) warnings.push(`works/: 这些还没写“我的话”（mine）：${wordless.join('、')}`);
  for (const file of unread) errors.push(`${file}: 没有这篇论文，works/ 里找不到对应的编号`);
  const tracks: Track[] | undefined = files['tracks.yaml'] == null ? [] : table('tracks.yaml', trackTable) as Track[] | undefined;
  if (!skills || !keepers || !places || !keys || !ui || !contact || !me || !stats || !items || !tracks || !copy || !about || now === undefined) return { errors, warnings };

  const has = (list: { id: string }[], v: string) => list.some((o) => o.id === v);
  for (const [name, list] of Object.entries({ skills, keepers, places, keys, items, tracks })) {
    const seen = new Set<string>();
    for (const o of list) { if (seen.has(o.id)) errors.push(`${name}.yaml: id 重复 ${o.id}`); seen.add(o.id); }
  }
  for (const k of [...keepers, ...keys]) if (!has(places, k.place)) errors.push(`${has(keys, k.id) ? 'keys' : 'keepers'}.yaml: place 地点不存在 ${k.place}`);
  for (const p of places) if (p.key && !has(keys, p.key)) errors.push(`places.yaml: key 钥匙不存在 ${p.key}`);
  for (const p of places) if (p.over !== undefined && places.find((o) => o.id === p.over)?.level !== 'ground') errors.push(`places.yaml: ${p.id} over 地上没有这个地点 ${p.over}`);
  for (const w of works) {
    const at = source[`work:${w.id}`], place = places.find((p) => p.id === w.room);
    if (!place) errors.push(`${at}: room 房间不存在 ${w.room}`);
    else if (!place.walls.length) errors.push(`${at}: room ${w.room} 没有墙，挂不了作品`);
    else if (w.wall === undefined && place.walls.length > 1) errors.push(`${at}: wall 这间房有几面墙，要写 wall`);
    else if (w.wall !== undefined && !has(place.walls, w.wall)) errors.push(`${at}: wall ${w.room} 没有叫 ${w.wall} 的墙`);
    else w.wall ??= place.walls[0]!.id;
  }
  for (const p of places) for (const wall of p.walls) {
    const n = works.filter((w) => w.room === p.id && w.wall === wall.id && w.featured).length;
    if (n > wall.slots) errors.push(`places.yaml: ${p.id} 的 ${wall.id} 墙有 ${n} 件重点藏品，但只有 ${wall.slots} 个位置`);
  }

  // The four kinds of writing share one set of addresses
  const ids = [...found.map((o) => [o.bottle.id, o.file]), ...written, ...works.filter((w) => w.kind === 'paper').map((w) => [w.id, source[`work:${w.id}`]!])] as [string, string][];
  const taken = new Map<string, string>();
  for (const [name, file] of ids) { const first = taken.get(name); if (first) errors.push(`${file}: id ${name} 和 ${first} 重复，它们共用网址`); else taken.set(name, file); }

  const given = new Set(Object.values(talks).flatMap((t) => Object.values(t).flatMap((n) => n.choices.map((c) => c.gives))));
  for (const p of places) {
    if (!p.open) continue;
    for (const w of p.walls) if (!(`${p.id}:${w.browse}` in talks)) errors.push(`places.yaml: browse 对话不存在 ${p.id}:${w.browse}`);
    if (p.needs || !keepers.some((k) => k.place === p.id)) continue;              // outdoors, the corridor, and what lies behind a door of its own: no key is counted there
    if (!p.key) errors.push(`places.yaml: ${p.id} 开放了，但没有写 key`);
    else if (!given.has(p.key)) errors.push(`places.yaml: ${p.id} 开放了，但没有任何对话给出 ${p.key}`);
  }

  for (const k of keys) if (!given.has(k.id) && !places.some((p) => p.key === k.id)) errors.push(`keys.yaml: ${k.id} 没有任何对话给出这把钥匙`);

  for (const o of items) if (!(`${o.place}:${o.id}` in talks)) errors.push(`items.yaml: ${o.id} 对话不存在 ${o.place}:${o.id}`);
  for (const p of places) for (const w of p.walls) shelves[`${p.id}:${w.browse}`] = [];
  for (const { file, place, holds } of cabinets) {
    if (!has(places, place)) { errors.push(`${file}: 地点不存在 ${place}`); continue; }
    for (const [name, list] of Object.entries(holds)) {
      if (!(`${place}:${name}` in shelves)) errors.push(`${file}: ${place} 没有叫 ${name} 的展柜`);
      else shelves[`${place}:${name}`] = list ?? [];
    }
  }

  const speakers = new Set(['narr', 'you', ...keepers.map((k) => k.id), ...skills.map((s) => s.id)]);
  const checkNeeds = (here: string, n: Needs = {}) => {
    for (const k of [n.lacksKey, n.hasKey]) if (k !== undefined && !has(keys, k)) errors.push(`${here} 钥匙不存在 ${k}`);
    if (n.seen !== undefined && !(n.seen in talks)) errors.push(`${here}.needs.seen 对话不存在 ${n.seen}`);
    if (n.hasItem !== undefined && !has(items, n.hasItem)) errors.push(`${here} 物品不存在 ${n.hasItem}`);
    for (const p of [n.anyWork, n.stuck, n.wall, n.been]) if (p !== undefined && !has(places, p)) errors.push(`${here} 地点不存在 ${p}`);
  };
  for (const p of places) {
    checkNeeds(`places.yaml: ${p.id}`, p.needs); checkNeeds(`places.yaml: ${p.id}`, p.before?.until);
    const key = p.needs?.hasKey, from = Object.entries(talks).filter(([, t]) => Object.values(t).some((n) => n.choices.some((c) => c.gives === key))).map(([name]) => name);
    if (key !== undefined && from.length && from.every((name) => name.startsWith(`${p.id}:`))) errors.push(`places.yaml: ${p.id} 的钥匙 ${key} 锁在它自己里面`);
  }
  for (const [name, t] of Object.entries(talks)) {
    const at = `${source[name]}: ${name}`;
    for (const [n, body] of Object.entries(t)) {
      body.lines.forEach((l, i) => { if (!speakers.has(l.who)) errors.push(`${at}.${n}.lines.${i}.who 说话人不存在 ${l.who}`); });
      if (body.choices.every((c) => c.needs)) errors.push(`${at}.${n} 没有总能选的选项`);
      body.choices.forEach((c, i) => {
        const here = `${at}.${n}.choices.${i}`;
        if (c.go !== undefined && !(c.go in t)) errors.push(`${here}.go 节点不存在 ${c.go}`);
        if (c.links && !name.startsWith('work:')) errors.push(`${here}.links 只有作品的对话能放外链`);
        if (c.links && works.some((w) => `work:${w.id}` === name && !w.links.length)) errors.push(`${here}.links 作品没有填 links，这个选项点了没反应`);
        if (c.read && !works.some((w) => `work:${w.id}` === name && w.text)) errors.push(`${here}.read 只有放了全文的论文能读全文`);
        if (c.enter !== undefined && !places.find((p) => p.id === c.enter)?.open) errors.push(`${here}.enter 地点不存在或没有开放 ${c.enter}`);
        if (c.gives !== undefined && !has(keys, c.gives)) errors.push(`${here} 钥匙不存在 ${c.gives}`);
        checkNeeds(here, c.needs);
      });
      body.instead?.forEach((o, i) => {
        const here = `${at}.${n}.instead.${i}`;
        if (!(o.go in t)) errors.push(`${here}.go 节点不存在 ${o.go}`);
        else if (t[o.go]!.instead) errors.push(`${here}.go ${o.go} 自己也有 instead，不能再换一次`);
        checkNeeds(here, o.needs);
      });
    }
  }
  for (const { file, bottle: b } of found) checkNeeds(`${file}:`, b.needs);
  const bottles = found.map((o) => o.bottle);
  if (errors.length) return { errors, warnings };
  return { content: { skills, keepers, places, keys, works, talks: named(talks, me.name), ui, contact, me, stats, items, bottles: named(bottles, me.name), thoughts, tracks, shelves, copy, about: named(about, me.name), ...(now?.items.length ? { now } : {}), posts: [...posts.values()] } as Site, errors, warnings };
}
