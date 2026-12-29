import MarkdownIt from 'markdown-it';

const md = new MarkdownIt({ html: false });

/** The pictures a text shows, wherever their addresses are written. */
export function pictures(text: string): string[] {
  return md.parse(text, {}).flatMap((o) => o.children ?? []).filter((o) => o.type === 'image').map((o) => decodeURI(String(o.attrGet('src') ?? '')));
}
