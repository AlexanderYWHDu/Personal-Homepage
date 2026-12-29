import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Choice, Content, Needs, Site, Talk, Work } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';
import { enter } from '../../src/dialogue/engine.ts';
import { receive } from '../../src/state/bottles.ts';
import { fresh, itemsHeld, markSeen, meets, takeKey, type Progress } from '../../src/state/progress.ts';
import { workTitle } from '../../src/ui/names.ts';
import { mp3Seconds } from './mp3.ts';

const result = validate(readContentDir('content'));
const c = result.content as Site;

const longestPath = (t: Talk, at = 'start', been: string[] = []): number => {
  if (been.includes(at)) return 0;
  const n = t[at]!;
  return n.lines.length + Math.max(0, ...n.choices.map((o) => (o.go ? longestPath(t, o.go, [...been, at]) : 0)));
};
const speakers = (o: Content) => new Set(Object.values(o.talks).flatMap((t) => Object.values(t).flatMap((n) => n.lines.map((l) => l.who))));

test('真实内容通过校验', () => expect(result.errors).toEqual([]));
test('24 个技能，每项六个', () => {
  for (const s of ['mind', 'spirit', 'body', 'hands']) expect(c.skills.filter((k) => k.stat === s)).toHaveLength(6);
});
test('开场任何走法都不超过 12 行', () => expect(longestPath(c.talks['shore:intro']!)).toBeLessThanOrEqual(12));
test('至少 16 个技能开口', () => {
  const who = speakers(c); expect(c.skills.filter((s) => who.has(s.id)).length).toBeGreaterThanOrEqual(16);
});
test('数值是本人给的', () => {
  expect(c.stats).toEqual({ mind: 5, spirit: 4, body: 3, hands: 3 });
  expect(Object.fromEntries(c.skills.map((s) => [s.id, s.value]))).toEqual({
    logic: 5, grain: 5, occam: 4, picky: 4, teardown: 4, unsaid: 3, inland: 5, trial: 5, nostalgia: 3, insomnia: 4, whatif: 3, solitude: 5,
    balance: 3, appetite: 4, snooze: 2, pulse: 5, walk: 2, throat: 3, itchy: 4, detour: 3, heckler: 4, later: 2, tidy: 5, shutter: 3,
  });
});
test('名字从一开始就写', () => expect(c.me.name).toBe('Alexander Du'));
test('每个可点的东西都有名字', () => {
  const things = Object.keys(c.talks).filter((k) => !k.startsWith('work:') && !/:(keeper|intro|lit|arrive)$/.test(k));
  expect(things.filter((k) => !(k in c.ui))).toEqual([]);
});

test('西墙从左到右按文件名排，听得最多的在第一位', () => {
  const known = ['koibito-e', 'ants-from-up-there', 'the-unattended'], hung = c.works.filter((w) => w.room === 'record-shop' && w.featured).map((w) => w.id);
  expect(hung.filter((id) => known.includes(id))).toEqual(known.filter((id) => hung.includes(id)));
});

test('页面不铺到刘海和横条下面', () => expect(readFileSync('index.html', 'utf8')).not.toContain('viewport-fit=cover'));

test('点亮的台词不数这是第几盏，先逛哪间都说得通', () => {
  for (const [id, t] of Object.entries(c.talks)) if (id.endsWith(':lit')) for (const l of t.start!.lines) {
    expect(l.zh).not.toMatch(/[一二两三四]盏|第[一二三四]/);
    expect(l.en).not.toMatch(/\b(one|two|three|four|first|second|third|last)\b/i);
  }
});

/** Every passage that can be got to from `from`, whatever the choices ask for. */
const paths = (t: Talk, from = 'start', been = new Set<string>()): Set<string> => {
  if (!been.has(from)) { been.add(from); for (const o of [...t[from]!.choices, ...(t[from]!.instead ?? [])]) if (o.go) paths(t, o.go, been); }
  return been;
};
const seenAll = Object.keys(c.talks).reduce(markSeen, fresh());
/** Every choice a visitor with this progress could be offered, starting any conversation from the top. */
const reachable = (p: Progress): Choice[] => Object.values(c.talks).flatMap((t) => {
  const out: Choice[] = [], been = new Set<string>();
  const walk = (to: string) => {
    const n = t[to]!.instead?.find((o) => meets(c, p, o.needs))?.go ?? to;
    if (been.has(n)) return;
    been.add(n);
    for (const o of t[n]!.choices) if (meets(c, p, o.needs)) { out.push(o); if (o.go) walk(o.go); }
  };
  walk('start'); return out;
});
const NOT_THINGS = /^(?!bookshop:ladder).*:(keeper|door|lit|greenlamp|redlamp|hatch|ladder)$/;

