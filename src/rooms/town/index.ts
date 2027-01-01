// Four houses, each by somebody else, on one hill.
import type { Kit } from '../kit.ts';
import { ground } from '../ground.ts';
import { bookshop } from './bookshop.ts';
import { yard, type House, type Yard } from './parts.ts';
import { recordShop } from './record-shop.ts';
import { screeningRoom } from './screening-room.ts';
import { workshop } from './workshop.ts';
export type { House } from './parts.ts';

/** Laid out as on the map: north is +z here, and west is on your left as you face it. `post`: which side the lamp stands, 1 = west. */
export const HOMES = [
  { id: 'record-shop', x: 2.8, z: 18.5, w: 2.7, h: 1.9, post: -1 },
  { id: 'bookshop', x: -3.0, z: 17.2, w: 2.3, h: 2.5, post: 1 },
  { id: 'screening-room', x: 4.7, z: 11.6, w: 3.2, h: 2, post: 1 },
  { id: 'workshop', x: -4.6, z: 10.6, w: 2.7, h: 1.8, post: -1 },
] as const;
const BUILD: Record<string, readonly [(y: Yard) => House, number]> = { 'record-shop': [recordShop, 71], bookshop: [bookshop, 83], 'screening-room': [screeningRoom, 97], workshop: [workshop, 113] };

/** Where it stands and which way it looks: at whoever comes up from the water. */
export const site = (id: string) => { const h = HOMES.find((o) => o.id === id)!; return { x: h.x, y: ground(h.x, h.z) - 0.12, z: h.z, yaw: Math.atan2(h.x, h.z) * 0.7 }; };
export function buildHouse(kit: Kit, id: string, lit: boolean): House {
  const { x, y, z, yaw } = site(id), [build, seed] = BUILD[id]!, s = Math.sin(yaw), c = Math.cos(yaw);
  const house = build(yard(kit, seed, y, (a, b) => ground(x + a * c + b * s, z - a * s + b * c) - y)); house.group.position.set(x, y, z); house.group.rotation.y = yaw; house.light(lit ? 1 : 0); return house;
}
