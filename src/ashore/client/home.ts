/** One of them by chance, but not the one it was last time. */
export function another(all: string[], last: string | null, random: () => number = Math.random): string {
  const left = all.length > 1 ? all.filter((o) => o !== last) : all;
  return left[Math.min(Math.floor(random() * left.length), left.length - 1)]!;
}

const KEY = 'ashore.random';

/** The button that leads somewhere, anywhere. */
export function startHome(root: HTMLElement): void {
  const button = root.querySelector<HTMLButtonElement>('[data-random]');
  if (!button) return;
  button.hidden = false;
  let last: string | null = null;
  try { last = sessionStorage.getItem(KEY); } catch { /* then it may be the same again */ }
  button.addEventListener('click', () => {
    last = another(button.dataset.random!.split(' '), last);
    try { sessionStorage.setItem(KEY, last); } catch { /* as above */ }
    location.href = last;
  });
}
