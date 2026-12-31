import { resolveConfig } from 'vite';
import { expect, test } from 'vitest';

const names = async (command: 'build' | 'serve') => (await resolveConfig({ configFile: 'vite.config.ts', logLevel: 'silent' }, command)).plugins.map((p) => p.name);
// What has been built is looked through by scripts/check-size.mjs, after the build
test('编辑页只在开发的时候有', async () => {
  expect(await names('serve')).toContain('offshore-edit'); expect(await names('build')).not.toContain('offshore-edit');
});
