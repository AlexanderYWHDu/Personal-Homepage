import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { buildAnimeRoom } from '../../src/rooms/anime-room.ts';
import { buildArcade } from '../../src/rooms/arcade.ts';
import { buildBookshop } from '../../src/rooms/bookshop.ts';
import { buildCaptainsRoom } from '../../src/rooms/captains-room.ts';
import { buildCompositionRoom } from '../../src/rooms/composition-room.ts';
import { buildContemplation } from '../../src/rooms/contemplation.ts';
import { buildCorridor } from '../../src/rooms/corridor.ts';
import { buildEngineRoom } from '../../src/rooms/engine-room.ts';
import { buildRecordShop } from '../../src/rooms/record-shop.ts';
import { buildScreeningRoom } from '../../src/rooms/screening-room.ts';
import { buildShore } from '../../src/rooms/shore.ts';
import { buildWorkshop } from '../../src/rooms/workshop.ts';
import { UNTOUCHED, type Outside, type Room } from '../../src/rooms/types.ts';

const content = validate(readContentDir('content')).content!;
const here = (id: string) => content.works.filter((w) => w.room === id);
/** Every place there is, as `loadRoom` builds it. */
export const SCENES: Record<string, (now: Outside) => Room> = {
  shore: buildShore, 'record-shop': () => buildRecordShop(here('record-shop')), bookshop: () => buildBookshop(here('bookshop')), 'screening-room': () => buildScreeningRoom(here('screening-room')), workshop: () => buildWorkshop(here('workshop')),
  arcade: () => buildArcade(here('arcade')), 'anime-room': () => buildAnimeRoom(here('anime-room')), contemplation: () => buildContemplation(here('contemplation')), 'composition-room': () => buildCompositionRoom(here('composition-room')),
  corridor: buildCorridor, aft: buildEngineRoom, fore: buildCaptainsRoom,
};
export const ALL = Object.keys(SCENES);
/** Nothing done yet, and everything. */
export const STATES: [string, Outside][] = [['一盏不亮', UNTOUCHED], ['全亮', { lit: ALL, bottles: [true, false, true, false, true, false], holes: Array<boolean>(8).fill(true), playing: true, ready: ['aft', 'fore'], been: ALL }]];
