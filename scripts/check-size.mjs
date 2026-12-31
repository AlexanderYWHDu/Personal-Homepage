// Adds up what a page loads straight away (gzipped; fonts and pictures not counted): the game, and the pages under ashore/.
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { gzipSync } from 'node:zlib';

const KB = 1024;
/** What the page's own HTML asks for, as paths inside dist/. */
function assets(page, kind) {
  let html;
  try { html = readFileSync(`dist/${page}`, 'utf8'); } catch { console.error(`没有 dist/${page}，先运行 npm run build`); process.exit(1); }
  const files = [...html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^":]+)"/g)].map((m) => posix.join(posix.dirname(page), m[1])).filter((f) => kind.test(f));
  if (!files.length) { console.error(`dist/${page} 里没有找到脚本`); process.exit(1); }
  return files;
}
function check(name, page, kind, limit) {
  let total = 0;
  console.log(name);
  for (const f of assets(page, kind)) {
    const size = gzipSync(readFileSync(`dist/${f}`)).length;
    total += size;
    console.log(`${(size / KB).toFixed(1).padStart(8)} KB  ${f}`);
  }
  console.log(`${(total / KB).toFixed(1).padStart(8)} KB  合计（上限 ${limit} KB）`);
  return total <= limit * KB;
}
const ok = [check('游戏：脚本和样式', 'index.html', /\.(js|css)$/, 500), check('直接看：脚本', 'ashore/index.html', /\.js$/, 40)];
process.exit(ok.every(Boolean) ? 0 : 1);
