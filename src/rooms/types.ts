import type { Object3D, Scene } from 'three';

/** name is looked up in ui.yaml as `<place>.<name>` */
export interface View { name: string; yaw: number; eye: [number, number, number] }
export interface Mood { calm: boolean; talking: boolean }
export interface Room {
  scene: Scene; views: View[];
  /** Clickable groups; userData is { talk: string; view: number } */
  hotspots: Object3D[];
  update(t: number, mood: Mood): void;
  dispose(): void;
}
