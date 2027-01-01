import type { Object3D, Scene } from 'three';
import type { Where } from './rig.ts';

/** name is looked up in ui.yaml as `<place>.<name>` */
export interface View { name: string; yaw: number; eye: [number, number, number] }
export interface Mood { calm: boolean; talking: boolean; /** one set of waves fewer */ spare?: boolean; /** The view you are facing, −1 while you are turning. */ view?: number; /** How dark the picture still is, 0…1. */ dim?: number }
/** What the visitor has done that can be seen from outdoors: lamps lit, and bottles on the sand (true = unopened). */
export interface Outside { lit: string[]; bottles: boolean[]; /** one for every key there is, true once it has been found */ holes: boolean[]; /** a track is on */ playing: boolean; /** the doors with a lock of their own that open by now */ ready: string[]; /** the places you have been in */ been?: string[]; /** lit since the shore was last left: nobody has seen it happen yet */ fresh?: string[] }
export const UNTOUCHED: Outside = { lit: [], bottles: [], holes: [], playing: false, ready: [] };
export interface Room {
  scene: Scene; views: View[];
  /** Which set of lamps it has (rig.ts). */
  where: Where;
  /** Clickable groups; userData is { talk: string; view: number } */
  hotspots: Object3D[];
  update(t: number, mood: Mood): void;
  /** Draws the shadows of whatever stands still once more: something has changed. */
  redraw(): void;
  /** Shows progress made since the room was built. */
  sync?(now: Outside): void;
  dispose(): void;
}
