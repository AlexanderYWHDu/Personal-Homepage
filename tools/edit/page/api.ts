import type { Json } from '../graph.ts';
import type { Loaded, Pictures, Save, Saved } from '../store.ts';
import type { Graph } from '../graph.ts';
import type { Api } from './state.ts';

async function send<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(`/edit/api/${path}`, body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => { throw new Error('本机服务没开着，再双击一次“改内容”，回来再试'); });
  if (!r.ok) throw new Error(await r.text());
  return await r.json() as T;
}
export const api: Api = {
  all: () => send<Loaded>('all'), save: (s: Save) => send<Saved>('save', s),
  note: (piece, text) => send('note', { piece, text }), translate: (piece, on) => send('translate', { piece, on }), stale: (list) => send('stale', { list }),
  draft: (key: string, value: Json | null) => send('draft', { key, value }),
};
export const head = async (): Promise<Record<string, Graph> | null> => (await send<{ files: Record<string, Graph> | null }>('head')).files;
export const sendPicture = async (kind: Pictures, name: string, data: string): Promise<string> => (await send<{ name: string }>('picture', { kind, name, data })).name;
