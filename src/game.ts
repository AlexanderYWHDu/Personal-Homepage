import { effect, signal, type Signal } from '@preact/signals';
import type { Content, Lang, Work } from './content/types.ts';
import { advance, atEnd, enter, options, type Entry, type Session } from './dialogue/engine.ts';
import { markSeen, takeKey, type Progress } from './state/progress.ts';
import { clearProgress, loadProgress, saveProgress } from './state/save.ts';

export type Screen = 'title' | 'intro' | 'place' | 'map';
export type Panel = 'items' | 'contact' | 'browse' | 'restart' | 'key';
export interface Game {
  content: Content;
  screen: Signal<Screen>; place: Signal<string>; view: Signal<number>; lang: Signal<Lang>;
  progress: Signal<Progress>; session: Signal<Session | null>; history: Signal<Entry[]>;
  panel: Signal<Panel | null>; justLit: Signal<string | null>;
  /** The key the notice is about, and how many times a choice has asked to turn around. */
  newKey: Signal<string | null>; turns: Signal<number>;
  start(): void; resume(): void; restart(): void; skipIntro(): void;
  enter(place: string): void; openMap(): void;
  open(talk: string): void; next(): void; choose(index: number): void;
  setLang(l: Lang): void; toggle(k: 'sound' | 'paint'): void;
}

const INTRO = 'shore:intro', HISTORY = 200;

export function createGame(c: Content, storage: Storage | null, openLinks: (w: Work) => void, browserLang: string): Game {
  const progress = signal(loadProgress(c, storage));
  const lang = signal<Lang>(progress.value.lang ?? (browserLang.toLowerCase().startsWith('zh') ? 'zh' : 'en'));
  const screen = signal<Screen>('title'), place = signal('shore'), view = signal(0);
  const session = signal<Session | null>(null), history = signal<Entry[]>([]);
  const panel = signal<Panel | null>(null), justLit = signal<string | null>(null);
  const newKey = signal<string | null>(null), turns = signal(0);
  let run = 0;

  effect(() => saveProgress(progress.value, storage));

  const log = (e: Entry) => { history.value = [...history.value, e].slice(-HISTORY); };
  /** Shows the newest line of `s`, and counts the talk as seen once a passage has been read through. */
  const show = (s: Session) => {
    session.value = s;
    log({ run, talk: s.talk, node: s.node, line: s.shown - 1 });
    if (atEnd(c, s) && !progress.value.seen.includes(s.talk)) progress.value = markSeen(progress.value, s.talk);
  };
  const reset = () => { session.value = null; history.value = []; justLit.value = null; panel.value = null; };
  const arrive = (id: string) => { place.value = id; view.value = 0; session.value = null; panel.value = null; screen.value = 'place'; };
  const leaveIntro = () => { progress.value = { ...progress.value, started: true }; arrive('shore'); };

  const announce = (key: string) => { newKey.value = key; panel.value = 'key'; };

  const game: Game = {
    content: c, screen, place, view, lang, progress, session, history, panel, justLit, newKey, turns,
    start() { reset(); place.value = 'shore'; view.value = 0; screen.value = 'intro'; game.open(INTRO); },
    resume() { reset(); game.openMap(); },
    restart() { reset(); progress.value = clearProgress(progress.value, storage); screen.value = 'title'; },
    skipIntro() { if (screen.value === 'intro') leaveIntro(); },
    enter(id) {
      if (!c.places.find((p) => p.id === id)?.open) return;
      arrive(id);
      const keeper = `${id}:keeper`;
      if (keeper in c.talks && !progress.value.seen.includes(keeper)) game.open(keeper);
    },
    openMap() { session.value = null; panel.value = null; screen.value = 'map'; },
    open(talk) { if (!(talk in c.talks)) return; run++; panel.value = null; show(enter(c, progress.value, talk)); },
    next() { const s = session.value; if (s && !atEnd(c, s)) show(advance(c, s)); },
    choose(index) {
      const s = session.value;
      const choice = s && options(c, progress.value, s).find((o) => o.index === index)?.choice;
      if (!s || !choice) return;
      if (choice.links) { const w = c.works.find((o) => `work:${o.id}` === s.talk); if (w) openLinks(w); return; }
      log({ run, talk: s.talk, node: s.node, choice: index });
      const key = choice.gives !== undefined ? c.keys.find((k) => k.id === choice.gives) : undefined;
      const found = key !== undefined && !progress.value.keys.includes(key.id);
      if (found) {
        progress.value = takeKey(progress.value, key.id);
        justLit.value = key.place;
        if (`${key.place}:lit` in c.talks) { game.open(`${key.place}:lit`); announce(key.id); return; }
      }
      if (choice.go !== undefined) show(enter(c, progress.value, s.talk, choice.go));
      else if (choice.map) game.openMap();
      else if (s.talk === INTRO && screen.value === 'intro') leaveIntro();
      else session.value = null;
      if (choice.turn) turns.value++;
      if (found) announce(key.id);
    },
    setLang(l) { lang.value = l; progress.value = { ...progress.value, lang: l }; },
    toggle(k) { progress.value = { ...progress.value, [k]: !progress.value[k] }; },
  };
  return game;
}
