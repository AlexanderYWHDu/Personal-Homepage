import { beforeEach, expect, test, vi } from 'vitest';
import { createTide } from '../../src/audio/tide.ts';

const calls: string[] = [];
class FakeAudio {
  sampleRate = 10; destination = {};
  constructor() { calls.push('new'); }
  node() { const n = { connect: (to: unknown) => to, start() {}, frequency: { value: 0 }, gain: { value: 0 } }; return n; }
  createBuffer() { return { getChannelData: () => new Float32Array(40) }; }
  createBufferSource() { return this.node(); } createBiquadFilter() { return this.node(); }
  createGain() { return this.node(); } createOscillator() { return this.node(); }
  async resume() { calls.push('resume'); } async suspend() { calls.push('suspend'); }
}
const gestures = new EventTarget();
beforeEach(() => {
  calls.length = 0;
  vi.stubGlobal('AudioContext', FakeAudio);
  vi.stubGlobal('navigator', { userActivation: { hasBeenActive: true } });
  vi.stubGlobal('addEventListener', gestures.addEventListener.bind(gestures));
  vi.stubGlobal('removeEventListener', gestures.removeEventListener.bind(gestures));
});

test('没打开过就不创建声音', () => { createTide().set(false); expect(calls).toEqual([]); });
test('开、关、再开，只创建一次', () => { const t = createTide(); t.set(true); t.set(false); t.set(true); expect(calls).toEqual(['new', 'suspend', 'resume']); });
test('存档里开着潮声，等第一次点击才响', () => {
  vi.stubGlobal('navigator', { userActivation: { hasBeenActive: false } });
  createTide().set(true); expect(calls).toEqual([]);
  gestures.dispatchEvent(new Event('pointerdown')); gestures.dispatchEvent(new Event('keydown'));
  expect(calls).toEqual(['new']);
});
