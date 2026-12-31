import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import { ashorePlugin } from '../../src/ashore/plugin.ts';
import { contentPlugin } from '../../src/content/plugin.ts';
import { editPlugin } from '../../tools/edit/plugin.ts';
import { DESK, PORT } from './desk.ts';

// The editor at work on a copy of the content, with a history of its own. The real content/ is never touched.
rmSync(DESK, { recursive: true, force: true }); mkdirSync(DESK, { recursive: true });
cpSync('content', join(DESK, 'content'), { recursive: true }); for (const d of ['covers', 'posts']) cpSync(`public/${d}`, join(DESK, 'public', d), { recursive: true });
writeFileSync(join(DESK, '.gitignore'), '.edits\n');
const git = (...a: string[]) => execFileSync('git', a, { cwd: DESK });
git('init', '-q'); git('config', 'user.name', 'n'); git('config', 'user.email', 'a@b.c'); git('config', 'core.autocrlf', 'false'); git('add', '-A'); git('commit', '-qm', 'x');

export default defineConfig({
  cacheDir: `${DESK}-cache`, server: { port: PORT, strictPort: true },
  plugins: [contentPlugin(DESK, true), ashorePlugin('https://x.test/', DESK), editPlugin({ root: DESK, host: `localhost:${PORT}` })],
});
