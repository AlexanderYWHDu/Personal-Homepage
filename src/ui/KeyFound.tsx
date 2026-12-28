import type { Game } from '../game.ts';
import { KeyModel } from './KeyModel.tsx';
import { say } from './names.ts';
import { Panel } from './Panel.tsx';

/** Shown the moment a key changes hands: what it is, and where it went. */
export function KeyFound({ game }: { game: Game }) {
  const lang = game.lang.value, t = (key: string) => say(game.content, key, lang);
  const key = game.content.keys.find((k) => k.id === game.newKey.value);
  if (!key) return null;
  return (
    <Panel game={game} testid="key" title={t('keyFound')} bare>
      <div class="found">
        <KeyModel id={key.id} painted={game.progress.value.paint} />
        <div>
          <strong>{key.name[lang]}</strong>
          <p>{t('keyStored')}</p>
          <div class="answers">
            <button type="button" onClick={() => { game.panel.value = 'items'; }}>{t('openItems')}</button>
            <button type="button" onClick={() => { game.panel.value = null; }}>{t('putAway')}</button>
          </div>
        </div>
      </div>
    </Panel>
  );
}
