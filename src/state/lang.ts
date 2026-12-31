import type { Lang } from '../content/types.ts';
import { SAVE_KEY } from './save.ts';

/** The language last asked for with a button, in the game or on the pages. Not kept in the save: an open game writes that back whole. */
export const LANG_KEY = 'offshore.lang';

/**
 * What to open in: what was last asked for, else what an old save says, else Chinese for anyone whose browser
 * reads some or whose clock is set to a place where it is read, else English.
 * The pages carry a copy of this in their heads (its `toString()`), so it may not use a name from outside itself.
 */
export function prefer(kept: string | null, save: string | null, languages: readonly string[], zone: string): Lang {
  let said: unknown = kept;
  if (said !== 'zh' && said !== 'en') try { said = JSON.parse(save || 'null')?.lang; } catch { /* a broken save says nothing */ }
  if (said === 'zh' || said === 'en') return said;
  if (languages.some((l) => /^(zh|yue|cmn)([-_]|$)/i.test(l))) return 'zh';
  return /^(PRC|ROC|Hongkong|Asia\/(Shanghai|Chongqing|Chungking|Harbin|Urumqi|Kashgar|Hong_Kong|Macau|Macao|Taipei))$/.test(zone) ? 'zh' : 'en';
}

/** The same, asked of this browser. */
export function readerLang(storage: Storage | null): Lang {
  const read = (key: string) => { try { return storage?.getItem(key) ?? null; } catch { return null; } };
  let zone = '';
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''; } catch { /* no clock to go by */ }
  return prefer(read(LANG_KEY), read(SAVE_KEY), navigator.languages ?? [], zone);
}

export function rememberLang(storage: Storage | null, l: Lang): void {
  try { storage?.setItem(LANG_KEY, l); } catch { /* not allowed to: it holds for this page */ }
}
