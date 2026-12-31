import { rememberLang } from '../../state/lang.ts';

/** Whoever follows a link into the other language has said which one they read. */
export function startLang(): void {
  document.addEventListener('click', (e) => {
    const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('[data-other]') : null;
    if (!a) return;
    let store: Storage | null = null;
    try { store = localStorage; } catch { /* not allowed to: the address says it well enough */ }
    rememberLang(store, a.hreflang.startsWith('zh') ? 'zh' : 'en');
  });
}
