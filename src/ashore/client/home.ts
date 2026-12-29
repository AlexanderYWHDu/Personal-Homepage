import { SAVE_KEY } from '../../state/save.ts';

/** The keys somebody has found on this very device. Only looks; whatever is wrong with the save, there are none. */
export function litKeys(storage: Storage | null): string[] {
  try {
    const save = JSON.parse(storage?.getItem(SAVE_KEY) ?? 'null') as { v?: unknown; keys?: unknown } | null;
    return save?.v === 1 && Array.isArray(save.keys) ? save.keys.filter((k): k is string => typeof k === 'string') : [];
  } catch { return []; }
}

/** One of `n`, but not the one it was last time. */
export function other(n: number, last: number | null, random: () => number = Math.random): number {
  if (n < 2 || last === null || last < 0 || last >= n) return Math.min(Math.floor(random() * n), n - 1);
  const at = Math.min(Math.floor(random() * (n - 1)), n - 2);
  return at < last ? at : at + 1;
}

const open = (which: 'localStorage' | 'sessionStorage'): Storage | null => { try { return window[which]; } catch { return null; } };

/** Of a list where all but the first are hidden, shows one by chance, and another one next time. */
function turnUp(list: HTMLElement[], name: string): void {
  if (!list.length) return;
  const seen = open('sessionStorage'), key = `ashore.${name}`;
  let last: number | null = null;
  try { const v = seen?.getItem(key); last = v ? Number(v) : null; } catch { /* then it may be the same again */ }
  const at = other(list.length, last);
  list.forEach((e, i) => { e.hidden = i !== at; });
  try { seen?.setItem(key, String(at)); } catch { /* as above */ }
}

export function startHome(root: HTMLElement): void {
  const lit = litKeys(open('localStorage'));
  for (const e of root.querySelectorAll<HTMLElement>('.lamp')) e.hidden = !lit.includes(e.dataset.key!);
  turnUp([...root.querySelectorAll<HTMLElement>('[data-leaf]')], 'leaf');
  turnUp([...root.querySelectorAll<HTMLElement>('[data-track]')], 'track');
}
