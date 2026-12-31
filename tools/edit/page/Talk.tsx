import { alike, json, mapOf, plant, seqOf, valueOf, type Graph, type Json } from '../graph.ts';
import { homes, passages, talkId, type Home, type Passage } from '../talks.ts';
import { effectText, needsText, nameOf, type Files } from '../words.ts';
import { cellAt, firstBox, focusSoon, now, Pair, Tools } from './Field.tsx';
import type { State } from './state.ts';

const STATS = [['mind', '智力'], ['spirit', '精神'], ['body', '体格'], ['hands', '身手']] as const;
const zhOf = (g: Graph, id: string | undefined) => String(valueOf(g, mapOf(g, id).zh) ?? '');
const same = (a: Home[], b: Home[]) => a.length === b.length && a.every((x) => b.some((y) => x.talk === y.talk && x.node === y.node));

/** Who can say something: the narrator, the visitor, the keepers with the one of this room first, and the voices. */
function Speakers({ files, value, room, label, onPick }: { files: Files; value: string; room: string; label: string; onPick(v: string): void }) {
  const k = files['keepers.yaml'], v = files['skills.yaml'], str = (g: Graph, id: string, key: string) => String(valueOf(g, mapOf(g, id)[key]) ?? '');
  const keepers = [...(k ? seqOf(k, k.root) : [])].sort((a, b) => Number(str(k!, b, 'place') === room) - Number(str(k!, a, 'place') === room));
  return <select aria-label={label} value={value} onChange={(e) => onPick(e.currentTarget.value)}>
    <option value="narr">旁白</option><option value="you">你</option>
    <optgroup label="机器人">{keepers.map((id) => <option key={id} value={str(k!, id, 'id')}>{zhOf(k!, mapOf(k!, id).name)}</option>)}</optgroup>
    {STATS.map(([stat, name]) => <optgroup key={stat} label={name}>{(v ? seqOf(v, v.root) : []).filter((id) => str(v!, id, 'stat') === stat).map((id) => <option key={id} value={str(v!, id, 'id')}>{zhOf(v!, mapOf(v!, id).name)}</option>)}</optgroup>)}
  </select>;
}

const NEW = '+', END = '';
const passageId = (name: string) => `passage-${name}`;

