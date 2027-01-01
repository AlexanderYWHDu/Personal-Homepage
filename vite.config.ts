import { defineConfig } from 'vitest/config';
import { ashorePlugin } from './src/ashore/plugin.ts';
import { contentPlugin } from './src/content/plugin.ts';
import { editPlugin } from './tools/edit/plugin.ts';

/** Where the site lives. A new address only has to be changed here. */
const SITE = 'https://alexanderywhdu.github.io/Personal-Homepage/';

export default defineConfig({
  base: './',
  plugins: [contentPlugin(), { name: 'site-address', transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('%SITE%', SITE) } }, ashorePlugin(SITE), editPlugin()],
  build: { target: 'es2022', rolldownOptions: { input: { main: 'index.html' } } },
  test: { include: ['tests/unit/**/*.test.{ts,tsx}'], testTimeout: 30_000 },      // following light through a room takes GitHub's machine several times as long as a laptop
});
