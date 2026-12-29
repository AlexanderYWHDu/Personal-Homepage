import type { Content } from '../content/types.ts';
import { fresh, type Progress } from './progress.ts';

export const SAVE_KEY = 'offshore.v1';

/** Reads whatever is there and keeps only what still makes sense. Never throws. */
export function loadProgress(c: Content, storage: Storage | null): Progress {
  const base = fresh();
  let raw: unknown;
  try { raw = JSON.parse(storage?.getItem(SAVE_KEY) ?? 'null'); } catch { return base; }
  if (typeof raw !== 'object' || raw === null || (raw as Progress).v !== 1) return base;
  const r = raw as Record<string, unknown>;
  const known = (v: unknown, ok: (s: string) => boolean) =>
    Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string' && ok(s)))] : [];
  const flag = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);
  const bottles = known(r.bottles, (s) => c.bottles.some((b) => b.id === s));
  return {
    v: 1,
    started: flag(r.started, base.started),
    seen: known(r.seen, (s) => s in c.talks),
    keys: known(r.keys, (s) => c.keys.some((k) => k.id === s)),
    bottles,
    visited: known(r.visited, (s) => c.places.some((o) => o.id === s)),
    read: known(r.read, (s) => bottles.includes(s)),
    ended: flag(r.ended, false),
    lang: r.lang === 'zh' || r.lang === 'en' ? r.lang : null,
    sound: flag(r.sound, base.sound),
    paint: flag(r.paint, base.paint),
  };
}

export function saveProgress(p: Progress, storage: Storage | null): void {
  try { storage?.setItem(SAVE_KEY, JSON.stringify(p)); } catch { /* private mode or full: play on without saving */ }
}

/** Forgets the story, keeps language and settings. */
export function clearProgress(p: Progress, storage: Storage | null): Progress {
  const next = { ...fresh(), lang: p.lang, sound: p.sound, paint: p.paint };
  saveProgress(next, storage);
  return next;
}
