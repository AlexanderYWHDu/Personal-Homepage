import { z } from 'zod';
import type { Bottle, Content, Needs, ShelfEntry, Talk, Work } from './types.ts';

const str = z.string().refine((s) => s.trim() !== '', '不能为空');
const text = z.strictObject({ zh: str, en: str });
const url = z.string().regex(/^https?:\/\//, '链接必须以 http:// 或 https:// 开头');
const id = z.string().regex(/^[a-z0-9-]+$/, '编号只能用小写字母、数字和连字符');
const needs = z.strictObject({ anyWork: z.string().optional(), stuck: z.string().optional(), lacksKey: z.string().optional(), hasKey: z.string().optional(), seen: z.string().optional(), wall: z.string().optional(), hasItem: z.string().optional() });
const choice = z.strictObject({
  zh: str, en: str, go: z.string().optional(), end: z.literal(true).optional(), links: z.literal(true).optional(), map: z.literal(true).optional(), turn: z.literal(true).optional(), bottles: z.literal(true).optional(),
  gives: z.string().optional(), needs: needs.optional(),
}).refine((c) => [c.go, c.end, c.links, c.map, c.turn, c.bottles].filter((v) => v !== undefined).length === 1, 'go、end、links、map、turn、bottles 必须恰好写一个');
const node = z.strictObject({
  lines: z.array(z.strictObject({ who: z.string(), zh: str, en: str })).min(1),
  choices: z.array(choice).min(1),
  instead: z.array(z.strictObject({ needs, go: z.string() })).optional(),
});
const talk = z.record(z.string(), node).refine((t) => 'start' in t, '缺少 start 节点');
const work = z.strictObject({
  id, kind: z.enum(['album', 'book', 'film', 'anime', 'project']), room: z.string(), featured: z.boolean(),
  title: text, by: z.union([str.transform((s) => ({ zh: s, en: s })), text]).optional(), year: z.number().int().optional(), image: z.string().optional(),
  links: z.array(z.strictObject({ name: str, url })).default([]), note: text, talk,
}).refine((w) => w.by || w.kind === 'project', { path: ['by'], message: '缺少作者，只有项目可以不写' });
const point = z.strictObject({ x: z.number().min(0).max(100), y: z.number().min(0).max(100) });
const value5 = z.number().int().min(1).max(5);
const skillTable = z.array(z.strictObject({ id, stat: z.enum(['mind', 'spirit', 'body', 'hands']), name: text, cares: text, intro: text, value: value5 }));
const statTable = z.strictObject({ mind: value5, spirit: value5, body: value5, hands: value5 });
const meTable = z.strictObject({ name: str });
const itemTable = z.array(z.strictObject({ id, place: z.string(), name: text, memory: text }));
const shelf = z.record(z.string(), z.array(z.strictObject({ name: text, image: z.string().optional() })).nullable());
/** Left empty is not written. YAML reads a bare 2026.10 as the number 2026.1, so only whole years may go without quotes. */
const date = z.union([z.string(), z.number().int().transform(String), z.null().transform(() => undefined)], '日期要加引号，比如 "2026.10"').optional();
const bottle = z.strictObject({
  id, draft: z.literal(true).optional(), needs: needs.optional(), title: text, date,
  body: z.strictObject({ zh: str.optional(), en: str.optional() }).refine((b) => b.zh !== undefined || b.en !== undefined, '至少写一种语言'), image: z.string().optional(),
});
const keeperTable = z.array(z.strictObject({ id, place: z.string(), name: text }));
const placeTable = z.array(z.strictObject({ id, name: text, open: z.boolean(), slots: z.number().int().min(0), key: z.string().optional(), browse: z.string().optional(), map: point }));
const keyTable = z.array(z.strictObject({ id, place: z.string(), name: text, memory: text }));
const uiTable = z.record(z.string(), text);
const contactTable = z.array(z.strictObject({ name: text, url: z.string().regex(/^(https?:\/\/|mailto:)/) }));

export interface Result { content?: Content; errors: string[]; warnings: string[] }

/** files: path relative to content/ -> parsed YAML. Every error reads "<file>: <field> <reason>". */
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
  const found: { file: string; bottle: Bottle }[] = [], shelves: Record<string, ShelfEntry[]> = {}, cabinets: { file: string; place: string; holds: Record<string, ShelfEntry[] | null> }[] = [];
  const works: Work[] = [], talks: Record<string, Talk> = {}, source: Record<string, string> = {};

  for (const [file, data] of Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1))) {   // by file name, whatever order the disk gives
    if (file.startsWith('works/')) {
      const w = parse(file, work, data);
      if (!w) continue;
      const { talk: t, ...rest } = w;
      if (works.some((o) => o.id === w.id)) { errors.push(`${file}: id 作品编号重复 ${w.id}`); continue; }
      works.push(rest);
      talks[`work:${w.id}`] = t; source[`work:${w.id}`] = file;
      if (!w.image) warnings.push(`${file}: ${w.id} 没有封面，显示占位图`);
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
    } else if (file.startsWith('shelves/')) {
      const holds = parse(file, shelf, data);
      if (holds) cabinets.push({ file, place: file.slice('shelves/'.length).replace(/\.ya?ml$/, ''), holds });
    }
  }
  if (!skills || !keepers || !places || !keys || !ui || !contact || !me || !stats || !items) return { errors, warnings };

  const has = (list: { id: string }[], v: string) => list.some((o) => o.id === v);
  for (const [name, list] of Object.entries({ skills, keepers, places, keys, items })) {
    const seen = new Set<string>();
    for (const o of list) { if (seen.has(o.id)) errors.push(`${name}.yaml: id 重复 ${o.id}`); seen.add(o.id); }
  }
  for (const k of [...keepers, ...keys]) if (!has(places, k.place)) errors.push(`${has(keys, k.id) ? 'keys' : 'keepers'}.yaml: place 地点不存在 ${k.place}`);
  for (const p of places) if (p.key && !has(keys, p.key)) errors.push(`places.yaml: key 钥匙不存在 ${p.key}`);
  for (const w of works) if (!has(places, w.room)) errors.push(`${source[`work:${w.id}`]}: room 房间不存在 ${w.room}`);
  for (const p of places) {
    const n = works.filter((w) => w.room === p.id && w.featured).length;
    if (n > p.slots) errors.push(`places.yaml: ${p.id} 有 ${n} 件重点藏品，但只有 ${p.slots} 个位置`);
  }

  const given = new Set(Object.values(talks).flatMap((t) => Object.values(t).flatMap((n) => n.choices.map((c) => c.gives))));
  for (const p of places) {
    if (p.browse && !(`${p.id}:${p.browse}` in talks)) errors.push(`places.yaml: browse 对话不存在 ${p.id}:${p.browse}`);
    if (!p.open || p.id === 'shore') continue;
    if (!p.key) errors.push(`places.yaml: ${p.id} 开放了，但没有写 key`);
    else if (!given.has(p.key)) errors.push(`places.yaml: ${p.id} 开放了，但没有任何对话给出 ${p.key}`);
  }

  for (const o of items) if (!(`${o.place}:${o.id}` in talks)) errors.push(`items.yaml: ${o.id} 对话不存在 ${o.place}:${o.id}`);
  for (const p of places) if (p.browse) shelves[`${p.id}:${p.browse}`] = [];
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
    for (const p of [n.anyWork, n.stuck, n.wall]) if (p !== undefined && !has(places, p)) errors.push(`${here} 地点不存在 ${p}`);
  };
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
  return { content: { skills, keepers, places, keys, works, talks, ui, contact, me, stats, items, bottles, shelves } as Content, errors, warnings };
}
