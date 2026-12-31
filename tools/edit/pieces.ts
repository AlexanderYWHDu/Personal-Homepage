import type { Json } from './graph.ts';
import { at, mapOf, seqOf, valueOf, type Graph } from './graph.ts';
import { pathsOf } from './merge.ts';
import { talkId, talkRoot, talksIn } from './talks.ts';
import { nameOf, talkName, type Files, type Rule } from './words.ts';

export interface Piece {
  key: string; section: string; group?: string; title: string; kind: 'form' | 'work' | 'talk' | 'text';
  /** Every file it is made of; for a text there is one for each language that has been written. */
  files: string[]; /** the page or the talk that shows it */ see?: string;
}
/** `pair`: Chinese and English side by side; `long`: the same, one box each; `whole`: the text of one language, which has a file to itself; `by`: one box, or two where the languages differ. */
export interface Field { key: string; as: 'pair' | 'long' | 'whole' | 'by' | 'list' | Rule | 'cover'; label: string; hint?: string; /** may be left out altogether */ free?: true; /** what one entry of a list is made of; key '' is the entry itself */ row?: Field[]; /** an empty entry */ blank?: Json; /** the fewest and the most there may be */ least?: number; most?: number; fixed?: true }
export interface Section { title: string; hint?: string; file: string; /** the map its fields are in */ at: string; fields: Field[]; /** folded away until asked for */ quiet?: true }

const TEXT = { zh: '', en: '' };
const KINDS = { album: '唱片', book: '书', film: '电影', anime: '动漫', novels: '视觉小说', games: '其他游戏', project: '项目', paper: '论文' } as const;
export type Kind = keyof typeof KINDS;
export const WORK_KINDS = Object.entries(KINDS) as [Kind, string][];
const PAGE = { site: '网站', works: '作品', talks: '对话', texts: '瓶子和文章', game: '游戏里的字' } as const;
const GAME_ONLY = ['introduction', 'rest', 'finder'];                               // has no page of its own under ashore/

