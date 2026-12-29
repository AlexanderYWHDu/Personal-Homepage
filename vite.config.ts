import { defineConfig } from 'vitest/config';
import { contentPlugin } from './src/content/plugin.ts';

/** Where the site lives. A new address only has to be changed here. */
const SITE = 'https://alexanderywhdu.github.io/Personal-Homepage/';

export default defineConfig({
  base: './',
  plugins: [contentPlugin(), { name: 'site-address', transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('%SITE%', SITE) } }],
  build: { target: 'es2022' },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
