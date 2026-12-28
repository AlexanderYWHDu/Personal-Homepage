import { useState } from 'preact/hooks';
import type { Game } from '../game.ts';
import { isLit } from '../state/progress.ts';
import { KeyModel, KeyShape } from './KeyModel.tsx';
import { say } from './names.ts';
import { Panel } from './Panel.tsx';

/** One slot for every room with a door. Empty ones show how many keys are still out there. */
export function Items({ game }: { game: Game }) {
  const { content: c } = game;
  const lang = game.lang.value, held = game.progress.value.keys, t = (key: string) => say(c, key, lang);
  const [picked, pick] = useState<string | undefined>(held.at(-1));
  const slots = c.places.filter((p) => p.id !== 'shore').map((p) => c.keys.find((k) => k.place === p.id && held.includes(k.id)));
  const key = c.keys.find((k) => k.id === picked);
  const more = c.places.some((p) => p.open && p.key && !isLit(c, game.progress.value, p.id));   // still one to be found
  return (
    <Panel game={game} testid="items" title={t('items')}>
      <h3>{t('keys')}</h3>
      <ul class="slots">
        {slots.map((k, i) => (
          <li key={i} data-testid="key-slot">
            {k
              ? <button type="button" aria-pressed={picked === k.id} onClick={() => pick(k.id)}><KeyModel id={k.id} painted={game.progress.value.paint} live={picked === k.id} /><span>{k.name[lang]}</span></button>
              : <span class="empty"><KeyShape /><span class="hush">{t('keySlot')}</span></span>}
          </li>
        ))}
      </ul>
      {key && <p class="memory" aria-live="polite">{key.memory[lang]}</p>}
      {slots.some((k) => !k) && <p class="hint">{t(more ? 'itemsHint' : 'itemsWait')}</p>}
    </Panel>
  );
}