const str = (g: Graph, path: string[]) => String(valueOf(g, at(g, path)) ?? '');
const kindOf = (g: Graph): Kind => { const k = str(g, ['kind']); return (k === 'game' ? str(g, ['wall']) || 'games' : k) as Kind; };
const stem = (file: string) => file.replace(/^.*\//, '').replace(/(\.(zh|en))?\.(ya?ml|md)$/, '');

/** Everything there is to edit, in the order of the list on the left. */
export function pieces(files: Files): Piece[] {
  const out: Piece[] = [], has = (f: string) => f in files, names = Object.keys(files).sort((a, b) => (a < b ? -1 : 1));
  const form = (key: string, section: string, title: string, needed: string[], see: string) => { const there = needed.filter(has); if (there.length) out.push({ key, section, title, kind: 'form', files: there, see }); };
  form('me', PAGE.site, '名字和联系方式', ['me.yaml', 'contact.yaml'], '/ashore/about/');
  form('about', PAGE.site, '关于我', ['about.yaml'], '/ashore/about/');
  form('now', PAGE.site, '近况', ['now.yaml'], '/ashore/#now');
  form('ashore', PAGE.site, '栏目名和按钮', ['ashore.yaml'], '/ashore/');
  for (const [kind, group] of WORK_KINDS) for (const f of names) if (f.startsWith('works/') && kindOf(files[f]!) === kind) {
    const g = files[f]!; out.push({ key: `work:${str(g, ['id'])}`, section: PAGE.works, group, title: str(g, ['title', 'zh']) || '（没有名字）', kind: 'work', files: [f], see: `/ashore/${str(g, ['room'])}/#${str(g, ['id'])}` });
  }
  form('tracks', PAGE.works, '曲子的名字', ['tracks.yaml'], '/ashore/composition-room/');
  for (const f of names) if (f.startsWith('shelves/')) out.push({ key: `shelf:${stem(f)}`, section: PAGE.works, group: '展柜里的小东西', title: `${nameOf(files, 'places', stem(f)) ?? '一间房'}的展柜`, kind: 'form', files: [f], see: '/' });
  const rooms = seqOf(files['places.yaml'] ?? { root: '', nodes: {} }, '').map((r) => str(files['places.yaml']!, [r.slice(1), 'id'])), order = (f: string) => { const i = rooms.indexOf(stem(f)); return i < 0 ? rooms.length : i; };
  for (const f of names.filter((o) => o.startsWith('talks/')).sort((a, b) => order(a) - order(b))) {
    const keys = talksIn(files, f);
    for (const k of [...keys.filter((o) => o === 'keeper'), ...keys.filter((o) => o !== 'keeper')]) out.push({ key: `talk:${talkId(files, f, k)}`, section: PAGE.talks, group: nameOf(files, 'places', stem(f)) ?? '别处', title: talkName(files, talkId(files, f, k)), kind: 'talk', files: [f] });
  }
  const text = (key: string, group: string, title: string, there: string[], id: string) => out.push({ key, section: PAGE.texts, group, title: title || '（没有题目）', kind: 'text', files: there, see: GAME_ONLY.includes(id) ? '/' : `/ashore/writing/${id}/` });
  const posts = new Map<string, string[]>(), papers = new Map<string, string[]>();
  for (const f of names) { const to = f.startsWith('posts/') ? posts : f.startsWith('papers/') ? papers : undefined; to?.set(stem(f), [...(to.get(stem(f)) ?? []), f].sort((a) => (/\.zh\.md$/.test(a) ? -1 : 1))); }
  for (const [id, there] of posts) text(`post:${id}`, '文章', str(files[there[0]!]!, ['meta', 'title', 'zh']), there, id);
  for (const f of names) if (f.startsWith('bottles/')) text(`bottle:${str(files[f]!, ['id'])}`, '漂流瓶', str(files[f]!, ['title', 'zh']), [f], str(files[f]!, ['id']));
  for (const f of names) if (f.startsWith('thoughts/')) text(`thought:${str(files[f]!, ['id'])}`, '短文', str(files[f]!, ['title', 'zh']), [f], str(files[f]!, ['id']));
  for (const [id, there] of papers) { const w = names.find((f) => f.startsWith('works/') && str(files[f]!, ['id']) === id); text(`paper:${id}`, '论文全文', w ? str(files[w]!, ['title', 'zh']) : '', there, id); }
  form('things', PAGE.game, '物品和钥匙', ['items.yaml', 'keys.yaml'], '/');
  form('skills', PAGE.game, '技能', ['skills.yaml', 'stats.yaml'], '/');
  form('places', PAGE.game, '房间和机器人的名字', ['places.yaml', 'keepers.yaml'], '/');
  form('ui', PAGE.game, '按钮和提示', ['ui.yaml'], '/');
  return out;
}

const FORMS: Record<string, string> = { 'me.yaml': 'me', 'contact.yaml': 'me', 'about.yaml': 'about', 'now.yaml': 'now', 'ashore.yaml': 'ashore', 'tracks.yaml': 'tracks', 'items.yaml': 'things', 'keys.yaml': 'things', 'skills.yaml': 'skills', 'stats.yaml': 'skills', 'places.yaml': 'places', 'keepers.yaml': 'places', 'ui.yaml': 'ui' };
/** The piece a place in a file belongs to. */
export function pieceAt(files: Files, file: string, path: readonly string[]): string {
  const [dir] = file.split('/'), g = files[file];
  if (dir === 'talks') return `talk:${talkId(files, file, path[0] ?? '')}`;
  if (dir === 'works') return `work:${g ? str(g, ['id']) : ''}`;
  if (dir === 'bottles' || dir === 'thoughts') return `${dir.slice(0, -1)}:${g ? str(g, ['id']) : ''}`;
  if (dir === 'posts' || dir === 'papers') return `${dir.slice(0, -1)}:${stem(file)}`;
  if (dir === 'shelves') return `shelf:${stem(file)}`;
  return FORMS[file] ?? '';
}

const pair = (key: string, label: string, more: Partial<Field> = {}): Field => ({ key, as: 'pair', label, ...more });
const NOTE: Field[] = [pair('label', '名目'), pair('text', '内容')];
const SELF: Field[] = [pair('', '一句')];
const pairs = (key: string, label: string, more: Partial<Field> = {}): Field => ({ key, as: 'list', label, row: SELF, blank: TEXT, least: 1, free: true, ...more });
const rows = (key: string, label: string, more: Partial<Field> = {}): Field => ({ key, as: 'list', label, row: NOTE, blank: { label: TEXT, text: TEXT }, ...more });

/** The boxes of a piece, but for its talk and its long text. */
export function fieldsOf(p: Piece, files: Files): Section[] {
  const each = (file: string, title: string, fields: Field[], hint?: string): Section[] => (files[file] ? seqOf(files[file]!, files[file]!.root).map((id, i) => ({ title: i ? '' : title, ...(i || !hint ? {} : { hint }), file, at: id, fields })) : []);
  const table = (file: string): Section[] => {
    const g = files[file]!, notes = (g.nodes[g.root] as { notes?: Record<string, { over?: string; side?: string }> }).notes ?? {}, out: Section[] = [];
    for (const k of Object.keys(mapOf(g, g.root))) { const n = notes[k]; if (!out.length || n?.over) out.push({ title: out.length ? n!.over!.split('\n').at(-1)! : '', file, at: g.root, fields: [] }); out.at(-1)!.fields.push(pair(k, '', n?.side ? { hint: n.side } : {})); }
    return out;
  };
  const f = p.files[0]!, whole = (): Section[] => p.files.map((file) => ({ title: '', file, at: '', fields: [{ key: 'body', as: 'whole', label: /\.zh\.md$/.test(file) ? '中文正文' : '英文正文' }] }));
  switch (p.kind === 'work' ? 'work' : p.kind === 'text' ? p.key.split(':')[0] : p.key.startsWith('shelf:') ? 'shelf' : p.key) {
    case 'me': return [
      { title: '名字', file: 'me.yaml', at: '', fields: [{ key: 'name', as: 'one', label: '名字', hint: '网站上写的名字，中英文一样' }, { key: 'repo', as: 'url', label: '源代码的网址', free: true, hint: '不写就不显示' }, pair('from', '出发地', { free: true, hint: '日志最后一页上的，不写就显示被水泡开了' }), { key: 'date', as: 'any', label: '出发日期', free: true, hint: '比如 2026.10' }] },
      ...(files['contact.yaml'] ? [{ title: '联系方式', file: 'contact.yaml', at: '', fields: [{ key: '', as: 'list', label: '联系方式', row: [pair('name', '叫什么'), { key: 'url', as: 'url', label: '网址' }], blank: { name: TEXT, url: '' } } as Field] }] : []),
    ];
    case 'about': return [{ title: '', file: f, at: '', fields: [pair('who', '做什么的', { free: true, hint: '一句话，写了就出现在主页名字下面' }), { key: 'text', as: 'long', label: '自我介绍' }] }];
    case 'now': return [{ title: '', file: f, at: '', fields: [{ key: 'updated', as: 'day', label: '更新日期', hint: '改了近况，这里也改成今天' }, rows('items', '近况', { hint: '在做、在听、在读……几条都行，一条都不写就整块不显示' })] }];
    case 'ashore': case 'ui': return table(f);
    case 'tracks': return each(f, '', [pair('title', '曲名'), { key: 'length', as: 'length', label: '长度', free: true, hint: '分:秒' }]);
    case 'things': return [...each('items.yaml', '物品', [pair('name', '名字'), pair('memory', '想起它时的话', { hint: '游戏里物品栏上的' }), pair('plain', '平常的说明', { free: true, hint: '网页上的' })]), ...each('keys.yaml', '钥匙', [pair('name', '名字'), pair('memory', '想起它时的话')])];
    case 'skills': return [...(files['stats.yaml'] ? [{ title: '四项属性', hint: '1 到 5', file: 'stats.yaml', at: '', fields: ([['mind', '智力'], ['spirit', '精神'], ['body', '体格'], ['hands', '身手']] as const).map(([key, label]): Field => ({ key, as: 'five', label })) }] : []),
      ...each('skills.yaml', '技能', [pair('name', '名字'), pair('cares', '在意什么'), pair('intro', '自我介绍'), { key: 'value', as: 'five', label: '数值' }])];
    case 'places': return [...each('places.yaml', '房间', [pair('name', '名字')]).flatMap((s) => { const g = files['places.yaml']!, b = mapOf(g, s.at).before; return b ? [s, { title: '', file: s.file, at: b, fields: [pair('name', '打开以前叫什么')] }] : [s]; }), ...each('keepers.yaml', '机器人', [pair('name', '名字')])];
    case 'shelf': return Object.entries(mapOf(files[f]!, '')).map(([k]) => ({ title: '', file: f, at: '', fields: [{ key: k, as: 'list', label: '小东西', row: [pair('name', '名字')], blank: { name: TEXT } } as Field] }));
    case 'bottle': case 'thought': return [{ title: '', file: f, at: '', fields: [pair('title', '题目'), { key: 'date', as: 'any', label: '日期', free: true, hint: '比如 2026.10，不写也行' }, { key: 'body', as: 'long', label: '正文' }] }];
    case 'post': return [{ title: '', file: f, at: '/meta', fields: [pair('title', '题目'), { key: 'date', as: 'one', label: '日期', hint: '比如 2027-01-15' }] }, ...whole()];
    case 'paper': return whole();
    case 'work': {
      const g = files[f]!, kind = str(g, ['kind']), plain = kind === 'project' || kind === 'paper';
      return [
        { title: '基本信息', file: f, at: '', fields: [pair('title', '标题'), { key: 'by', as: 'by', label: '作者', ...(plain ? { free: true as const } : {}) }, { key: 'year', as: 'year', label: '年份', free: true }, pair('note', '一句介绍', { hint: '游戏里和网页上都用；网页上想换个说法，写在下面的“平常的说明”' }),
          ...(kind === 'paper' ? [pair('abstract', '摘要', { free: true })] : [{ key: 'image', as: 'cover', label: '封面', free: true } as Field]), { key: 'links', as: 'list', label: '外链', row: [{ key: 'name', as: 'one', label: '叫什么' }, { key: 'url', as: 'url', label: '网址' }], blank: { name: '', url: '' } }] },
        { title: '网页上的说明', hint: '只有直接看的那一版用，都可以不写', file: f, at: '', fields: [pair('plain', '平常的说明', { free: true, hint: '代替上面那句介绍' }), pairs('about', '讲什么', { most: 4, hint: '最多四句' }), rows('facts', '资料', { least: 1, free: true }),
          ...(kind === 'project' ? [pairs('how', '怎么做的'), pairs('state', '做到哪了')] : []), { key: 'added', as: 'day', label: '放上来的日期', free: true, hint: '主页的“最近”按它排' }] },
        { title: '我的话', file: f, at: '', fields: [pair('mine', '为什么喜欢它', { free: true, hint: '用你自己的话，网页上单独一块' })] },
      ];
    }
    default: return [];
  }
}

const WORDS = new Set(['zh', 'en', 'body', 'name', 'by', 'url', 'length', 'date', 'updated', 'added', 'year']);
const flat = (s: string) => s.toLowerCase().replace(/\s+/g, '').replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
export interface Hit { piece: string; file: string; path: string[]; text: string }
/** Everywhere the words turn up. What is shared turns up once. */
export function find(files: Files, words: string): Hit[] {
  const want = flat(words), out: Hit[] = [], me = files['me.yaml'], name = me ? str(me, ['name']) : '';
  if (!want) return out;
  for (const [file, g] of Object.entries(files)) {
    const paths = pathsOf(g);
    for (const [id, path] of Object.entries(paths)) {
      const v = valueOf(g, id);
      if (v === undefined || v === null || !WORDS.has(path.at(-1) ?? '')) continue;
      const text = String(v);
      if (flat(text).includes(want) || (text.includes('{name}') && flat(text.replaceAll('{name}', name)).includes(want))) out.push({ piece: pieceAt(files, file, path), file, path, text });
    }
  }
  return out;
}
export { talkRoot };
