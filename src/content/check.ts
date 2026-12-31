import { pictures as shown } from '../ashore/markdown.ts';
import { validate, type Result } from './validate.ts';

/** Stands before the Chinese where the English has yet to be written. The editor puts it there; a build stops at it. */
export const TODO = '【待译】';

/** Everything that has to be right before the site can be made: the content itself, and the pictures and songs it names. `there` says whether a file is in public/<kind>/. */
export function inspect(files: Record<string, unknown>, there: (kind: string, name: string) => boolean): Result {
  const { content, errors, warnings } = validate(files);
  if (!content) return { errors, warnings };
  const check = (o: { image?: string }, kind: string, where: string) => {
    if (o.image && !there(kind, o.image)) { warnings.push(`${where}: public/${kind}/ 里找不到 ${o.image}，先不显示`); delete o.image; }
  };
  for (const w of content.works) check(w, 'covers', `works/${w.id}`);
  for (const b of content.bottles) check(b, 'bottles', `bottles/${b.id}`);
  for (const b of content.thoughts) check(b, 'bottles', `thoughts/${b.id}`);
  for (const [name, list] of Object.entries(content.shelves)) for (const o of list) check(o, 'shelves', `shelves/${name} ${o.name.zh}`);
  const gone = content.posts.flatMap((p) => Object.entries(p.body).flatMap(([lang, text]) => [p.image, ...shown(text)].filter((f): f is string => !!f && !there('posts', f)).map((f) => `posts/${p.id}.${lang}.md: public/posts/ 里找不到 ${f}`)));
  if (gone.length) return { errors: gone, warnings };
  content.tracks = content.tracks.filter((o) => {
    const ok = there('songs', o.file);
    if (!ok) warnings.push(`tracks.yaml: public/songs/ 里找不到 ${o.file}，先不列出`);
    return ok;
  });
  return { content, errors, warnings };
}

/** Every place where the English has yet to be written. */
export function untranslated(files: Record<string, unknown>): string[] {
  const walk = (v: unknown, path: string[]): string[] => (typeof v === 'string' ? (v.includes(TODO) ? [path.join('.')] : []) : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, o]) => walk(o, [...path, k])) : []);
  return Object.entries(files).flatMap(([file, v]) => walk(v, []).map((p) => `${file}: ${p || '（正文）'} 还没翻译`));
}
