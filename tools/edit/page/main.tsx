import { effect } from '@preact/signals';
import { render } from 'preact';
import { api } from './api.ts';
import { App } from './App.tsx';
import { createState } from './state.ts';

function storage(): Storage | null { try { return window.localStorage; } catch { return null; } }
const s = createState(api, storage()), root = document.getElementById('app')!;
root.textContent = '';
s.load().then(() => effect(() => {
  // One page, drawn again whenever anything on it has changed
  void [s.files.value, s.dirty.value, s.notes.value, s.drafts.value, s.broken.value, s.pictures.value, s.problems.value, s.clashes.value, s.message.value, s.busy.value];
  render(<App s={s} />, root);
}), (e: Error) => render(<p class="warn banner">打不开：{e.message}</p>, root));
