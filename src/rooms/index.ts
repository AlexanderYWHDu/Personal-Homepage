import type { Work } from '../content/types.ts';
import type { Room } from './types.ts';

const builders: Record<string, () => Promise<(works: Work[], lit: string[]) => Room>> = {
  shore: async () => { const { buildShore } = await import('./shore.ts'); return (_, lit) => buildShore(lit); },
  'record-shop': async () => (await import('./record-shop.ts')).buildRecordShop,
};

/** Rooms are fetched the first time someone walks in. */
export async function loadRoom(place: string, works: Work[], lit: string[]): Promise<Room> {
  const build = builders[place];
  if (!build) throw new Error(`no room called ${place}`);
  const here = works.filter((w) => w.room === place);
  // Paper sleeves are drawn once, so their lettering has to be ready first.
  const letters = here.map((w) => w.title.en + w.by).join('');
  const [make] = await Promise.all([build(), document.fonts.load('700 40px "Noto Serif SC Variable"', letters).catch(() => {})]);
  return make(here, lit);
}
