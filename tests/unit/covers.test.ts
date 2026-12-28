import { expect, test } from 'vitest';
import { fit } from '../../src/rooms/covers.ts';

test('比例一致时整张都用上', () => expect(fit(800, 800, 1)).toEqual({ repeat: [1, 1], offset: [0, 0] }));
test('太宽的图裁掉左右', () => expect(fit(1200, 600, 1)).toEqual({ repeat: [0.5, 1], offset: [0.25, 0] }));
test('太高的图裁掉上下', () => expect(fit(600, 1200, 1)).toEqual({ repeat: [1, 0.5], offset: [0, 0.25] }));
test('书和海报也按自己的比例裁', () => {
  const { repeat, offset } = fit(1000, 1000, 2 / 3);
  expect(repeat[0]).toBeCloseTo(2 / 3); expect(repeat[1]).toBe(1); expect(offset[0]).toBeCloseTo(1 / 6); expect(offset[1]).toBe(0);
});
