import { beforeEach, expect, test, vi } from 'vitest';
import { createTide } from '../../src/audio/tide.ts';

const calls: string[] = [];
let allowed = true;
class FakeAudio {
  sampleRate = 10; destination = {};
  state = allowed ? 'running' : 'suspended';
  constructor() { calls.push('new'); }
  node() { const n = { connect: (to: unknown) => to, start() {}, frequency: { value: 0 }, gain: { value: 0 } }; return n; }
  createBuffer() { return { getChannelData: () => new Float32Array(40) }; }
  createBufferSource() { return this.node(); } createBiquadFilter() { return this.node(); }
  createGain() { return this.node(); } createOscillator() { return this.node(); }
  async resume() { calls.push('resume'); if (allowed) this.state = 'running'; } async suspend() { calls.push('suspend'); }
}
const gestures = new EventTarget();
beforeEach(() => {
  calls.length = 0; allowed = true;
  vi.stubGlobal('AudioContext', FakeAudio);
  vi.stubGlobal('navigator', { userActivation: { hasBeenActive: true } });
  vi.stubGlobal('addEventListener', gestures.addEventListener.bind(gestures));
  vi.stubGlobal('removeEventListener', gestures.removeEventListener.bind(gestures));
});

test('没打开过就不创建声音', () => { createTide().set(false); expect(calls).toEqual([]); });
test('开、关、再开，只创建一次', () => { const t = createTide(); t.set(true); t.set(false); t.set(true); expect(calls).toEqual(['new', 'suspend', 'resume']); });
test('存档里开着潮声，等到浏览器真的放行才算数', async () => {
  vi.stubGlobal('navigator', { userActivation: { hasBeenActive: false } });
  const gesture = async (type: string) => { gestures.dispatchEvent(new Event(type)); await Promise.resolve(); await Promise.resolve(); };
  createTide().set(true); expect(calls).toEqual([]);
  await gesture('pointerdown'); expect(calls).toEqual([]);              // a finger going down is not yet permission
  allowed = false; await gesture('touchend'); expect(calls).toEqual(['new', 'resume']);
  allowed = true; await gesture('click'); expect(calls).toEqual(['new', 'resume', 'resume']);
  await gesture('click'); expect(calls).toHaveLength(3);
});
test('还没响就关掉，之后点击也不会响', async () => {
  vi.stubGlobal('navigator', { userActivation: { hasBeenActive: false } });
  const t = createTide(); t.set(true); t.set(false);
  gestures.dispatchEvent(new Event('click')); expect(calls).toEqual([]);
});
