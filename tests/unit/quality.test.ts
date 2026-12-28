import { expect, test, vi } from 'vitest';
import { createGovernor, LEVELS } from '../../src/stage/quality.ts';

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
