import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import { COAST, doorTo, HALL, pathTo } from '../../src/ui/chart.ts';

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
