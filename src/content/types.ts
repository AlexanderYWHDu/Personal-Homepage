export type Lang = 'zh' | 'en';
export type Text = Record<Lang, string>;
export type Stat = 'mind' | 'spirit' | 'body' | 'hands';
export interface Skill { id: string; stat: Stat; name: Text; cares: Text; /** how it introduces itself */ intro: Text; value: number }
export interface Keeper { id: string; place: string; name: Text }
export interface Place { id: string; name: Text; open: boolean; slots: number; key?: string;
  /** The talk of the spot where works that aren't on the wall are kept, e.g. 'bins'. */
  browse?: string; map: { x: number; y: number } }
export interface Key { id: string; place: string; name: Text; memory: Text }
/** who: 'narr' | 'you' | a keeper id | a skill id */
export interface Line extends Text { who: string }
export interface Needs { anyWork?: string; stuck?: string; lacksKey?: string; hasKey?: string; /** a talk id */ seen?: string;
  /** a place whose featured works have all been looked at */ wall?: string; hasItem?: string }
export interface Choice extends Text { go?: string; end?: true; links?: true; map?: true; turn?: true; bottles?: true; gives?: string; needs?: Needs }
export interface Node { lines: Line[]; choices: Choice[];
  /** Passages to hear in place of this one; the first whose needs are met wins. */
  instead?: { needs: Needs; go: string }[] }
/** The entry node is always called 'start'. */
export type Talk = Record<string, Node>;
export interface Work {
  id: string; kind: 'album' | 'book' | 'film' | 'anime' | 'project'; room: string; featured: boolean;
  title: Text; /** Only a project may leave this out. */ by?: Text; year?: number; image?: string; links: { name: string; url: string }[]; note: Text;
}
export interface Bottle { id: string; draft?: true; needs?: Needs; title: Text; date?: string; /** at least one language */ body: Partial<Text>; image?: string }
/** Something that is remembered, and shows up among the items, once the talk `<place>:<id>` has been heard. */
export interface Item { id: string; place: string; name: Text; memory: Text }
export interface ShelfEntry { name: Text; image?: string }
export interface Content {
  me: { name: string }; stats: Record<Stat, number>; bottles: Bottle[]; items: Item[];
  /** What a cabinet holds besides works, by the talk of that cabinet: `<place>:<browse>`. */
  shelves: Record<string, ShelfEntry[]>;
  skills: Skill[]; keepers: Keeper[]; places: Place[]; keys: Key[]; works: Work[];
  talks: Record<string, Talk>; ui: Record<string, Text>; contact: { name: Text; url: string }[];
}
