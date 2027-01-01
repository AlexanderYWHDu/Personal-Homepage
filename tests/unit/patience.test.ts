import { expect, test, vi } from 'vitest';
import { patiently } from '../../src/stage/patience.ts';

test('头几次落空，后来有了：给出来，不再问', async () => {
  vi.useFakeTimers(); let asked = 0; const got = patiently(() => ++asked < 4 ? null : 'yes', true);
  await vi.advanceTimersByTimeAsync(10_000); expect(await got).toBe('yes'); expect(asked).toBe(4); vi.useRealTimers();
});
test('一直没有：四秒以内死心', async () => {
  vi.useFakeTimers(); let asked = 0, done = false; const got = patiently(() => { asked++; return null; }, true).then((o) => { done = true; return o; });
  await vi.advanceTimersByTimeAsync(3000); expect(done).toBe(false); await vi.advanceTimersByTimeAsync(1000); expect(done).toBe(true); expect(await got).toBeNull(); expect(asked).toBeGreaterThan(5); vi.useRealTimers();
});
test('浏览器根本没有这个本事：只问一次，不等', async () => { let asked = 0; expect(await patiently(() => { asked++; return null; }, false)).toBeNull(); expect(asked).toBe(1); });
