import { useState } from 'preact/hooks';
import type { Game } from '../game.ts';
import { say } from './names.ts';
import { Panel } from './Panel.tsx';

/** One slot for every room with a door. Empty ones show how many keys are still out there. */
export function Items({ game }: { game: Game }) {
  const { content: c } = game;
  const lang = game.lang.value, held = game.progress.value.keys, t = (key: string) => say(c, key, lang);
  const [picked, pick] = useState<string | null>(null);
  const slots = c.places.filter((p) => p.id !== 'shore').map((p) => c.keys.find((k) => k.place === p.id && held.includes(k.id)));
  const key = c.keys.find((k) => k.id === picked);
  return (
    <Panel game={game} testid="items" title={t('items')}>
      <h3>{t('keys')}</h3>
      <ul class="slots">
        {slots.map((k, i) => (
          <li key={i} data-testid="key-slot">
            {k
              ? <button type="button" aria-pressed={picked === k.id} onClick={() => pick(picked === k.id ? null : k.id)}><KeyShape /><span>{k.name[lang]}</span></button>
              : <span class="empty"><KeyShape /><span class="hush">{t('keySlot')}</span></span>}
          </li>
        ))}
      </ul>
      <p class="memory" aria-live="polite">{key ? key.memory[lang] : slots.some((k) => !k) ? t('itemsHint') : ''}</p>
    </Panel>
  );
}

const KeyShape = () => (
  <svg viewBox="0 0 24 60" aria-hidden="true">
    <circle cx="12" cy="13" r="9.5" /><circle cx="12" cy="13" r="5.5" /><circle cx="12" cy="13" r="1.8" />
    <path d="M12 22.5V56M12 45h7M12 53h6" />
  </svg>
);
