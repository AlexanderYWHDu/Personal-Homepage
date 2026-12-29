import { expect, test } from 'vitest';
import { blocks } from '../../src/ui/Letter.tsx';

test('小标题、分段、斜体；别的符号原样留着', () => {
  expect(blocks('## One\n\nIn *Republic*, 2 * 3.\n\nTwo¹')).toEqual([
    { head: true, runs: [{ text: 'One', italic: false }] },
    { head: false, runs: [{ text: 'In ', italic: false }, { text: 'Republic', italic: true }, { text: ', 2 * 3.', italic: false }] },
    { head: false, runs: [{ text: 'Two¹', italic: false }] }]);
});
test('段里的换行留着；Windows 的换行和首尾空行不多出段落', () => {
  expect(blocks('\r\nA\r\nB\r\n\r\n\r\nC\r\n').map((b) => b.runs.map((r) => r.text).join(''))).toEqual(['A\nB', 'C']);
  expect(blocks('')).toEqual([]);
});
test('斜体后面可以紧跟别的字；单独的星号不算', () => {
  expect(blocks('*game*s and *a*, 5* or #1')[0]!.runs).toEqual([{ text: 'game', italic: true }, { text: 's and ', italic: false }, { text: 'a', italic: true }, { text: ', 5* or #1', italic: false }]);
});
