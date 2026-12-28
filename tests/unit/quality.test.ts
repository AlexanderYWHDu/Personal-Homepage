import { expect, test, vi } from 'vitest';
import { createGovernor, LEVELS, renderSize } from '../../src/stage/quality.ts';

const gov = (ms: number) => createGovernor(ms, () => {});
const feed = (g: ReturnType<typeof gov>, ms: number, count: number, visible = true) => { for (let i = 0; i < count; i++) g.frame(ms, visible); };

test('持续掉帧才降一档', () => { const g = gov(18); feed(g, 25, 179); expect(g.level).toBe(0); feed(g, 25, 1); expect(g.level).toBe(1); });
test('流畅时不降', () => { const g = gov(18); feed(g, 16.7, 1000); expect(g.level).toBe(0); });
test('偶尔一帧慢不算', () => { const g = gov(18); for (let i = 0; i < 20; i++) { feed(g, 16, 89); feed(g, 80, 1); } expect(g.level).toBe(0); });
test('卡一小段又恢复不算', () => { const g = gov(18); for (let i = 0; i < 5; i++) { feed(g, 25, 90); feed(g, 16.7, 90); } expect(g.level).toBe(0); });
test('后台限速不降档', () => { const g = gov(18); feed(g, 500, 200); feed(g, 25, 200, false); expect(g.level).toBe(0); });
test('切走再回来重新计', () => { const g = gov(18); feed(g, 25, 170); g.frame(25, false); feed(g, 25, 170); expect(g.level).toBe(0); });
test('最低档不再下降', () => { const g = gov(18); feed(g, 60, 2000); expect(g.level).toBe(LEVELS.length - 1); });
test('降档时通知', () => { const f = vi.fn(); const g = createGovernor(18, f); feed(g, 25, 180); expect(f).toHaveBeenCalledExactlyOnceWith(1); });
test('小窗口按原尺寸画', () => expect(renderSize(883, 720, 1, 1)).toEqual([883, 720]));
test('高分屏不按物理像素画', () => expect(renderSize(400, 300, 3, 1)).toEqual([400, 300]));
test('大窗口画的像素有上限，长宽比不变', () => {
  const [w, h] = renderSize(1460, 1080, 1, 1);
  expect(w * h).toBeLessThanOrEqual(1_000_000); expect(w * h).toBeGreaterThan(950_000); expect(w / h).toBeCloseTo(1460 / 1080, 2);
});
test('降档在上限之内继续缩小', () => { const [w] = renderSize(1460, 1080, 1, 0.8); expect(w).toBeCloseTo(renderSize(1460, 1080, 1, 1)[0] * 0.8, -1); });
test('再小也至少一个像素', () => expect(renderSize(1, 1, 1, 0.65)).toEqual([1, 1]));
