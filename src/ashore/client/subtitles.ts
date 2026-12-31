import { calm } from './picker.ts';

/** The next line; after the last, the first again. */
export const forward = (at: number, length: number): number => (at + 1 < length ? at + 1 : 0);

/** Puts the script of each film on its screen, a line at a time. `open` starts a film from its first line, and moves the tickets on. Who would rather have nothing move reads the script. */
export function startSubtitles(root: HTMLElement): { open(id: string): void } {
  const films = new Map<string, () => void>();
  if (!calm()) for (const work of root.querySelectorAll<HTMLElement>('[data-work]')) {
    const screen = work.querySelector<HTMLElement>('[data-screen]');
    const script = work.querySelector<HTMLDetailsElement>('[data-script]');
    if (!screen || !script) continue;                      // nothing has been written about this one
    const lines = [...script.querySelectorAll('li')], now = screen.querySelector<HTMLElement>('[data-now]')!, next = screen.querySelector<HTMLButtonElement>('[data-next]')!, on = next.textContent!;
    let at = 0;
    const draw = () => { now.className = `now ${lines[at]!.className}`; now.replaceChildren(...[...lines[at]!.childNodes].map((n) => n.cloneNode(true))); next.textContent = at === lines.length - 1 && lines.length > 1 ? next.dataset.again! : on; };
    script.open = false; now.hidden = false; next.hidden = lines.length < 2;
    // The whole screen can be clicked, unless that was to select something; for everybody else there is the one button
    screen.addEventListener('click', (e) => { if (e.target === next || (getSelection()?.isCollapsed ?? true)) { at = forward(at, lines.length); draw(); } });
    films.set(work.dataset.work!, () => { at = 0; draw(); });
  }
  const tickets = root.querySelector<HTMLElement>('.tickets'), stubs = [...(tickets?.querySelectorAll<HTMLElement>('[data-pick]') ?? [])];
  return { open(id) {
    films.get(id)?.();
    const i = stubs.findIndex((o) => o.dataset.pick === id);
    stubs.forEach((o, k) => { o.querySelector('[data-state]')!.textContent = k === i ? tickets!.dataset.showing! : k === i + 1 ? tickets!.dataset.upnext! : ''; });
  } };
}
