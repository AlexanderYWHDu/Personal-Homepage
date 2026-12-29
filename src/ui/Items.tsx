import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import type { Text } from '../content/types.ts';
import type { Game } from '../game.ts';
import { goneBelow, itemsHeld } from '../state/progress.ts';
import { KeyShape, Model, ThingShape } from './Model.tsx';
import { say } from './names.ts';
import { Panel } from './Panel.tsx';

/** One slot for every room with a key, those below only once there has been a below, the empty ones showing how many keys are still out there; then the things remembered. */
export function Items({ game }: { game: Game }) {
  const { content: c } = game, progress = game.progress.value;
  const lang = game.lang.value, t = (key: string) => say(c, key, lang);
  const deep = goneBelow(c, progress);
  const slots = c.places.filter((p) => p.key && (p.level === 'ground' || deep)).map((p) => c.keys.find((k) => k.place === p.id && progress.keys.includes(k.id)));
  /** Keys that belong to no room get a place of their own, once they are held. */
  const odd = progress.keys.map((id) => c.keys.find((k) => k.id === id)!).filter((k) => !c.places.some((p) => p.key === k.id));
  const things = itemsHeld(c, progress), latest = progress.keys.at(-1);
  const all = [...slots.filter((k) => k !== undefined), ...odd, ...things];
  const [asked, pick] = useState<string | null>(game.chosen.value);
  const picked = all.find((o) => o.id === asked) ?? all.find((o) => o.id === latest) ?? all[0];
  const more = slots.includes(undefined);                                             // still one to be found
  const held = (o: { id: string; name: Text }, outline: JSX.Element) => (
    <button type="button" aria-pressed={picked?.id === o.id} onClick={() => pick(o.id)}><Model id={o.id} painted={progress.paint} live={picked?.id === o.id} outline={outline} /><span>{o.name[lang]}</span></button>
  );
  return (
    <Panel game={game} testid="items" title={t('items')}>
      <h3>{t('keys')}</h3>
      <ul class="slots">
        {slots.map((k, i) => (
          <li key={i} data-testid="key-slot">{k ? held(k, <KeyShape />) : <span class="empty"><KeyShape /><span class="hush">{t('keySlot')}</span></span>}</li>
        ))}
        {odd.map((k) => <li key={k.id} data-testid="key-slot">{held(k, <KeyShape />)}</li>)}
      </ul>
      {things.length > 0 && <>
        <h3>{t('things')}</h3>
        <ul class="slots">{things.map((o) => <li key={o.id} data-testid="thing">{held(o, <ThingShape />)}</li>)}</ul>
      </>}
      {picked && <p class="memory" aria-live="polite">{picked.memory[lang]}</p>}
      {more && <p class="hint">{t('itemsHint')}</p>}
    </Panel>
  );
}
