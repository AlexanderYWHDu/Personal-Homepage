import { useState } from 'preact/hooks';
import type { Skill, Stat } from '../content/types.ts';
import type { Game } from '../game.ts';
import { say } from './names.ts';
import { Panel } from './Panel.tsx';

const STATS: Stat[] = ['mind', 'spirit', 'body', 'hands'], MOST = 5;

/** The four sides of whoever this is, and the six voices on each. */
export function Character({ game }: { game: Game }) {
  const { content: c } = game, lang = game.lang.value;
  const [open, setOpen] = useState<string | null>(null);
  const row = (s: Skill) => (
    <li key={s.id}>
      <button type="button" data-testid="skill" aria-expanded={open === s.id} aria-label={`${s.name[lang]}${lang === 'zh' ? '，' : ', '}${s.value} / ${MOST}`} onClick={() => setOpen(open === s.id ? null : s.id)}>
        <span>{s.name[lang]}</span>
        <span class="dots" aria-hidden="true">{Array.from({ length: MOST }, (_, i) => <i key={i} class={i < s.value ? 'on' : ''} />)}</span>
      </button>
      {open === s.id && <div class="says"><p>{s.intro[lang]}</p><p>{s.cares[lang]}</p></div>}
    </li>
  );
  return (
    <Panel game={game} testid="character" title={say(c, 'character', lang)} wide>
      <div class="stats">
        {STATS.map((stat) => (
          <section key={stat} class={stat}>
            <h3>{say(c, stat, lang)} <b>{c.stats[stat]}</b></h3>
            <ul>{c.skills.filter((s) => s.stat === stat).map(row)}</ul>
          </section>
        ))}
      </div>
    </Panel>
  );
}