/** A paper nobody has written a talk for: it says its own note. */
const untold = (w: Work) => w.kind === 'paper' && c.talks[`work:${w.id}`]!.start!.lines.length === 1;
const ROOMS = ['record-shop', 'bookshop', 'screening-room', 'workshop', 'arcade', 'anime-room', 'contemplation', 'composition-room'];
describe.each(ROOMS)('%s 的文案', (room) => {
  const place = c.places.find((p) => p.id === room)!, key = place.key!, keeper = () => c.talks[`${room}:keeper`]!;
  test('机器人的每段话都走得到', () => expect(Object.keys(keeper()).filter((n) => !paths(keeper()).has(n))).toEqual([]));
  test('卡住时能问钥匙', () => expect(keeper().start!.choices.find((o) => o.needs?.stuck === room)).toMatchObject({ zh: '“你有没有见过一把钥匙？”' }));
  test('钥匙拿得到，拿过以后就再也走不到那个选项', () => {
    const giving = (p: Progress) => reachable(p).filter((o) => o.gives === key);
    expect(giving(seenAll).length).toBeGreaterThan(0);
    expect(giving(takeKey(seenAll, key))).toEqual([]);
  });
  test('至少三件普通物品', () => expect(Object.keys(c.talks).filter((k) => k.startsWith(`${room}:`) && !NOT_THINGS.test(k)).length).toBeGreaterThanOrEqual(3));
  test('每面重点墙都有东西，又不超过位置', () => { for (const wall of place.walls) { const n = c.works.filter((w) => w.room === room && w.wall === wall.id && w.featured).length; if (!(`${room}:frames` in c.talks)) expect(n, wall.id).toBeGreaterThan(0); expect(n, wall.id).toBeLessThanOrEqual(wall.slots); } });
  test('四个朝向都有名字', () => { for (const v of ['north', 'east', 'south', 'west']) expect(c.ui).toHaveProperty([`${room}.${v}`]); });
  test('翻找处有名字', () => { for (const w of place.walls) expect(c.ui[`${room}:${w.browse}`], w.id).toBeTruthy(); });
  test('每件藏品四到六句，至少两个声音', () => {
    for (const w of c.works.filter((o) => o.room === room && o.id !== 'the-unattended' && !untold(o))) {
      const lines = c.talks[`work:${w.id}`]!.start!.lines;
      expect(lines.length, w.id).toBeGreaterThanOrEqual(4); expect(lines.length, w.id).toBeLessThanOrEqual(6);
      expect(new Set(lines.map((l) => l.who).filter((who) => who !== 'narr')).size, w.id).toBeGreaterThanOrEqual(2);
    }
  });
});
test('书店的木梯算一样东西；通往楼上的梯子和暗格不算', () => {
  const asks = (room: string, things: string[]) => c.talks[`${room}:keeper`]!.start!.choices.some((o) => o.needs?.stuck === room && meets(c, things.map((t) => `${room}:${t}`).reduce(markSeen, fresh()), o.needs));
  expect(asks('bookshop', ['window', 'ladder', 'greenlamp'])).toBe(true);
  expect(asks('arcade', ['cushions', 'ladder', 'cables'])).toBe(false); expect(asks('arcade', ['cushions', 'scores', 'cables'])).toBe(true);
  expect(asks('record-shop', ['turntable', 'hatch', 'chair'])).toBe(false);
});
test('索引的提示说得明白', () => {
  const said = JSON.stringify(c.talks['bookshop:keeper']!.hint);
  for (const word of ['逻辑哲学论', '最后一页', 'Tractatus', 'last page']) expect(said).toContain(word);
});
test('问二十四钥匙，不必先看过胶片盒也能拿到', () => {
  const t = c.talks['screening-room:keeper']!;
  expect([...paths(t, 'hint')].some((n) => t[n]!.choices.some((o) => o.gives === 'screening-room-key'))).toBe(true);
});
test('看过胶片盒才会问起它，拿到钥匙后不再问', () => {
  const asks = (p: Progress) => c.talks['screening-room:keeper']!.start!.choices.some((o) => o.go === 'can' && meets(c, p, o.needs));
  const seen = markSeen(fresh(), 'screening-room:can');
  expect([asks(fresh()), asks(seen), asks(takeKey(seen, 'screening-room-key'))]).toEqual([false, true, false]);
});

