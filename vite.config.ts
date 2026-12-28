import { defineConfig } from 'vitest/config';
import { contentPlugin } from './src/content/plugin.ts';

export default defineConfig({
  base: './',
  plugins: [contentPlugin()],
  build: { target: 'es2022' },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
