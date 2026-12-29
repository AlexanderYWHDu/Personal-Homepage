import { signal } from '@preact/signals';
import { beforeEach, expect, test } from 'vitest';
import { createPlayer, follow, type Player } from '../../src/audio/player.ts';

/** Stands in for the browser's audio element: writes down what it is told, and lets a test decide how it goes. */
class Fake extends EventTarget {
  did: string[] = []; duration = NaN; currentTime = 0; paused = true; ended = false; private url = ''; plays: { ok(): void; fail(): void }[] = [];
  get src() { return this.url; } set src(v: string) { this.url = v; this.did.push(`src ${v}`); }
  play() { this.did.push('play'); this.paused = false; return new Promise<void>((ok, no) => this.plays.push({ ok, fail: () => no(new Error('no')) })); }
  pause() { this.did.push('pause'); this.paused = true; } load() { this.did.push('load'); } removeAttribute(n: string) { if (n === 'src') this.url = ''; }
  say(e: string) { this.dispatchEvent(new Event(e)); }
}
let made: Fake[], ends: boolean[], outside: boolean[], p: Player;
const settle = () => new Promise((ok) => setTimeout(ok, 0));
beforeEach(() => { made = []; ends = []; outside = []; p = createPlayer({ done: (ok) => ends.push(ok), outside: (on) => outside.push(on) }, () => { const f = new Fake(); made.push(f); return f as unknown as HTMLAudioElement; }); });

test('点播放之前不建 Audio，也不下载；停一个没开始的也没事', () => { p.stop(); p.run(false); p.seek(3); expect(made).toEqual([]); p.load('a.mp3'); expect(made).toHaveLength(1); expect(made[0]!.src).toBe('a.mp3'); });
test('换一首时前一首停下，只用一个播放器，进度从头算', () => {
  p.load('a.mp3'); p.run(true); const f = made[0]!; f.duration = 28; f.say('loadedmetadata'); f.currentTime = 12; f.say('timeupdate'); expect(p.clock.value).toEqual({ at: 12, length: 28 });
  p.load('b.mp3'); expect(made).toHaveLength(1); expect(f.did.slice(-2)).toEqual(['pause', 'src b.mp3']); expect(p.clock.value).toEqual({ at: 0, length: 0 });
});
test('停了、暂停了、换了以后，晚到的 play 失败不算新的结束', async () => {
  p.load('a.mp3'); p.run(true); const f = made[0]!; p.run(false); f.plays[0]!.fail(); await settle(); expect(ends).toEqual([]);
  p.run(true); p.load('b.mp3'); p.run(true); f.plays[1]!.fail(); await settle(); expect(ends).toEqual([]);
  p.stop(); f.plays[2]!.fail(); f.say('error'); await settle(); expect(ends).toEqual([]);
});
test('播完 done(true)；文件坏了、浏览器不让放 done(false)，只说一次', async () => {
  p.load('a.mp3'); p.run(true); const f = made[0]!; f.say('ended'); expect(ends).toEqual([true]);
  p.load('b.mp3'); p.run(true); f.say('error'); f.plays[1]!.fail(); await settle(); expect(ends).toEqual([true, false]);
  p.load('c.mp3'); p.run(true); f.plays[2]!.fail(); await settle(); expect(ends).toEqual([true, false, false]);
});
test('真有声音才算在响：读着、卡住、停下、放完都不算', () => {
  p.load('a.mp3'); p.run(true); const f = made[0]!; expect(p.sounding.value).toBe(false); f.say('playing'); expect(p.sounding.value).toBe(true); f.say('waiting'); expect(p.sounding.value).toBe(false); f.say('playing');
  p.run(false); expect(p.sounding.value).toBe(false); f.say('playing'); expect(p.sounding.value).toBe(false); p.run(true); f.say('playing'); p.load('b.mp3'); expect(p.sounding.value).toBe(false); p.run(true); f.say('playing'); f.say('ended'); expect(p.sounding.value).toBe(false);
});
test('别处按的暂停和播放（耳机、系统）说一声；自己按的、放完时顺带的不说', () => {
  p.load('a.mp3'); p.run(true); const f = made[0]!; f.say('play'); f.say('playing'); f.pause(); f.say('pause'); expect(outside).toEqual([false]); expect(p.sounding.value).toBe(false);
  f.paused = false; f.say('play'); expect(outside).toEqual([false, true]); f.say('playing'); expect(p.sounding.value).toBe(true);
  p.run(false); p.run(true); f.say('pause'); f.say('play'); p.load('b.mp3'); p.run(true); f.say('pause'); expect(outside).toHaveLength(2);        // told late, after the next order
  f.paused = true; f.ended = true; f.say('pause'); f.say('ended'); expect(outside).toHaveLength(2); expect(ends).toEqual([true]);
  p.stop(); f.paused = false; f.say('play'); expect(outside).toHaveLength(2);
});
test('拖动进度不会跑出这首曲子', () => { p.load('a.mp3'); const f = made[0]!; f.duration = 28; f.say('loadedmetadata'); p.seek(12); expect(f.currentTime).toBe(12); expect(p.clock.value.at).toBe(12); p.seek(99); expect(f.currentTime).toBe(28); });
test('没有长度的流不算有进度', () => { p.load('a.mp3'); const f = made[0]!; f.duration = Infinity; f.say('loadedmetadata'); f.say('timeupdate'); expect(p.clock.value.length).toBe(0); });
test('跟着选的曲子走：换曲重新读，暂停再放不重新读，停了再放同一首要重新读', () => {
  const track = signal<{ id: string; on: boolean } | null>(null), told: string[] = [], note = (s: string) => () => { told.push(s); };
  follow(track, (id) => `songs/${id}.mp3`, { clock: p.clock, sounding: p.sounding, load: (u) => { told.push(u); }, run: (yes) => { told.push(yes ? 'on' : 'off'); }, seek() {}, stop: note('stop') }); told.length = 0;
  track.value = { id: 'a', on: true }; track.value = { id: 'a', on: false }; track.value = { id: 'a', on: true }; track.value = { id: 'b', on: true }; track.value = null; track.value = { id: 'b', on: true };
  expect(told).toEqual(['songs/a.mp3', 'on', 'off', 'on', 'songs/b.mp3', 'on', 'stop', 'songs/b.mp3', 'on']);
});
