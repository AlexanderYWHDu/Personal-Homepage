import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Game } from '../game.ts';
import { unread } from '../state/bottles.ts';
import { ashoreFrom } from './ashore.ts';
import { say } from './names.ts';

/** Where else to go and what to switch. In a narrow frame it folds behind one button. */
export function Menu({ game }: { game: Game }) {
  const lang = game.lang.value, p = game.progress.value, screen = game.screen.value;
  const [open, setOpen] = useState(false), root = useRef<HTMLDivElement>(null);
  const t = (key: string) => say(game.content, key, lang);
  const waiting = unread(p), comma = lang === 'zh' ? '，' : ', ';
  /** What a button is called while there are bottles nobody has opened. */
  const called = (name: string, rest: string) => (waiting ? `${t(name)}${comma}${t(rest).replace('{n}', String(waiting))}` : undefined);

  useLayoutEffect(() => {                                        // listening at once: the next key may come before the next frame
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current!.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !game.panel.value) { setOpen(false); root.current!.querySelector('button')!.focus(); } };
    addEventListener('pointerdown', away); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', esc); };
  }, [open]);

  const other = <button type="button" data-testid="lang" onClick={() => game.setLang(lang === 'zh' ? 'en' : 'zh')}>{t('otherLang')}</button>;
  if (screen === 'intro') return <div class="tools"><button type="button" onClick={() => game.skipIntro()}>{t('skip')}</button>{other}</div>;
  return (
    <div class={`tools folds${open ? ' open' : ''}`} ref={root}>
      <button type="button" class="fold" aria-expanded={open} aria-label={called('menu', 'menuUnread')} onClick={() => setOpen(!open)}>{t('menu')}{waiting > 0 && <i class="dot" />}</button>
      <div class="items">
        {screen === 'place' && <button type="button" onClick={() => game.openMap()}>{t('map')}</button>}
        <button type="button" onClick={() => { game.panel.value = 'character'; }}>{t('character')}</button>
        <button type="button" onClick={() => { game.panel.value = 'items'; }}>{t('items')}</button>
        <button type="button" aria-label={called('bottles', 'bottlesUnread')} onClick={() => game.openBottles()}>{t('bottles')}{waiting > 0 && <b class="count">{waiting}</b>}</button>
        <a href={ashoreFrom(game)} target="_blank" rel="noopener">{t('ashore')}</a>
        <button type="button" onClick={() => { game.panel.value = 'contact'; }}>{t('contact')}</button>
        <button type="button" onClick={() => game.toggle('sound')}>{t(p.sound ? 'soundOn' : 'soundOff')}</button>
        {screen === 'place' && <button type="button" onClick={() => game.toggle('paint')}>{t(p.paint ? 'paintOn' : 'paintOff')}</button>}
        {other}
      </div>
    </div>
  );
}
