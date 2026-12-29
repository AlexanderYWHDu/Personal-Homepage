/** Which one an address ends in; the first if it names none of them. */
export function pick(ids: string[], hash: string): string | undefined {
  let id = '';
  try { id = decodeURIComponent(hash.replace(/^#/, '')); } catch { /* not an address anybody meant */ }
  return ids.includes(id) ? id : ids[0];
}

const STEPS: Record<string, (i: number, n: number) => number> = {
  ArrowRight: (i) => i + 1, ArrowDown: (i) => i + 1, ArrowLeft: (i) => i - 1, ArrowUp: (i) => i - 1, Home: () => 0, End: (_, n) => n - 1,
};
export const step = (ids: string[], now: string, key: string): string => {
  const to = STEPS[key]?.(ids.indexOf(now), ids.length);
  return to === undefined ? now : ids[Math.min(Math.max(to, 0), ids.length - 1)] ?? now;
};

export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Shows one thing at a time, and keeps the address on it. `onChange` hears about every change, the first one included.
 * With `onOpen`, choosing and opening are two steps: the arrows only choose, and the address follows what is opened, by a click, Enter or a link that names it.
 * What is opened then takes the place of the list, so the way back is the browser’s own, and `onOpen` hears null when it leads to the list again.
 */
export function startPicker(root: HTMLElement, onChange: (id: string) => void = () => {}, onOpen?: (id: string | null) => void): void {
  const picker = root.querySelector<HTMLElement>('[data-picker]');
  if (!picker) return;
  const works = [...root.querySelectorAll<HTMLElement>('[data-work]')], links = [...picker.querySelectorAll<HTMLAnchorElement>('[data-pick]')], ids = links.map((a) => a.dataset.pick!);
  const others = [...document.querySelectorAll<HTMLAnchorElement>('[data-other]')], work = (id: string) => works.find((w) => w.dataset.work === id)!;
  let now = '';

  const show = (id: string) => {
    if (id === now) return;
    now = id;
    for (const w of works) w.classList.toggle('on', w.dataset.work === id);
    for (const a of links) { if (a.dataset.pick === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
    onChange(id); bring();
  };
  /** A long list scrolls by itself, and the page stays where it is. */
  const bring = () => {
    const a = links.find((o) => o.dataset.pick === now)!;
    for (let box = a.parentElement; box && box !== root; box = box.parentElement) {
      if (box.scrollHeight <= box.clientHeight) continue;
      const is = a.getBoundingClientRect(), room = box.getBoundingClientRect();
      if (is.top < room.top) box.scrollTop -= room.top - is.top + 12; else if (is.bottom > room.bottom) box.scrollTop += is.bottom - room.bottom + 12;
    }
  };
  const address = (id: string) => {
    if (onOpen) { history.replaceState({ list: true }, ''); history.pushState({ opened: true }, '', `#${id}`); } else history.replaceState(history.state, '', `#${id}`);
    others.forEach((a) => { a.hash = id; });
  };
  /** On a narrow screen what was picked lies below what it was picked from. */
  const reveal = () => {
    const box = work(now).getBoundingClientRect(), head = work(now).querySelector('h2')!.getBoundingClientRect();
    if (head.top < 0 || head.bottom > innerHeight) scrollTo({ top: scrollY + Math.min(box.top, head.top) - 12, behavior: calm() ? 'auto' : 'smooth' });
  };

  picker.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('[data-pick]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); show(a.dataset.pick!); onOpen?.(now); address(now); reveal();
    if (e.detail === 0) work(now).querySelector<HTMLElement>('h2')!.focus({ preventScroll: true });        // by keyboard: go where the link leads
  });
  addEventListener('keydown', (e) => {
    const at = document.activeElement!.closest<HTMLElement>('[data-pick]'), inside = picker.contains(at), idle = !onOpen && document.activeElement === document.body && /^Arrow(Left|Right)$/.test(e.key);
    if (!(e.key in STEPS) || e.ctrlKey || e.metaKey || e.altKey || !(idle || inside)) return;
    e.preventDefault(); show(step(ids, inside ? at!.dataset.pick! : now, e.key)); if (!onOpen) address(now);
    if (inside) links.find((a) => a.dataset.pick === now)?.focus();
  });
  const named = () => pick(['', ...ids], location.hash)!;
  const follow = () => {
    if (onOpen) { const id = history.state?.list ? '' : named(); show(id || now || ids[0]!); others.forEach((a) => { a.hash = id; }); onOpen(id || null); if (id) reveal(); return; }
    show(pick(ids, location.hash)!); others.forEach((a) => { a.hash = location.hash ? now : ''; }); if (location.hash === `#${now}`) reveal();
  };
  // Some other place on the page, such as the one “skip to content” leads to, is nothing to change for
  addEventListener('hashchange', () => { if (!location.hash || named() || history.state?.list) follow(); });
  follow();
}
