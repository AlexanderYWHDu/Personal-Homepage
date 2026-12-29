/** Two screens in one page: the list to choose from, and the game that was chosen. Has to be started before the picker, which then finds the focus where it is expected. */
export function startArcade(main: HTMLElement): { open(): void } | undefined {
  const backs = [...main.querySelectorAll<HTMLElement>('[data-back]')], picker = main.querySelector<HTMLElement>('[data-picker]');
  if (!backs.length || !picker) return undefined;
  const inside = () => main.classList.contains('inside'), chosen = () => picker.querySelector<HTMLElement>('[aria-current]')!;
  const title = () => main.querySelector<HTMLElement>('[data-work].on h2')!, next = () => main.querySelector<HTMLElement>('[data-work].on [data-next]:not([hidden])');
  const close = () => {
    main.classList.remove('inside'); history.replaceState(history.state, '', location.pathname + location.search);
    document.querySelectorAll<HTMLAnchorElement>('[data-other]').forEach((a) => { a.hash = ''; }); chosen().focus();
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
  return { open() { const held = picker.contains(document.activeElement); main.classList.add('inside'); if (held) title().focus({ preventScroll: true }); } };
}
