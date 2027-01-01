import { effect, signal, type Signal } from '@preact/signals';
import type { Content, Lang, Work } from './content/types.ts';
import { advance, atEnd, enter, options, type Entry, type Session } from './dialogue/engine.ts';
import { readBottle, receive } from './state/bottles.ts';
import { isLit, isReady, itemsHeld, letsIn, markSeen, takeKey, type Progress } from './state/progress.ts';
import { rememberLang } from './state/lang.ts';
import { clearProgress, loadProgress, saveProgress } from './state/save.ts';

export type Screen = 'title' | 'intro' | 'place' | 'map';
export type Panel = 'items' | 'contact' | 'collection' | 'restart' | 'key' | 'bottles' | 'character' | 'thoughts' | 'paper' | 'tracks' | 'voyage';
type Level = 'ground' | 'below';
/** Something that has just turned up, told in the corner of the screen. */
export interface Notice { kind: 'bottle' | 'item' | /** one that opens now */ 'door'; id: string }
export interface Game {
  content: Content;
  screen: Signal<Screen>; place: Signal<string>; view: Signal<number>; lang: Signal<Lang>;
  progress: Signal<Progress>; session: Signal<Session | null>; history: Signal<Entry[]>;
  panel: Signal<Panel | null>; justLit: Signal<string | null>;
  /** The key the notice is about, and how many times a choice has asked to turn around. */
  newKey: Signal<string | null>; turns: Signal<number>;
  /** What is waiting to be told; the first is the one on show. */
  notices: Signal<Notice[]>;
  /** The bottle being read, or null for the whole heap; and the key or thing picked out among the items. */
  bottle: Signal<string | null>; chosen: Signal<string | null>;
  /** The short piece being read, or null for the list of them; and the paper being read, by the id of the work. */
  thought: Signal<string | null>; paper: Signal<string | null>;
  /** The cabinet that is open, `<place>:<browse>`. */
  cabinet: Signal<string | null>;
  /** The track that has been put on, playing or paused; and the one that wouldn’t play. */
  track: Signal<{ id: string; on: boolean } | null>; failed: Signal<string | null>;
  /** Puts a track on from the top, or pauses and resumes the one that is on. */
  play(id: string): void; /** Takes it off; `ok` is false when it was the file’s fault. */ silence(ok?: boolean): void;
  /** The last page has been turned to. */ finish(): void;
  start(): void; resume(): void; restart(): void; skipIntro(): void;
  /** `facing` is the view to have in front of you there. */ enter(place: string, facing?: number): void;
  /** Set by whatever draws the place: shows the way out to somewhere and calls back when you are through. False if there is nothing to show. */
  way: ((to: string, done: () => void) => boolean) | null; /** On the way: nothing else can be done until you are there. */ going: Signal<boolean>;
  /** Being somewhere, with nobody saying hello. */ arrive(place: string): void; openMap(level?: Level): void; /** The storey the map was asked to open at. */ level: Signal<Level | null>;
  /** Whatever has been clicked: a house, a cabinet, the sand, or something to talk about. */
  touch(talk: string): void; openBottles(id?: string): void; openNotice(): void; dropNotice(): void;
  /** The places lit since the shore was last left. Only remembered while the page is open: what was lit before that is nothing new. */ fresh(): string[];
  open(talk: string): void; next(): void; choose(index: number): void;
  /** Asked for with the button: kept, here and for the pages under ashore/. */ setLang(l: Lang): void; /** Only for this visit. */ showIn(l: Lang): void; toggle(k: 'sound' | 'paint'): void;
}

/** The view from the shore with the houses in it. */
const HOUSES = 1;
const INTRO = 'shore:intro', SAND = 'shore:bottles', DRAWER = 'contemplation:unanswered', COMPUTER = 'composition-room:computer', HISTORY = 200;

