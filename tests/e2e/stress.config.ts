import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig } from 'vite';
import { parse, stringify } from 'yaml';
import { ashorePlugin } from '../../src/ashore/plugin.ts';

// The pages again with more in them than there is yet: twenty things in most rooms, awkward names, a computer with nothing on it, some posts.
// Kept in node_modules, so that nothing of it can be published.
const root = resolve(import.meta.dirname, '../..'), at = join(root, 'node_modules/.ashore-stress');

function fill(): void {
  rmSync(at, { recursive: true, force: true }); mkdirSync(at, { recursive: true });
  for (const d of ['content', 'public/songs', 'public/ashore']) cpSync(join(root, d), join(at, d), { recursive: true });
  for (const d of ['covers', 'posts']) mkdirSync(join(at, 'public', d), { recursive: true });
  const put = (f: string, text: string) => writeFileSync(join(at, 'content', f), text);
  const like = (f: string, more: object) => stringify({ ...(parse(readFileSync(join(at, 'content/works', f), 'utf8')) as object), ...more });
  const long = '一张名字长到写不下的唱片，它自己也知道，可还是要把整句话说完，说到封面的边上，再绕回来，从头说起，一直说到有人把它翻过去为止，才肯停下来歇一口气，然后又接着往下说';
  const longer = 'A record with a name so long that it knows as much itself, and still means to get to the end of the sentence before it lets anybody turn it over';
  const wide = '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400"><rect width="800" height="400" fill="#7a4"/><circle cx="60" cy="60" r="40" fill="#fff"/></svg>';
  for (const f of ['wide.svg', 'tall.svg']) writeFileSync(join(at, 'public/covers', f), f === 'wide.svg' ? wide : wide.replace('width="800" height="400"', 'width="300" height="900"'));
  writeFileSync(join(at, 'public/posts/wide.svg'), wide);
  const end = [{ zh: '走', en: 'Go', end: true }], says = (...names: string[]) => Object.fromEntries(names.map((n) => [n, { lines: [{ who: 'narr', zh: '没有别的可说。', en: 'Nothing else to say.' }], choices: end }]));
  const some = (n: number) => Array.from({ length: n }, (_, i) => ({ zh: `第 ${i + 1} 句，${long.slice(0, 60)}。`, en: `Sentence ${i + 1}. ${longer}.` })), nothing = { about: undefined, how: undefined, state: undefined, facts: undefined, mine: undefined, plain: undefined };
  const much = { about: some(4), facts: Array.from({ length: 8 }, (_, i) => ({ label: { zh: `第 ${i + 1} 条资料`, en: `A fact, number ${i + 1}` }, text: { zh: long.slice(0, 50), en: longer } })), mine: some(1)[0] };
  /** Up to twenty in a room, all like one that is there: 1 has a very long name; 2 no maker, year or link, and nothing said about it; 3 a wide cover; 4 a tall one, and all there can be to say. */
  const crowd = (prefix: string, model: string, n: number, more: (i: number) => object = () => ({})) => {
    for (let i = 1; i <= n; i++) put(`works/${prefix}-9${String(i).padStart(2, '0')}.yaml`, like(model, {
      id: `${prefix}-${i}`, featured: false, title: { zh: `没上墙的第 ${i} 件`, en: `Spare number ${i}` }, image: undefined,
      ...(i === 1 ? { title: { zh: long, en: longer } } : {}), ...(i === 2 ? { links: [], by: '……', year: undefined, talk: says('start'), ...nothing } : {}), ...(i === 3 ? { image: 'wide.svg' } : {}), ...(i === 4 ? { image: 'tall.svg', ...much } : {}), ...more(i),
    }));
  };
  crowd('spare', '1-koibito-e.yaml', 17); crowd('book', 'book-1-the-trial.yaml', 16); crowd('anime', 'anime-1-tatami-galaxy.yaml', 17); crowd('paper', 'paper-2-self-control.yaml', 17, (i) => ({ talk: i === 5 ? undefined : says('start'), ...(i === 2 ? { abstract: undefined } : {}) }));
  // One project without “how”, one without “state”
  crowd('project', 'project-1-learning-ros2.yaml', 17, (i) => (i === 4 ? { how: some(3), state: some(2) } : i === 5 ? { how: undefined } : i === 6 ? { state: undefined } : {}));
  crowd('novel', 'game-1-seabed.yaml', 7); crowd('play', 'game-4-disco-elysium.yaml', 7);
  for (let i = 1; i <= 3; i++) put(`works/film-9-${i}.yaml`, like('film-1-terrorizers.yaml', { id: `film-${i}`, title: { zh: i === 1 ? '名字很长很长很长很长很长的一部电影，下集' : `第 ${i} 部`, en: i === 1 ? 'A film with an exceedingly long name, part two' : `Film ${i}` }, image: undefined, ...(i === 2 ? nothing : i === 3 ? much : {}) }));
  put('about.yaml', stringify({ ...(parse(readFileSync(join(at, 'content/about.yaml'), 'utf8')) as object), who: { zh: '在一个下雨比较多的城市念书，白天写代码，晚上听唱片，周末看电影', en: 'I study in a city where it rains a good deal, write code by day, play records by night, and see films at weekends' } }));
  put('tracks.yaml', '[]\n');
  const head = (zh: string, en: string, date: string, more = '') => `---\ntitle: { zh: ${zh}, en: ${en} }\ndate: "${date}"\n${more}---\n`;
  put('posts/both.zh.md', `${head('两种语言', 'In both', '2027-01-15')}第一段。\n\n## 小标题\n\n![一张图](wide.svg)\n\n<b>不是粗体</b>\n`); put('posts/both.en.md', `${head('两种语言', 'In both', '2027-01-15')}The first paragraph.\n`);
  put('posts/only-zh.zh.md', `${head('只有中文', 'Only in Chinese', '2027-02', 'image: wide.svg\n')}正文。\n`); put('posts/only-en.en.md', `${head('只有英文', 'Only in English', '2026')}Words.\n`);
}

export default defineConfig(({ command, isPreview }) => {
  if (command === 'build' && !isPreview) fill();
  return { root, base: './', publicDir: join(at, 'public'), cacheDir: 'node_modules/.vite-stress', plugins: [ashorePlugin('https://stress.test/', at)], build: { target: 'es2022', outDir: 'node_modules/.ashore-stress-dist', emptyOutDir: true } };
});
