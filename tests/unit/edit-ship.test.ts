import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { resolveConfig } from 'vite';
import { expect, test } from 'vitest';

const names = async (command: 'build' | 'serve') => (await resolveConfig({ configFile: 'vite.config.ts', logLevel: 'silent' }, command)).plugins.map((p) => p.name);
test('编辑页只在开发的时候有', async () => {
  expect(await names('serve')).toContain('offshore-edit'); expect(await names('build')).not.toContain('offshore-edit');
});
test.runIf(existsSync('dist'))('构建出来的网站里没有编辑页', () => {
  const all = readdirSync('dist', { recursive: true, encoding: 'utf8' });
  expect(all.filter((f) => /(^|[\\/])edit([\\/.]|$)/.test(f))).toEqual([]);
  for (const f of all.filter((n) => /\.(html|js|css|xml|json)$/.test(n))) expect(readFileSync(join('dist', f), 'utf8'), f).not.toMatch(/\/edit\/api|offshore-edit|【待译】/);
});
