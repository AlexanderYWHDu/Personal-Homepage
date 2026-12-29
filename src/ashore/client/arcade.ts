/** Two screens in one page: the list to choose from, and the game that was chosen. Has to be started before the picker, which then finds the focus where it is expected. */
export function startArcade(main: HTMLElement): { open(): void; leave(): void } | undefined {
  const backs = [...main.querySelectorAll<HTMLElement>('[data-back]')], picker = main.querySelector<HTMLElement>('[data-picker]');
  if (!backs.length || !picker) return undefined;
  const inside = () => main.classList.contains('inside'), chosen = () => picker.querySelector<HTMLElement>('[aria-current]')!;
  const title = () => main.querySelector<HTMLElement>('[data-work].on h2')!, next = () => main.querySelector<HTMLElement>('[data-work].on [data-next]:not([hidden])');
  const leave = () => { if (inside()) { main.classList.remove('inside'); chosen().focus(); } };
  /** Back to where it was opened from; whoever came by a link to the game itself has no such place yet. */
  const close = () => {
    leave(); document.querySelectorAll<HTMLAnchorElement>('[data-other]').forEach((a) => { a.hash = ''; });
    if (history.state?.opened) history.back(); else history.replaceState(null, '', location.pathname + location.search);
  };
  for (const b of backs) { b.hidden = false; b.addEventListener('click', close); }
  addEventListener('keydown', (e) => {
    const at = document.activeElement;
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (inside()) {
      if (e.key === 'Escape') close();
      else if ((e.key === 'Enter' || e.key === ' ') && (at === title() || at === document.body) && next()) { e.preventDefault(); if (!e.repeat) next()!.click(); }
    } else if (at === document.body) {                                  // as on a real one: no need to click first
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') chosen().focus();
      else if (e.key === 'Enter') { e.preventDefault(); chosen().click(); }
    }
  });
  return { open() { const held = picker.contains(document.activeElement); main.classList.add('inside'); if (held) title().focus({ preventScroll: true }); }, leave };
}