export function createGame(c: Content, storage: Storage | null, openLinks: (w: Work) => void, browserLang: Lang): Game {
  const progress = signal(receive(c, loadProgress(c, storage)).progress);
  const lang = signal<Lang>(browserLang);
  const screen = signal<Screen>('title'), place = signal('shore'), view = signal(0);
  const session = signal<Session | null>(null), history = signal<Entry[]>([]);
  const panel = signal<Panel | null>(null), justLit = signal<string | null>(null);
  const newKey = signal<string | null>(null), turns = signal(0);
  const notices = signal<Notice[]>([]), bottle = signal<string | null>(null), chosen = signal<string | null>(null), cabinet = signal<string | null>(null);
  const thought = signal<string | null>(null), paper = signal<string | null>(null);
  const level = signal<Level | null>(null);
  const track = signal<{ id: string; on: boolean } | null>(null), failed = signal<string | null>(null);
  const going = signal(false);
  let run = 0, trip = 0;
  const lamps = () => c.places.filter((o) => isLit(c, progress.value, o.id)).map((o) => o.id);
  let known = lamps(); const leave = () => { if (screen.value === 'place' && place.value === 'shore') known = lamps(); };

  effect(() => saveProgress(progress.value, storage));

  const log = (e: Entry) => { history.value = [...history.value, e].slice(-HISTORY); };
  /** The doors that take every key, once they can be opened and until they have been. (A door with one key of its own is told of by the key.) */
  const doors = (p: Progress) => c.places.filter((o) => o.open && o.needs?.allKeys && isReady(c, p, o.id) && !p.visited.includes(o.id)).map((o) => ({ kind: 'door' as const, id: o.id }));
  /** Every step forward goes through here, so that whatever it brings is noticed. */
  const move = (next: Progress) => {
    const had = itemsHeld(c, progress.value), knew = doors(progress.value).map((o) => o.id), got = receive(c, next);
    const things = itemsHeld(c, next).filter((o) => !had.includes(o));
    progress.value = got.progress;
    const news: Notice[] = [...things.map((o) => ({ kind: 'item' as const, id: o.id })), ...doors(next).filter((o) => !knew.includes(o.id)), ...got.fresh.map((id) => ({ kind: 'bottle' as const, id }))];
    if (news.length) notices.value = [...notices.value, ...news];
  };
  /** Shows the newest line of `s`, and counts the talk as seen once a passage has been read through. */
  const show = (s: Session) => {
    session.value = s;
    log({ run, talk: s.talk, node: s.node, line: s.shown - 1 });
    if (atEnd(c, s) && !progress.value.seen.includes(s.talk)) move(markSeen(progress.value, s.talk));
  };
  const reset = () => { trip++; going.value = false; game.silence(); session.value = null; history.value = []; justLit.value = null; panel.value = null; notices.value = []; };
  const leaveIntro = () => game.arrive('shore');
  const heard = (talk: string) => progress.value.seen.includes(talk);

  /** The first time a piece of furniture is opened it also has something to say, for when the panel closes. */
  const hearOnce = (talk: string) => { if (!heard(talk) && session.value?.talk !== talk) game.open(talk); };
  const announce = (key: string) => { newKey.value = key; panel.value = 'key'; };

  const game: Game = {
    content: c, screen, place, view, lang, progress, session, history, panel, justLit, newKey, turns, notices, bottle, chosen, cabinet, thought, paper, track, failed, level, going, way: null,
    start() { reset(); place.value = 'shore'; view.value = 0; screen.value = 'intro'; game.open(INTRO); },
    resume() { reset(); game.openMap(); notices.value = doors(progress.value); },
    restart() { reset(); progress.value = receive(c, clearProgress(progress.value, storage)).progress; screen.value = 'title'; known = lamps(); },
    fresh: () => lamps().filter((id) => !known.includes(id)),
    skipIntro() { if (screen.value === 'intro') leaveIntro(); },
    enter(id, facing = 0) {
      if (going.value || !letsIn(c, progress.value, id)) return;
      const mine = ++trip;
      const there = () => {
        if (mine !== trip) return;                                                 // gone somewhere else meanwhile
        game.arrive(id); view.value = facing;
        const hello = [`${id}:keeper`, `${id}:arrive`].find((t) => t in c.talks);
        if (hello && !heard(hello)) game.open(hello);
      };
      if (screen.value !== 'place' || !game.way?.(id, there)) { there(); return; }
      game.silence(); going.value = true; session.value = null; panel.value = null;
    },
    arrive(id) {
      trip++; going.value = false; if (id !== 'shore') leave();
      game.silence();
      place.value = id; view.value = 0; session.value = null; panel.value = null; screen.value = 'place';
      notices.value = notices.value.filter((n) => n.kind !== 'door' || n.id !== id);
      const p = progress.value;
      move({ ...p, started: true, visited: p.visited.includes(id) ? p.visited : [...p.visited, id] });
    },
    openMap(at) { leave(); trip++; going.value = false; level.value = at ?? null; game.silence(); session.value = null; panel.value = null; screen.value = 'map'; },
    finish() { if (!progress.value.ended) move({ ...progress.value, ended: true }); },
    touch(talk) {
      if (going.value) return;
      const [kind, id] = talk.split(':'), here = c.places.find((p) => p.id === place.value);
      const door = kind === 'corridor' && isReady(c, progress.value, id!) && progress.value.visited.includes(id!);     // been through it before
      const way = !here || !heard(talk) ? undefined                              // the first time, a hatch or a ladder has something to say
        : talk === `${here.id}:hatch` ? c.places.find((p) => p.over === here.id && p.open)?.id : talk === `${here.id}:ladder` ? here.over : undefined;
      if (kind === 'place') game.enter(id!);
      else if (door) game.enter(id!);
      else if (way) game.enter(way);
      else if (here?.walls.some((w) => talk === `${here.id}:${w.browse}`)) { hearOnce(talk); cabinet.value = talk; panel.value = 'collection'; }
      else if (talk === SAND) { hearOnce(talk); game.openBottles(); }
      else if (talk === DRAWER) { hearOnce(talk); thought.value = null; panel.value = 'thoughts'; }
      else if (talk === COMPUTER) { hearOnce(talk); panel.value = 'tracks'; }
      else if (session.value?.talk === talk) game.next();
      else game.open(talk);
    },
    play(id) {
      const now = track.value;
      if (!c.tracks.some((o) => o.id === id)) return;
      failed.value = null;
      track.value = { id, on: now?.id === id ? !now.on : true };
    },
    silence(ok = true) { failed.value = ok ? null : track.value?.id ?? null; track.value = null; },
    openBottles(id) {
      bottle.value = id ?? null;
      if (id !== undefined) {
        progress.value = readBottle(progress.value, id);
        notices.value = notices.value.filter((n) => n.kind !== 'bottle' || n.id !== id);
      }
      panel.value = 'bottles';
    },
    openNotice() {
      const n = notices.value[0];
      if (!n) return;
      game.dropNotice();
      if (n.kind === 'bottle') game.openBottles(n.id);
      else if (n.kind === 'door') game.openMap('below');
      else { chosen.value = n.id; panel.value = 'items'; }
    },
    dropNotice() { notices.value = notices.value.slice(1); },
    open(talk) { if (!(talk in c.talks) || going.value) return; run++; panel.value = null; show(enter(c, progress.value, talk)); },
    next() { const s = session.value; if (s && !atEnd(c, s)) show(advance(c, s)); },
    choose(index) {
      const s = session.value;
      const choice = s && options(c, progress.value, s).find((o) => o.index === index)?.choice;
      if (!s || !choice) return;
      if (choice.links) { const w = c.works.find((o) => `work:${o.id}` === s.talk); if (w) openLinks(w); return; }
      if (choice.read) { paper.value = s.talk.slice('work:'.length); panel.value = 'paper'; return; }
      if (choice.page) { panel.value = 'voyage'; return; }
      log({ run, talk: s.talk, node: s.node, choice: index });
      const key = choice.gives !== undefined ? c.keys.find((k) => k.id === choice.gives) : undefined;
      const found = key !== undefined && !progress.value.keys.includes(key.id);
      if (found) {
        move(takeKey(progress.value, key.id));
        chosen.value = key.id;
        justLit.value = key.place;
        if (`${key.place}:lit` in c.talks) { game.open(`${key.place}:lit`); announce(key.id); return; }
      }
      if (choice.go !== undefined) show(enter(c, progress.value, s.talk, choice.go));
      else if (choice.enter !== undefined) game.enter(choice.enter, choice.enter === 'shore' ? HOUSES : 0);      // out of one house, and facing the others
      else if (choice.map) game.openMap();
      else if (s.talk === INTRO && screen.value === 'intro') leaveIntro();
      else session.value = null;
      if (choice.turn) turns.value++;
      if (choice.bottles) game.openBottles();
      if (found) announce(key.id);
    },
    setLang(l) { lang.value = l; progress.value = { ...progress.value, lang: l }; rememberLang(storage, l); },
    showIn(l) { lang.value = l; },
    toggle(k) { progress.value = { ...progress.value, [k]: !progress.value[k] }; },
  };
  return game;
}
