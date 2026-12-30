export type Lang = 'zh' | 'en';
export type Text = Record<Lang, string>;
export type Stat = 'mind' | 'spirit' | 'body' | 'hands';
export interface Skill { id: string; stat: Stat; name: Text; cares: Text; /** how it introduces itself */ intro: Text; value: number }
export interface Keeper { id: string; place: string; name: Text }
/** A wall of featured works. `browse` is the talk of the cabinet under it, where the rest are kept, e.g. 'bins'. */
export interface Wall { id: string; slots: number; browse: string }
export interface Place { id: string; name: Text; open: boolean; level: 'ground' | 'below'; /** the room right above this one */ over?: string;
  /** what it takes to get in */ needs?: Needs; /** what it is called until then */ before?: { name: Text; until: Needs };
  walls: Wall[]; key?: string; map: { x: number; y: number } }
export interface Key { id: string; place: string; name: Text; memory: Text }
/** who: 'narr' | 'you' | a keeper id | a skill id */
export interface Line extends Text { who: string }
export interface Needs { anyWork?: string; stuck?: string; lacksKey?: string; hasKey?: string; /** a talk id */ seen?: string;
  /** a place whose featured works have all been looked at */ wall?: string; hasItem?: string;
  /** every key of the rooms that are open */ allKeys?: true; /** a place that has been stood in */ been?: string; /** the last page of the log has been turned to */ ended?: true }
export interface Choice extends Text { go?: string; end?: true; links?: true; map?: true; turn?: true; bottles?: true; /** a place to go to */ enter?: string; /** opens the whole paper */ read?: true; /** turns to the last page of the log */ page?: true; gives?: string; needs?: Needs }
export interface Node { lines: Line[]; choices: Choice[];
  /** Passages to hear in place of this one; the first whose needs are met wins. */
  instead?: { needs: Needs; go: string }[] }
/** The entry node is always called 'start'. */
export type Talk = Record<string, Node>;
export interface Work {
  id: string; kind: 'album' | 'book' | 'film' | 'anime' | 'project' | 'game' | 'paper'; room: string; /** which wall of the room; always filled in */ wall: string; featured: boolean;
  title: Text; /** Only a project or a paper may leave this out. */ by?: Text; year?: number; image?: string; links: { name: string; url: string }[]; note: Text;
  abstract?: Text; /** the whole paper, from content/papers/<id>.<lang>.md */ text?: Partial<Text>;
}
export interface Track { id: string; title: Text; /** in public/songs/ */ file: string; /** minutes:seconds */ length?: string }
export interface Bottle { id: string; draft?: true; needs?: Needs; title: Text; date?: string; /** at least one language */ body: Partial<Text>; image?: string; /** scorched at the neck */ soot?: true }
/** Something that is remembered, and shows up among the items, once the talk `<place>:<id>` has been heard. */
export interface Item { id: string; place: string; name: Text; memory: Text }
export interface ShelfEntry { name: Text; image?: string }
export interface Content {
  me: { name: string; /** where the site’s own source is */ repo?: string; /** where and when the voyage began; washed out while nobody has said */ from?: Text; date?: string }; stats: Record<Stat, number>; bottles: Bottle[]; items: Item[]; /** short pieces, always there to read */ thoughts: Bottle[]; tracks: Track[];
  /** What a cabinet holds besides works, by the talk of that cabinet: `<place>:<browse>`. */
  shelves: Record<string, ShelfEntry[]>;
  skills: Skill[]; keepers: Keeper[]; places: Place[]; keys: Key[]; works: Work[];
  talks: Record<string, Talk>; ui: Record<string, Text>; contact: { name: Text; url: string }[];
}
/** A longer article, in Markdown; pictures in public/posts/. */
export interface Post { id: string; title: Text; date: string; image?: string; /** at least one language */ body: Partial<Text> }
/** One line of a list, such as “Original title: Der Process”. */
export interface Row { label: Text; text: Text }
/** What the pages under ashore/ say about a thing in place of its talk. All of it may be left out. */
export interface SiteWork extends Work {
  /** the day it was put up */ added?: string; /** says it instead of `note` where that only makes sense on the island */ plain?: Text;
  /** what it is, a sentence each */ about?: Text[]; facts?: Row[]; /** why the owner likes it, in their own words */ mine?: Text;
  /** a project only: how it works, and how far it has got */ how?: Text[]; state?: Text[];
}
export interface SiteItem extends Item { /** says it instead of `memory` */ plain?: Text }
/** Everything, with what only the pages under ashore/ use. */
export interface Site extends Omit<Content, 'works' | 'items'> {
  works: SiteWork[]; items: SiteItem[]; posts: Post[]; copy: Record<string, Text>;
  about: { draft?: true; /** what the owner does, in one line */ who?: Text; text: Text }; now?: { /** YYYY-MM-DD */ updated: string; items: Row[] };
}
