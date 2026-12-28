// Adds up what index.html loads straight away (scripts and styles, gzipped; fonts not counted).
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const LIMIT = 500 * 1024;
const html = readFileSync('dist/index.html', 'utf8');
const files = [...html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="\.?\/?([^"]+\.(?:js|css))"/g)].map((m) => m[1]);
if (!files.length) { console.error('dist/index.html 里没有找到脚本，先运行 npm run build'); process.exit(1); }
let total = 0;
for (const f of files) {
  const size = gzipSync(readFileSync(`dist/${f}`)).length;
  total += size;
  console.log(`${(size / 1024).toFixed(1).padStart(8)} KB  ${f}`);
}
console.log(`${(total / 1024).toFixed(1).padStart(8)} KB  合计（上限 ${LIMIT / 1024} KB）`);
process.exit(total > LIMIT ? 1 : 0);
