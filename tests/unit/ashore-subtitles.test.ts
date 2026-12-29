import { expect, test } from 'vitest';
import { forward } from '../../src/ashore/client/subtitles.ts';

test('一句一句往下，最后一句以后从头来', () => expect([forward(0, 3), forward(1, 3), forward(2, 3), forward(0, 1)]).toEqual([1, 2, 0, 0]));
