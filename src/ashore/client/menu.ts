/** The folded menu closes on Escape, on a click outside or on one of its links, which may lead further down the same page, and when it is left. */
export function startMenu(menu: HTMLDetailsElement | null): void {
  if (!menu) return;
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { e.preventDefault(); menu.open = false; menu.querySelector('summary')!.focus(); } });
  addEventListener('click', (e) => { const at = e.target as Element; if (!menu.contains(at) || at.closest('a')) menu.open = false; });
  menu.addEventListener('focusout', (e) => { if (e.relatedTarget && !menu.contains(e.relatedTarget as Node)) menu.open = false; });
}