export function Talk({ s, files, file, root, under, onPlay }: { s: State; files: Files; file: string; root: string; /** the level of the heading it stands under */ under: 1 | 2; onPlay(node: string): void }) {
  const g = now(s, file), talk = mapOf(g, g.root)[root], list = passages(files, file, root), used = homes(g, file), room = talkId(files, file, root).split(':')[0]!;
  const titleOf = (name: string) => list.find((p) => p.name === name)?.title ?? '一段已经没有的话';
  const nodes = mapOf(g, talk), Top = under === 1 ? 'h2' as const : 'h3' as const, Sub = under === 1 ? 'h3' as const : 'h4' as const;
  /** A passage told apart by how it begins. */
  const firstOf = (name: string) => { const auto = list.find((p) => p.name === name)?.generated as { lines: { zh: string }[] } | undefined, zh = auto ? auto.lines[0]!.zh : zhOf(g, seqOf(g, mapOf(g, nodes[name]).lines)[0]); return zh ? `“${zh.length > 22 ? `${zh.slice(0, 22)}…` : zh}”那段` : '还没写的那段'; };
  const begin = () => { const start = list.find((p) => p.name === 'start')!.generated!; s.put(file, g.root, root, { start }); focusSoon(`#${passageId('start')} textarea`); };
  const goto = (name: string) => focusSoon(`#${CSS.escape(passageId(name))}`);

  /** Ways to say goodbye that others in this conversation already have, and one for when there is none. */
  const byes = (x: Graph, from: string[], but?: string): Json[] => [...from.flatMap((n) => seqOf(x, mapOf(x, n).choices)).filter((c) => c !== but && Object.keys(mapOf(x, c)).sort().join() === 'en,end,zh' && zhOf(x, c).trim()).map((c) => json(x, c)), { zh: '先这样。', en: 'That’s all for now.', end: true }];
  /** Leads a choice somewhere else; to a passage made on the spot if asked for. */
  const lead = (shared: string, to: string, p: Passage, i: number) => {
    let name = to;
    const list = mapOf(g, p.id).choices!, own = (used[shared] ?? []).length < 2 || same(used[shared]!, used[list] ?? []), old = String(valueOf(g, mapOf(g, shared).go) ?? END), before = s.files.value[file]!.base;
    s.edit(file, (x) => {
      // Others say the same without meaning to go there: from here on this one is a choice of its own
      const choice = own ? shared : plant(x, json(x, shared), s.name);
      if (!own) { const seq = [...seqOf(x, list)]; seq[i] = choice; x.nodes[list] = { seq }; }
      const { go: _, end: __, ...rest } = mapOf(x, choice), map = { ...rest };
      if (to === NEW) {
        for (let i = 1; name === NEW || nodes[name]; i++) name = `more-${i}`;
        const spoken = Object.values(nodes).flatMap((n) => seqOf(x, mapOf(x, n).lines)).map((l) => String(valueOf(x, mapOf(x, l).who))), keepers = files['keepers.yaml'], who = spoken.find((w) => w !== 'you' && keepers && seqOf(keepers, keepers.root).some((k) => valueOf(keepers, mapOf(keepers, k).id) === w)) ?? 'narr';
        const bye = byes(x, Object.values(nodes), choice)[0]!;
        const t = x.nodes[talk!] as { map: Record<string, string> };
        x.nodes[talk!] = { ...t, map: { ...t.map, [name]: plant(x, { lines: [{ who, zh: '', en: '' }], choices: [bye] }, s.name) } };
      }
      map[name === END ? 'end' : 'go'] = plant(x, name === END ? true : name, s.name);
      x.nodes[choice] = { ...x.nodes[choice]!, map } as Graph['nodes'][string];
      // A passage begun by mistake goes again, as long as nobody has written in it
      const t = x.nodes[talk!] as { map: Record<string, string> }, was = t.map[old], all = Object.values(t.map);
      const said = was ? seqOf(x, mapOf(x, was).choices).map((c) => json(x, c)) : [], asMade = said.length === 1 && byes(x, all.filter((n) => n !== was)).some((b) => alike(b, said[0]));
      if (was && old !== name && !before.nodes[was] && asMade && !seqOf(x, mapOf(x, was).lines).some((l) => zhOf(x, l).trim() || String(valueOf(x, mapOf(x, l).en) ?? '').trim()) && !all.some((n) => [...seqOf(x, mapOf(x, n).choices), ...seqOf(x, mapOf(x, n).instead)].some((c) => valueOf(x, mapOf(x, c).go) === old))) { const { [old]: gone, ...left } = t.map; x.nodes[talk!] = { ...t, map: left }; }
    });
    if (!own) s.message.value = { text: '只改了这一段的去处，别处同样的选项没有动' };
    if (to === NEW) focusSoon(`#${CSS.escape(passageId(name))} textarea`);
  };
  const drop = (name: string) => { s.step(file, '删掉了一段', (x) => { const t = x.nodes[talk!] as { map: Record<string, string> }, { [name]: gone, ...left } = t.map; x.nodes[talk!] = { ...t, map: left }; }); focusSoon('.message button'); };
  const add = (part: string, list_: string, value: Json) => { s.insert(file, list_, seqOf(g, list_).length, value); const x = now(s, file); focusSoon(`#${CSS.escape(passageId(part))} ${cellAt(file, firstBox(x, seqOf(x, list_).at(-1)!))}`); };

  function Shared({ id, list: of, name, what }: { id: string; list?: string; name: string; what: string }) {
    const h = used[id] ?? [], whole = of !== undefined ? used[of] ?? [] : undefined;
    if (h.length < 2 || (whole && same(h, whole))) return null;
    return <span class="tag shared" title={h.filter((o) => o.node !== name || o.talk !== root).map((o) => (o.talk === root ? titleOf(o.node) : '别的对话')).join('；')}>{h.length} 处共用，{what}都会变</span>;
  }
  function Whole({ id, name, what }: { id: string; name: string; what: string }) {
    const others = (used[id] ?? []).filter((o) => o.node !== name || o.talk !== root);
    return others.length ? <p class="hint whole">这一组{what}和“{others.map((o) => (o.talk === root ? titleOf(o.node) : '别的对话里的一段')).join('”“')}”共用：在这里改什么，两边都会变。</p> : null;
  }

  const Part = ({ p }: { p: Passage }) => {
    const n = mapOf(g, p.id), lines = seqOf(g, n.lines), choices = seqOf(g, n.choices), title = p.name === 'start' ? '开头' : p.title;
    const more = p.ways.filter((w) => w.from).filter((w, i, all) => all.findIndex((o) => o.from === w.from) === i);
    return <section class="passage" id={passageId(p.name)} tabIndex={-1} aria-label={title}>
      <header><Top class="top">{title}</Top>{!p.generated && <button type="button" onClick={() => onPlay(p.name)} aria-label={`从这里演：${title}`}>从这里演</button>}</header>
      {more.length > 0 && <p class="ways">来自：{more.map((w) => <button key={w.from} type="button" class="link" onClick={() => goto(w.from)}>{titleOf(w.from)}</button>)}</p>}
      {p.lost && <p class="warn">没有任何选项接到这一段，玩的人看不到它。给它接上一个选项{s.files.value[file]!.base.nodes[p.id!] ? '，或者留言让 Claude 删掉。' : <>，或者<button type="button" class="link" onClick={() => drop(p.name)}>删掉这一段</button>。</>}</p>}
      {seqOf(g, n.instead).map((o) => { const m = mapOf(g, o); return <p class="when" key={o}>{needsText(json(g, m.needs!), files)}，这里改说<button type="button" class="link" onClick={() => goto(String(valueOf(g, m.go)))}>{firstOf(String(valueOf(g, m.go)))}</button>。</p>; })}
      <Whole id={n.lines!} name={p.name} what="话" />
      <div class="lines" role="group" aria-label="说的话">{lines.map((l, i) => { const m = mapOf(g, l), who = String(valueOf(g, m.who)); return <div class="line" key={i}>
        <Speakers files={files} value={who} room={room} label={`第 ${i + 1} 句，谁说`} onPick={(v) => s.set(file, m.who!, v)} />
        <Pair s={s} file={file} id={l} label={`第 ${i + 1} 句`} />
        <Tools s={s} file={file} list={n.lines!} index={i} count={lines.length} what="句" {...(lines.length === 1 ? { keep: '至少要留一句' } : {})} />
        <Shared id={l} list={n.lines!} name={p.name} what="改字、换人说" />
      </div>; })}
        <button type="button" class="add" onClick={() => add(p.name, n.lines!, { who: lines.length ? String(valueOf(g, mapOf(g, lines.at(-1)!).who)) : 'narr', zh: '', en: '' })}>＋ 加一句</button></div>
      <Sub class="name">你可以回答</Sub>
      <Whole id={n.choices!} name={p.name} what="选项" />
      <div class="choices" role="group" aria-label="回答的选项">{choices.map((c, i) => {
        const m = mapOf(g, c), v = json(g, c), effect = effectText(v, files), needs = m.needs ? needsText(json(g, m.needs), files) : '', to = String(valueOf(g, m.go) ?? END), far = (used[c] ?? []).some((o) => o.talk !== root), always = choices.filter((x) => !mapOf(g, x).needs);
        const keep = effect ? '它有别的作用，不能在这里删。想删就留言' : always.length === 1 && always[0] === c ? '至少要留一个随时都能选的' : undefined;
        return <div class="line choice" key={i}>
          <span class="number">选项 {i + 1}</span>
          <Pair s={s} file={file} id={c} label={`第 ${i + 1} 个选项`} />
          <Tools s={s} file={file} list={n.choices!} index={i} count={choices.length} what="个选项" {...(keep ? { keep } : {})} />
          <span class="to">{effect ? <span class="tag effect">{effect}</span> : far ? <span class="tag" title="别的对话也在用这个选项，去处不能在这里改">{to === END ? '结束' : `接到${firstOf(to)}`}</span>
            : <label>接到 <select aria-label={`第 ${i + 1} 个选项，接到`} value={to} onChange={(e) => lead(c, e.currentTarget.value, p, i)}><option value={END}>结束</option>{list.map((o) => <option key={o.name} value={o.name}>{o.name === 'start' ? '开头，' : ''}{firstOf(o.name)}</option>)}<option value={NEW}>＋ 新写一段</option></select></label>}</span>
          {needs && <span class="tag cond">{needs}才有</span>}
          <Shared id={c} list={n.choices!} name={p.name} what="改字" />
        </div>; })}
        <button type="button" class="add" onClick={() => add(p.name, n.choices!, { zh: '', en: '', end: true })}>＋ 加一个选项</button></div>
    </section>;
  };
  const Made = ({ p }: { p: Passage }) => {
    const v = p.generated as { lines: { zh: string; en: string }[]; choices: { zh: string }[] };
    return <section class="passage made" id={passageId(p.name)} tabIndex={-1} aria-label={p.title}>
      <header><Top class="top">{p.title}</Top></header>
      <p class="hint">这一段是网站自己写的，内容来自{p.name === 'abstract' ? '“摘要”' : '“一句介绍”'}，改那边这里就跟着变。</p>
      {v.lines.map((l, i) => <p key={i} class="said">{l.zh}<br /><span lang="en">{l.en}</span></p>)}
      <p class="hint">选项：{v.choices.map((c) => c.zh).join('　')}</p>
      {p.name === 'start' && <button type="button" class="add" onClick={begin}>开始写对话</button>}
    </section>;
  };
  // Called, not mounted: a component made anew on every keystroke would lose the cursor
  return <div class="talk">{list.map((p) => <div key={p.name}>{p.generated ? Made({ p }) : Part({ p })}</div>)}</div>;
}
export { nameOf };