/** What a visitor with this progress reads on opening a talk, or on choosing the way to `node`. */
const hears = (p: Progress, talk: string, node = 'start') => {
  const s = enter(c, p, talk, node);
  return JSON.stringify(c.talks[talk]![s.node]!.lines);
};
test('钥匙拿走以后，胶片盒是空的，不再催人去问', () => {
  const p = takeKey(fresh(), 'screening-room-key');
  expect(hears(fresh(), 'screening-room:can')).toContain('去问问那台放映机');
  expect(hears(p, 'screening-room:can')).toContain('盒子空了'); expect(hears(p, 'screening-room:can')).not.toContain('去问问');
});
test('书店的钥匙拿走以后，索引、登记簿和那本书说法一致', () => {
  const p = takeKey(fresh(), 'bookshop-key');
  expect(hears(p, 'bookshop:keeper', 'four')).toContain('第四份，已阅'); expect(hears(p, 'bookshop:keeper', 'four')).not.toContain('还没有办完');
  expect(c.talks['bookshop:keeper']![enter(c, p, 'bookshop:keeper', 'four').node]!.choices.map((o) => o.go)).not.toContain('fourth');
  expect(hears(p, 'bookshop:ledger')).toContain('凹痕'); expect(hears(p, 'bookshop:ledger')).not.toContain('全空着');
  expect(hears(p, 'work:tractatus')).not.toContain('谁也没有落下来');
});
test.each(ROOMS)('%s：再找机器人说话，不重演进门，能问的一样多', (room) => {
  const talk = `${room}:keeper`, first = enter(c, fresh(), talk), again = enter(c, markSeen(fresh(), talk), talk);
  expect(first.node).toBe('start'); expect(again.node).not.toBe('start');
  expect(c.talks[talk]![again.node]!.choices).toEqual(c.talks[talk]!.start!.choices);
});
test('问草稿钥匙，不必先看过图纸也能拿到', () => {
  const t = c.talks['workshop:keeper']!;
  expect([...paths(t, 'hint')].some((n) => t[n]!.choices.some((o) => o.gives === 'workshop-key'))).toBe(true);
});
test('看过图纸才会问起它，拿到钥匙后不再问', () => {
  const asks = (p: Progress) => c.talks['workshop:keeper']!.start!.choices.some((o) => o.go === 'sheet' && meets(c, p, o.needs));
  const seen = markSeen(fresh(), 'workshop:sheet');
  expect([asks(fresh()), asks(seen), asks(takeKey(seen, 'workshop-key'))]).toEqual([false, true, false]);
});
test('拿走钥匙以后，图纸平了', () => {
  expect(hears(fresh(), 'workshop:sheet')).toContain('鼓着'); expect(hears(takeKey(fresh(), 'workshop-key'), 'workshop:sheet')).toContain('图纸平了');
});
test('项目每一段都能去看外链，中文标题不加书名号', () => {
  for (const w of c.works.filter((o) => o.kind === 'project')) {
    expect(workTitle(w, 'zh')).not.toMatch(/[《》]/);
    const t = c.talks[`work:${w.id}`]!;
    if (w.links.length) for (const n of Object.keys(t)) { expect(paths(t).has(n), `${w.id} ${n}`).toBe(true); expect(t[n]!.choices.some((o) => o.links), `${w.id} ${n}`).toBe(true); }
  }
});
test('动漫都在动漫房，放映室只有电影', () => {
  for (const w of c.works) { expect(w.kind === 'anime', w.id).toBe(w.room === 'anime-room'); expect(w.kind === 'film', w.id).toBe(w.room === 'screening-room'); }
});
test('在哪间房说话的，就是哪间房的机器人', () => {
  for (const [talk, t] of Object.entries(c.talks)) {
    const room = c.works.find((w) => `work:${w.id}` === talk)?.room ?? talk.split(':')[0];
    for (const who of Object.values(t).flatMap((n) => n.lines.map((l) => l.who))) { const keeper = c.keepers.find((k) => k.id === who); if (keeper) expect(keeper.place, `${talk} ${who}`).toBe(room); }
  }
});
test('二十四不数墙上有几部', () => expect(JSON.stringify([c.talks['screening-room:keeper']!.these!.lines, Object.values(c.talks['screening-room:keeper']!).flatMap((n) => n.choices.filter((o) => o.go === 'these'))]).replaceAll('twenty-four', '')).not.toMatch(/[两三四五]部|\b(two|three|four|five)\b/i));
test('扶正娃娃就拿到钥匙，之后她一直坐得端正；看过她就想起来', () => {
  const t = c.talks['anime-room:kotori']!; expect(t.under!.choices.map((o) => o.gives)).toContain('anime-room-key');
  expect(hears(takeKey(fresh(), 'anime-room-key'), 'anime-room:kotori')).toContain('端端正正');
  expect(itemsHeld(c, markSeen(fresh(), 'anime-room:kotori')).map((o) => o.id)).toEqual(['kotori']);
  expect(JSON.stringify(c.talks['anime-room:keeper']!.hint)).toContain('小鸟');
});
test('游戏有外链的，开口就能点过去', () => {
  for (const w of c.works.filter((o) => o.kind === 'game' && o.links.length)) { expect(c.talks[`work:${w.id}`]!.start!.choices.some((o) => o.links), w.id).toBe(true); }
});
test('问投币钥匙，不必先看过藏品也能拿到；看过才会说它在晃', () => {
  const t = c.talks['arcade:keeper']!, asks = (p: Progress) => t.start!.choices.some((o) => o.go === 'stuck' && meets(c, p, o.needs)), seen = markSeen(fresh(), `work:${c.works.find((w) => w.room === 'arcade')!.id}`);
  expect([...paths(t, 'hint')].some((n) => t[n]!.choices.some((o) => o.gives === 'arcade-key'))).toBe(true);
  expect([asks(fresh()), asks(seen), asks(takeKey(seen, 'arcade-key'))]).toEqual([false, true, false]);
});
test('论文有摘要就能看摘要，有全文就能读，全文里没有交作业用的信息', () => {
  for (const w of c.works.filter((o) => o.kind === 'paper')) {
    for (const t of Object.values(w.text ?? {})) expect(t, w.id).not.toMatch(/Professor|PHIL \d|Identification page|Alexander/);
    const ways = c.talks[`work:${w.id}`]!.start!.choices.map((o) => o.go ?? (o.read ? 'read' : 'end')); expect(ways.includes('abstract'), w.id).toBe(!!w.abstract); expect(ways.includes('read'), w.id).toBe(!!w.text);
  }
});
test('反问只提问', () => {
  const said = [...Object.entries(c.talks)].filter(([id]) => id.startsWith('contemplation:') || c.works.some((w) => `work:${w.id}` === id && w.kind === 'paper')).flatMap(([, t]) => Object.values(t).flatMap((n) => n.lines.filter((l) => l.who === 'whether')));
  expect(said.length).toBeGreaterThan(5); for (const l of said) { expect(l.zh).toMatch(/？”?$/); expect(l.en).toMatch(/\?”?$/); }
});
test('替本人起草的短文只有问题，长短合适', () => {
  for (const b of c.thoughts.filter((o) => o.draft && ['seen-again', 'rules', 'unsaid'].includes(o.id))) { const n = b.body.zh!.match(/[\u4e00-\u9fff]/g)!.length; expect(n, b.id).toBeGreaterThanOrEqual(60); expect(n, b.id).toBeLessThanOrEqual(150); for (const l of ['zh', 'en'] as const) for (const para of b.body[l]!.trim().split(/\n\s*\n/)) expect(para, b.id).toMatch(/[？?]$/); }
});
test('拉开“不该问”，里面只有钥匙；拿走以后是空的', () => {
  const t = c.talks['contemplation:unasked']!; expect(t.open!.choices.map((o) => o.gives)).toContain('contemplation-key');
  expect(hears(fresh(), 'contemplation:unasked')).toContain('没有人拉开过'); expect(hears(takeKey(fresh(), 'contemplation-key'), 'contemplation:unasked')).toContain('空了');
  expect(JSON.stringify(c.talks['contemplation:keeper']!.hint)).toContain('三只抽屉');
});
test('音阶不看提示也弹得到，钥匙就在那个键下面', () => {
  const t = c.talks['composition-room:midi']!, free = (at: string, been = new Set<string>()): Set<string> => { if (!been.has(at)) { been.add(at); for (const o of t[at]!.choices) if (o.go && !o.needs) free(o.go, been); } return been; };
  expect([...free('start')].some((n) => t[n]!.choices.some((o) => o.gives === 'composition-room-key' && !o.needs))).toBe(true);
  expect(JSON.stringify(c.talks['composition-room:keeper']!.hint)).toContain('第七个音'); expect(hears(takeKey(fresh(), 'composition-room-key'), 'composition-room:midi')).toContain('每个键都按得下去');
  expect(itemsHeld(c, ['composition-room:midi', 'composition-room:headphones'].reduce(markSeen, fresh())).map((o) => o.id)).toEqual(['midi', 'headphones']);
});
test('曲子都有音频文件，长度和文件一致', () => {
  for (const o of c.tracks) {
    const file = readFileSync(`public/songs/${o.file}`); if (!o.file.endsWith('.mp3') || !o.length) continue;
    const [m, s] = o.length.split(':').map(Number); expect(m! * 60 + s!, o.id).toBe(Math.round(mp3Seconds(file)));
  }
});
test('休止只说梦话', () => { for (const n of Object.values(c.talks['composition-room:keeper']!)) for (const l of n.lines) if (l.who === 'rest') { expect(l.zh).toMatch(/^……/); expect(l.en).toMatch(/^…/); } });
test('电脑旁边的话不数有几首，也不提别的房间挂着什么', () => { const said = JSON.stringify(c.talks['composition-room:computer']); expect(said).not.toMatch(/隔壁|墙上|[两三四五六]个|next door|\bwall\b|\b(two|three|four|five|six)\b/i); });
test('休止不说为什么没人弹', () => { const said = JSON.stringify(c.talks['composition-room:keeper']!.whose); expect(said).toContain('很久没弹'); expect(said).not.toMatch(/下一句|phrase|忙|busy/); });
test('替本人起草的瓶子不编他做过什么', () => {
  const said = (id: string) => { const b = c.bottles.find((o) => o.id === id); return b?.draft ? JSON.stringify(b) : ''; };
  expect(said('dust')).not.toMatch(/软件|图标|每天|没有删|我的回答|program|icon|every day|my answer/); expect(said('question')).not.toMatch(/后来聊起|天气|晚上吃|weather|dinner/);
});
test('BSI 只写公开的内容', () => expect(JSON.stringify([c.works.find((w) => w.id === 'bsi') ?? '%', c.talks['work:bsi']])).not.toMatch(/我负责|我的数据|受试者|\bparticipants?\b|\bsubjects?\b|%/i));
test('瓶子都等得到', () => {
  const p = { ...c.keys.reduce((q, k) => takeKey(q, k.id), seenAll), ended: true };
  expect(receive(c, p).fresh).toHaveLength(c.bottles.length);
});
test('先进哪间房都行：门口的话不提别的房间', () => {
  for (const [id, t] of Object.entries(c.talks)) if (id.endsWith(':door')) expect(JSON.stringify(t)).not.toMatch(/别处|已经很熟练|the others|already good/);
});
test('每个技能都有自我介绍，长短合适，各不相同', () => {
  for (const s of c.skills) { expect(s.intro.zh.length, s.id).toBeLessThanOrEqual(36); expect(s.intro.en.length, s.id).toBeLessThanOrEqual(110); }
  expect(new Set(c.skills.map((s) => s.intro.zh)).size).toBe(24);
});

