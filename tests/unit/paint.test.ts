import { expect, test } from 'vitest';
import { BRUSHES } from '../../src/stage/paint.ts';

test('大笔约是原来的一半', () => { expect(BRUSHES[0]!.long).toBeLessThanOrEqual(0.06); expect(BRUSHES[0]!.wide).toBeLessThanOrEqual(0.02); expect(BRUSHES[0]!.spare).toBeLessThan(1); });
test('一层比一层细，越细越要有理由才画', () => {
  expect(BRUSHES).toHaveLength(3);
  for (let i = 1; i < 3; i++) { const was = BRUSHES[i - 1]!, b = BRUSHES[i]!; for (const k of ['long', 'wide', 'cell', 'spare'] as const) expect(b[k], k).toBeLessThan(was[k]); expect(b.need).toBeGreaterThan(was.need); }
});
