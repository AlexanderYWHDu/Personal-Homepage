import type { Work } from '../content/types.ts';
import type { Room } from './types.ts';

const builders: Record<string, () => Promise<(works: Work[]) => Room>> = {
  'record-shop': async () => (await import('./record-shop.ts')).buildRecordShop,
};

/** Rooms are fetched the first time someone walks in. */
export async function loadRoom(place: string, works: Work[]): Promise<Room> {
  const build = builders[place];
  if (!build) throw new Error(`no room called ${place}`);
  return (await build())(works.filter((w) => w.room === place));
}