test('一开始就有三只瓶子，第一只写着名字', () => {
  const first = c.bottles.filter((b) => !b.needs).slice(0, 3);
  expect(first.map((b) => b.id)).toEqual(['introduction', 'lately', 'finder']);
  if (first[0]!.draft) for (const l of ['zh', 'en'] as const) expect(first[0]!.body[l]).toContain('Alexander Du');
});
test('瓶子和台词都不说破岛是怎么回事', () => {
  expect(JSON.stringify(early())).not.toMatch(/航行|船长|动力室|燃料|\bsail|captain|engine room|\bfuel/i);
  expect(JSON.stringify([c.talks['aft:keeper'], c.talks['corridor:aft']!.open, c.places.find((p) => p.id === 'fore')!.name])).toMatch(/四节/);     // and what comes later is really there to be left out
});
/** Everything a visitor can come across before the door at the south end has opened. */
function early() {
  const late = (n?: Needs) => !!n && (n.ended || n.allKeys || [n.hasKey, n.lacksKey].includes('fore-key') || ['aft', 'fore'].includes(n.been ?? ''));
  const talks = Object.entries(c.talks).filter(([id]) => !/^(aft|fore):/.test(id)).map(([id, t]) => {
    const reach = (at: string, been = new Set<string>()): Set<string> => { if (!been.has(at)) { been.add(at); for (const o of t[at]!.instead ?? []) if (!late(o.needs)) reach(o.go, been); for (const o of t[at]!.choices) if (o.go && !late(o.needs)) reach(o.go, been); } return been; };
    return [id, [...reach('start')].map((n) => ({ ...t[n]!, choices: t[n]!.choices.filter((o) => !late(o.needs)) }))];
  });
  return [talks, c.bottles.filter((b) => !late(b.needs)), c.keys.filter((k) => k.id !== 'fore-key'), Object.entries(c.ui).filter(([k]) => !/^(aft|fore|voyage)[.:]/.test(k)),
    c.items, c.skills, c.places.map((p) => p.before?.name ?? p.name), c.thoughts, c.tracks, c.works.map(({ text, ...w }) => w)];
}
test('压舱只报数', () => {
  const said = Object.entries(c.talks).filter(([id]) => /^aft:/.test(id)).flatMap(([, t]) => Object.values(t).flatMap((n) => n.lines.filter((l) => l.who === 'ballast'))); expect(said.length).toBeGreaterThan(8);
  for (const l of said) { expect(l.zh).toMatch(/[零一二三四五六七八九十两半]/); expect(l.en).toMatch(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|half|first|once|twice)\b/i); }
});
test('动力室说破岛在走、烧的是瓶子，不说是谁装的', () => {
  const said = JSON.stringify(Object.entries(c.talks).filter(([id]) => /^aft:/.test(id)));
  expect(said).toMatch(/是一条船/); expect(said).toMatch(/is a ship/); expect(said).toMatch(/瓶子。/);
  expect(said).not.toMatch(/Alexander|船长|captain|店主是|你就是|是你装的|you filled|you are the owner/i);
});
test('不看提示也拿得到最后一瓶里的钥匙；拿走以后瓶子是空的', () => {
  const t = c.talks['aft:last']!, free = (at: string, been = new Set<string>()): Set<string> => { if (!been.has(at)) { been.add(at); for (const o of t[at]!.choices) if (o.go && !o.needs) free(o.go, been); } return been; };
  expect([...free('start')].some((n) => t[n]!.choices.some((o) => o.gives === 'fore-key' && !o.needs))).toBe(true);
  expect(hears(takeKey(fresh(), 'fore-key'), 'aft:last')).toContain('空'); expect(JSON.stringify(c.talks['aft:keeper'])).toMatch(/架子/);
});

