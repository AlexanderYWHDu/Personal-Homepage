import { defineConfig } from 'vite';

// The cabinet's own test page. Built apart from the site, and into node_modules, so that nothing of it can be published.
export default defineConfig({
  root: import.meta.dirname, base: './', publicDir: false, cacheDir: '../../node_modules/.vite-shelf',
  build: { target: 'es2022', outDir: '../../node_modules/.shelf', emptyOutDir: true, rolldownOptions: { input: `${import.meta.dirname}/shelf.html` } },
});
