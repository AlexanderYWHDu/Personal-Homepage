/** Which kind an address asks for; none of them, and it is all of them. */
export const chosen = (kinds: string[], hash: string): string => kinds.find((k) => k && hash === `#${k}`) ?? '';

/** Shows only one kind of writing, and keeps the address on it. */
export function startFilter(root: HTMLElement): void {
  const links = [...root.querySelectorAll<HTMLAnchorElement>('[data-kinds] a')];
  if (!links.length) return;
  const kinds = links.map((a) => a.dataset.kind!), rows = [...root.querySelectorAll<HTMLElement>('[data-kind-of]')];
  const show = (kind: string) => {
    for (const r of rows) r.hidden = !!kind && r.dataset.kindOf !== kind;
    for (const a of links) { if (a.dataset.kind === kind) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
    for (const a of document.querySelectorAll<HTMLAnchorElement>('[data-other]')) a.hash = kind;
  };
  for (const a of links) a.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); const kind = a.dataset.kind!; history.replaceState(history.state, '', kind ? `#${kind}` : location.pathname + location.search); show(kind);
  });
  addEventListener('hashchange', () => { if (!location.hash || chosen(kinds, location.hash)) show(chosen(kinds, location.hash)); });
  show(chosen(kinds, location.hash));
}
