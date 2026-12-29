/** A row of tabs, each with the id of what it shows. Returns a way to bring up the one that holds a given element. */
export function startTabs(root: HTMLElement): (inside: Element | null) => void {
  const tabs = [...root.querySelectorAll<HTMLElement>('[role=tab]')], panel = (t: HTMLElement) => document.getElementById(t.getAttribute('aria-controls')!)!;
  const open = (to: HTMLElement) => tabs.forEach((t) => { const on = t === to; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; panel(t).hidden = !on; });
  tabs.forEach((t, i) => {
    panel(t).setAttribute('role', 'tabpanel'); panel(t).setAttribute('aria-labelledby', t.id);
    t.addEventListener('click', () => open(t));
    t.addEventListener('keydown', (e) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined || !tabs[to]) return;
      e.preventDefault(); open(tabs[to]!); tabs[to]!.focus();
    });
  });
  if (tabs[0]) open(tabs[0]);
  return (inside) => { const t = tabs.find((o) => inside && panel(o).contains(inside)); if (t) open(t); };
}
