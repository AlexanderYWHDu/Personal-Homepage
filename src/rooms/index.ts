import type { Work } from '../content/types.ts';
import type { Outside, Room } from './types.ts';

const builders: Record<string, () => Promise<(works: Work[], now: Outside) => Room>> = {
  shore: async () => { const { buildShore } = await import('./shore.ts'); return (_, now) => buildShore(now); },
  bookshop: async () => (await import('./bookshop.ts')).buildBookshop,
  'screening-room': async () => (await import('./screening-room.ts')).buildScreeningRoom,
  workshop: async () => (await import('./workshop.ts')).buildWorkshop,
  arcade: async () => (await import('./arcade.ts')).buildArcade,
  'anime-room': async () => (await import('./anime-room.ts')).buildAnimeRoom,
  contemplation: async () => (await import('./contemplation.ts')).buildContemplation,
  'composition-room': async () => (await import('./composition-room.ts')).buildCompositionRoom,
  aft: async () => { const { buildEngineRoom } = await import('./engine-room.ts'); return (_, now) => buildEngineRoom(now); },
  fore: async () => { const { buildCaptainsRoom } = await import('./captains-room.ts'); return (_, now) => buildCaptainsRoom(now); },
  corridor: async () => { const { buildCorridor } = await import('./corridor.ts'); return (_, now) => buildCorridor(now); },
  'record-shop': async () => (await import('./record-shop.ts')).buildRecordShop,
};

const FONT_WAIT = 2000;   // a plain font on the sleeves beats a room that never opens

/** Starts fetching a room somebody is already on the way to, so that it is there when they arrive. If that fails, `loadRoom` will say so. */
export function expectRoom(place: string): void { builders[place]?.().catch(() => {}); }

/** Rooms are fetched the first time someone walks in. */
export async function loadRoom(place: string, works: Work[], now: Outside): Promise<Room> {
  const build = builders[place];
  if (!build) throw new Error(`no room called ${place}`);
  const here = works.filter((w) => w.room === place);
  // Paper sleeves are drawn once, so their lettering has to be ready first.
  const letters = here.map((w) => w.title.zh + w.title.en + (w.by ? w.by.zh + w.by.en : '')).join('');
  const lettering = document.fonts.load('700 40px "Noto Serif SC Variable"', letters).catch(() => {});
  const [make] = await Promise.all([build(), Promise.race([lettering, new Promise((ok) => setTimeout(ok, FONT_WAIT))])]);
  return make(here, now);
}
