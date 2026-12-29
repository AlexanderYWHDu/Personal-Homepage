import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import { COAST, doorTo, fixAt, HALL, pathTo } from '../../src/ui/chart.ts';

const print = (d: string) => createHash('sha256').update(d).digest('hex').slice(0, 16);

test('地上的海岸线和第三期一模一样', () => {
  expect([COAST.depths.join('|'), COAST.land, COAST.south, COAST.starboard, COAST.port].map(print))
    .toEqual(['42f31f4b8a610a74', '47a69802f07a7af3', '11b38eccb891a425', 'd9ad4c0837da42c5', 'adc82ed7590dab91']);
  expect(print([[38, 32], [62, 37], [38, 56], [63, 61]].map(([x, y]) => pathTo([50, 82], [x!, y!])).join('|'))).toBe('df96971f82afcde4');
});
test('走廊两边和两头各有短线通出去', () => {
  const right = HALL.x + HALL.w, foot = HALL.y + HALL.h;
  expect(doorTo([34, 40])).toBe(`M${HALL.x} 40H36.2`); expect(doorTo([66, 40])).toBe(`M${right} 40H63.8`);
  expect(doorTo([50, 14])).toBe(`M50 ${HALL.y}V22`); expect(doorTo([50, 90])).toBe(`M50 ${foot}V87.4`);
});

const deg = (s: string) => { const [, d, m] = /^(\d+)°(\d\d\.\d{3})′$/.exec(s)!; expect(Number(m)).toBeLessThan(60); return Number(d) + Number(m) / 60; };
test('坐标一秒一变，速度是四节，一直在那条水道里', () => {
  const t0 = Date.UTC(2026, 11, 29), HOUR = 3_600_000; let laps = 0;
  for (let i = 0; i < 500; i++) {
    const t = t0 + i * 365 * 24 * HOUR / 500 + i * 77, a = fixAt(t), south = deg(a.lat), west = deg(a.lon), later = deg(fixAt(t + HOUR).lat);
    expect(south).toBeGreaterThanOrEqual(5); expect(south).toBeLessThanOrEqual(55); expect(west).toBeGreaterThanOrEqual(115); expect(west).toBeLessThanOrEqual(122);
    if (later > south) laps++; else expect((south - later) * 60).toBeCloseTo(4, 1);
    expect(fixAt(t + 1000)).not.toEqual(a);
  }
  expect(laps).toBeLessThan(5); expect(new Set(Array.from({ length: 12 }, (_, i) => fixAt(t0 + i * 32 * 24 * HOUR).lon)).size).toBeGreaterThan(9);
});
test('尾流从南岸开始，不穿过岸边的名字', () => {
  expect(COAST.wake).toHaveLength(3);
  for (const d of COAST.wake) for (const part of d.split('M').filter(Boolean)) { const ys = [...part.matchAll(/-?[\d.]+ (-?[\d.]+)/g)].map((m) => Number(m[1])); expect(ys[0]).toBeGreaterThan(87); expect(Math.min(...ys)).toBeGreaterThan(87); expect(Math.max(...ys)).toBeGreaterThan(ys[0]! + 5); }
});
