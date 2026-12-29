import MarkdownIt from 'markdown-it';

const md = new MarkdownIt({ html: false });
md.renderer.rules.link_open = (tokens, i, options, _env, self) => {
  const t = tokens[i]!;
  if (/^(https?:)?\/\//i.test(String(t.attrGet('href')))) { t.attrSet('target', '_blank'); t.attrSet('rel', 'noopener'); }
  return self.renderToken(tokens, i, options);
};
const picture = md.renderer.rules.image!;
md.renderer.rules.image = (tokens, i, options, env, self) => { const t = tokens[i]!; t.attrSet('src', `${String(env?.posts)}${t.attrGet('src')}`); t.attrSet('loading', 'lazy'); return picture(tokens, i, options, env, self); };
// Long lines of code scroll sideways, which the keyboard has to be able to do as well
for (const name of ['fence', 'code_block']) { const code = md.renderer.rules[name]!; md.renderer.rules[name] = (...a) => code(...a).replace('<pre', '<pre tabindex="0"'); }

/** An article in HTML. Its highest headings come right under the title of the page. */
export function toHtml(markdown: string, root: string): string {
  const env = { posts: `${root}posts/` }, tokens = md.parse(markdown, env), heads = tokens.filter((t) => /^heading_/.test(t.type)), top = Math.min(...heads.map((t) => Number(t.tag[1])));
  for (const t of heads) t.tag = `h${Math.min(6, Number(t.tag[1]) - top + 2)}`;
  return md.renderer.render(tokens, md.options, env);
}

/** What the paragraphs say, without any marks; headings and pictures are left out. */
export function plain(markdown: string): string {
  return md.parse(markdown, {}).filter((t, i, all) => t.type === 'inline' && !/^heading_/.test(all[i - 1]?.type ?? ''))
    .map((t) => t.children!.map((o) => (o.type === 'text' || o.type === 'code_inline' ? o.content : /break$/.test(o.type) ? ' ' : '')).join('').trim()).filter(Boolean).join(' ');
}

const inside = (text: string) => md.parse(text, {}).flatMap((o) => o.children ?? []);
const decoded = (src: string) => { try { return decodeURI(src); } catch { return src; } };

/** The pictures a text shows, wherever their addresses are written. */
export const pictures = (text: string): string[] => inside(text).filter((o) => o.type === 'image').map((o) => decoded(String(o.attrGet('src') ?? '')));

/** What was meant to be a picture, but would show as it was typed. */
export const broken = (text: string): string[] => inside(text).flatMap((o) => (o.type === 'text' ? (o.content.match(/!\[.*/g) ?? []) : []));