test('一开始就说明有地下，游戏和动漫在下面', () => {
  const b = c.bottles.find((o) => o.id === 'finder')!; if (!b.draft) return; expect(b.body.zh).toMatch(/暗格[\s\S]*游戏[\s\S]*动漫/); expect(b.body.en).toMatch(/hatch[\s\S]*games[\s\S]*anime/i);
});
const GROUND = c.places.filter((p) => p.level === 'ground' && p.key).map((p) => p.id);
test('地上每间房的机器人第一次打招呼都提到脚下', () => {
  expect(GROUND).toHaveLength(4);
  for (const id of GROUND) { const keeper = c.keepers.find((k) => k.place === id)!.id, said = c.talks[`${id}:keeper`]!.start!.lines.filter((l) => l.who === keeper); expect(said.some((l) => /脚下|下面/.test(l.zh) && /\b(below|under|down)\b/i.test(l.en)), id).toBe(true); }
});
test('八间房都有钥匙、有暗格或梯子，瓶子全部等得到', () => {
  const rooms = c.places.filter((p) => p.key); expect(rooms).toHaveLength(8); expect(rooms.every((p) => p.open)).toBe(true);
  for (const p of rooms) expect(Object.keys(c.talks), p.id).toContain(`${p.id}:${p.level === 'ground' ? 'hatch' : 'ladder'}`);
  const all = { ...c.keys.reduce((q, k) => takeKey(q, k.id), seenAll), started: true, ended: true, visited: c.places.filter((p) => p.open).map((p) => p.id) };
  expect(receive(c, all).progress.bottles.length).toBe(c.bottles.length); expect(receive(c, all).fresh).toEqual(expect.arrayContaining(c.bottles.map((b) => b.id)));
});
test('目的地没有答案，出航的原因也没说', () => {
  const said = JSON.stringify(Object.entries(c.talks).filter(([id]) => /^fore:/.test(id))); expect(said).toMatch(/船长|舵/);
  expect(said).not.toMatch(/目的地是|要去的地方是|the destination is|we(’|')re going to|because (he|you) (wanted|had) to leave/i);
});
const LOG = c.talks['fore:log']!, READ = ['start', 'fuel', 'more', 'forgot', 'torn'], at = (n: string, l: 'zh' | 'en') => (LOG[n]?.lines ?? []).map((o) => o[l]).join(' ');
test('日志讲清四件事：岛是船、店主就是船长、为什么忘了、谁决定走的', () => {
  expect(Object.keys(LOG)).toEqual(expect.arrayContaining([...READ, 'last', 'after', 'pen']));
  for (const [n, zh, en] of [['start', /店主[\s\S]*船长/, /owner[\s\S]*captain/i], ['fuel', /记忆[\s\S]*三海里/, /memory[\s\S]*three (nautical )?miles/i], ['more', /要紧/, /matter/i], ['forgot', /想不起来自己叫什么/, /what I(’|')m called|my (own )?name/i]] as const) { expect(at(n, 'zh')).toMatch(zh); expect(at(n, 'en')).toMatch(en); }
  let n = 'start'; for (const next of [...READ.slice(1), 'last']) { expect(LOG[n]!.choices.map((o) => o.go), n).toContain(next); n = next; }
  expect(LOG.last!.choices.some((o) => o.page && !o.needs)).toBe(true); expect(hears({ ...fresh(), ended: true }, 'fore:log')).toBe(hears(fresh(), 'fore:log', 'last'));
});
test('最后一页之前，日志不说破“他就是你”', () => {
  for (const n of [...READ, 'last']) for (const o of LOG[n]!.lines) { expect(`${o.zh} ${o.en}`).not.toContain('Alexander'); if (o.who !== 'narr') { expect(o.zh, n).not.toContain('你'); expect(o.en, n).not.toMatch(/\byou\b|\byour/i); } }
  expect(at('after', 'zh')).toMatch(/手/);
});
test('出航的原因只出现在 torn 一处，换掉它别的台词仍说得通', () => {
  const rest = Object.entries(c.talks).filter(([id]) => /^fore:/.test(id)).flatMap(([id, t]) => Object.entries(t).filter(([n]) => id !== 'fore:log' || n !== 'torn'));
  expect(JSON.stringify(rest)).not.toMatch(/前一页|原因|为什么走|reason|page before|why (he|you|I) left/i);
});
test('起草的最后一只瓶子接着第一只写，只用给过的事实；本人改过以后随他写', () => {
  const [a, b] = ['introduction', 'rest'].map((id) => c.bottles.find((o) => o.id === id)!); expect(b!.needs).toEqual({ ended: true }); if (!a!.draft || !b!.draft) return;
  expect(a!.body.zh!.trim()).toMatch(/我是一个$/); expect(a!.body.en!.trim()).toMatch(/I am a$/); expect(b!.body.zh).toMatch(/^.*的人/); expect(b!.body.zh!.trim()).toMatch(/又回来接着写的人。$/); expect(b!.body.en).toMatch(/^person who/);
  expect(`${b!.body.zh} ${b!.body.en}`).not.toMatch(/没敢|dared|两次|two attempts/); expect(`${b!.body.zh} ${b!.body.en}`).not.toMatch(/\b(19|20)\d\d\b|大学|学校|University|St\.? Louis|WashU/i);
});
test('结局之后，登记簿写着店主的名字，岸边不再说水在往后退；之前都没有', () => {
  const p = takeKey(fresh(), 'bookshop-key'), over = { ...p, ended: true };
  expect(hears(p, 'bookshop:ledger')).not.toContain(c.me.name); expect(hears(over, 'bookshop:ledger')).toContain(c.me.name); expect(hears(over, 'bookshop:ledger')).toContain('不是很多人');
  expect(hears(p, 'shore:sea')).toContain('水在往后退'); expect(hears(over, 'shore:sea')).not.toContain('水在往后退'); expect(hears(over, 'shore:sea')).toMatch(/岛在往前走[\s\S]*不是潮水/);
});
const inside = (id: string) => JSON.stringify(Object.entries(c.talks).filter(([k]) => k.startsWith(`${id}:`)));
test('地下靠船尾的两间提到暖、颤或烧纸味，靠船头的两间没有', () => {
  const zh = /暖(?!光)|在很轻地颤|纸烧过/, en = /\bwarm\b(?! light)|trembl|burnt paper/i;
  for (const id of ['anime-room', 'composition-room']) { expect(inside(id), id).toMatch(zh); expect(inside(id), id).toMatch(en); }
  for (const id of ['contemplation', 'arcade']) { expect(inside(id), id).not.toMatch(zh); expect(inside(id), id).not.toMatch(en); }
  expect(inside('contemplation')).toMatch(/凉的/);
});
test('起草的瓶子里有三只瓶口熏黑，沙滩那句话说得到它们', () => {
  for (const id of ['lately', 'loop', 'dust']) { const b = c.bottles.find((o) => o.id === id); if (b?.draft) expect(b.soot, id).toBe(true); }
  expect(hears(fresh(), 'shore:bottles')).toMatch(/瓶口[^"]*黑/); expect(c.ui.soot!.zh).toContain('熏黑');
});
test('梯子的话，从哪边进来都说得通', () => { for (const [id, t] of Object.entries(c.talks)) if (id.endsWith(':ladder')) expect(JSON.stringify(t), id).not.toMatch(/你刚|you(’|')ve just/i); });
test('图片和曲子的文件名，大小写和磁盘上的一模一样', () => {                       // Windows doesn't mind; the server does
  const there = (kind: string) => readdirSync(`public/${kind}`), low = (list: string[]) => list.map((s) => s.toLowerCase());
  const used = { covers: c.works.map((w) => w.image), shelves: Object.values(c.shelves).flat().map((o) => o.image), bottles: [...c.bottles, ...c.thoughts].map((b) => b.image), songs: c.tracks.map((o) => o.file) };
  for (const [kind, names] of Object.entries(used)) for (const n of names) if (n && low(there(kind)).includes(n.toLowerCase())) expect(there(kind), kind).toContain(n);
});
test('到过结局以后，还能从第一页再读一遍，一直读到最后一页', () => {
  const over = { ...fresh(), ended: true }, again = LOG.last!.choices.find((o) => o.needs?.ended && o.go !== 'after')!; let n = enter(c, over, 'fore:log', again.go).node;
  expect(LOG[n]!.lines).toEqual(LOG.start!.lines); const been = [n]; while (n !== 'last' && been.length < 9) { n = enter(c, over, 'fore:log', LOG[n]!.choices.find((o) => o.go)!.go).node; been.push(n); }
  expect(been.slice(1)).toEqual([...READ.slice(1), 'last']); expect(LOG.last!.choices.filter((o) => !o.needs).some((o) => o.go === again.go)).toBe(false);
});
test('没听过的话，不说成说过', () => {                                              // these two can be the first thing anyone hears on the subject
  for (const t of ['fore:arrive', 'aft:furnace']) expect(JSON.stringify(c.talks[t]), t).not.toMatch(/我说过|我在走廊里|I did say|in the corridor/);
});

test('下层的房间在地图上正对着它上面的那栋', () => {
  const below = c.places.filter((p) => p.over); expect(below).toHaveLength(4);
  for (const p of below) expect(p.map, p.id).toEqual(c.places.find((o) => o.id === p.over)!.map);
});
test('从地上的房间出门，回到岸边', () => {
  for (const p of c.places.filter((o) => o.level === 'ground' && o.id !== 'shore')) {
    const out = Object.values(c.talks[`${p.id}:door`]!).flatMap((n) => n.choices ?? []);
    expect(out.some((o) => o.enter === 'shore'), p.id).toBe(true); expect(out.some((o) => o.map), p.id).toBe(false);
  }
});
test('靠岸自己的文字不提这座岛是什么', () => {
  const own = JSON.stringify(c.copy); expect(own.length).toBeGreaterThan(100);
  expect(own).not.toMatch(/船|航行|动力室|钥匙|\bship|\bsail|\bboat|captain|engine room|\bkeys?\b/i);
});
