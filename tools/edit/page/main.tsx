import { effect } from '@preact/signals';
import { render } from 'preact';
import { api } from './api.ts';
import { App } from './App.tsx';
import { keepCursor } from './Field.tsx';
import { createState, type Tab } from './state.ts';

function storage(): Storage | null { try { return window.localStorage; } catch { return null; } }
/** This tab’s own name, which it keeps when it is loaded again. A lock tells the others that it is open. */
async function tab(): Promise<Tab> {
  const make = () => Math.random().toString(36).slice(2, 10), KEY = 'offshore-edit:tab', locks = navigator.locks as LockManager | undefined;
  let id = ''; try { id = sessionStorage.getItem(KEY) ?? ''; } catch { /* a new one every time */ }
  id ||= make();
  const hold = (n: string) => new Promise<boolean>((done) => { void locks!.request(`offshore-edit:${n}`, { ifAvailable: true }, (lock) => { done(!!lock); return lock ? new Promise(() => {}) : undefined; }); });
  if (locks) for (let i = 0; !await hold(id); i++) { if (i < 10) await new Promise((r) => setTimeout(r, 50)); else { id = make(); i = 0; } }       // a tab that has been duplicated has the same name as the first
  try { sessionStorage.setItem(KEY, id); } catch { /* see above */ }
  return { id, alive: async () => (locks ? ((await locks.query()).held ?? []).map((l) => l.name?.replace('offshore-edit:', '') ?? '') : []) };
}
const s = createState(api, storage(), await tab()), root = document.getElementById('app')!;
keepCursor(s);
root.textContent = '';
s.load().then(() => effect(() => {
  // One page, drawn again whenever anything on it has changed
  void [s.files.value, s.dirty.value, s.notes.value, s.drafts.value, s.broken.value, s.pictures.value, s.problems.value, s.clashes.value, s.message.value, s.busy.value, s.renamed.value];
  render(<App s={s} />, root);
}), (e: Error) => render(<p class="warn banner">打不开：{e.message}</p>, root));
