import { effect, signal, type Signal } from '@preact/signals';

export interface Player {
  /** Seconds, both 0 until the file has said how long it is. */
  clock: Signal<{ at: number; length: number }>;
  load(url: string): void; run(yes: boolean): void; seek(at: number): void; stop(): void;
}

export const clockTime = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** One track at a time. The audio element, and with it the first download, waits for the first track to be asked for. `done` is told once when a track ends by itself (true) or won't play (false). */
export function createPlayer(done: (ok: boolean) => void, make: () => HTMLAudioElement = () => new Audio()): Player {
  const clock = signal({ at: 0, length: 0 });
  let audio: HTMLAudioElement | null = null, playing = false, asked = 0;   // `asked` tells a late answer from a current one

  const finish = (ok: boolean) => { if (playing) { playing = false; done(ok); } };
  const tell = () => { const a = audio!; clock.value = { at: a.currentTime, length: Number.isFinite(a.duration) ? a.duration : 0 }; };
  const open = () => {
    const a = make();
    for (const e of ['loadedmetadata', 'durationchange', 'timeupdate']) a.addEventListener(e, tell);
    a.addEventListener('ended', () => finish(true));
    a.addEventListener('error', () => finish(false));
    return a;
  };
  const halt = () => { playing = false; asked++; audio?.pause(); };

  return {
    clock,
    load(url) { audio ??= open(); halt(); audio.src = url; clock.value = { at: 0, length: 0 }; },
    run(yes) {
      if (!audio) return;
      if (!yes) { halt(); return; }
      playing = true;
      const mine = ++asked;
      audio.play().catch(() => { if (mine === asked) finish(false); });
    },
    seek(at) {
      const { length } = clock.value;
      if (!audio || !length) return;
      audio.currentTime = Math.min(Math.max(at, 0), length); tell();
    },
    stop() {
      if (!audio) return;
      halt(); audio.removeAttribute('src'); audio.load();                  // an unfinished download is dropped as well
      clock.value = { at: 0, length: 0 };
    },
  };
}

/** Keeps the player on whatever has been chosen; choosing the same track again after a stop reads it afresh. */
export function follow(track: Signal<{ id: string; on: boolean } | null>, url: (id: string) => string, player: Player): () => void {
  let loaded: string | null = null;
  return effect(() => {
    const now = track.value;
    if (!now) { loaded = null; player.stop(); return; }
    if (now.id !== loaded) { loaded = now.id; player.load(url(now.id)); }
    player.run(now.on);
  });
}
