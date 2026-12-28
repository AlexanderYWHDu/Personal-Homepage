import { beforeAll, expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import type * as Shore from '../../src/rooms/shore.ts';
import { stubDocument, trackDisposals } from './scene.ts';

const content = validate(readContentDir('content')).content!;
let shore: typeof Shore;
beforeAll(async () => { stubDocument(); shore = await import('../../src/rooms/shore.ts'); });

test('岸边一个朝向，三样东西', () => {
  const r = shore.buildShore([]);
  expect(r.views.map((v) => v.name)).toEqual(['shore']);
  expect(r.hotspots.map((h) => h.userData)).toEqual(['sea', 'rocks', 'lamps'].map((id) => ({ talk: `shore:${id}`, view: 0 })));
});

test('四盏灯对应四间房，只有点亮的发光', () => {
  expect(shore.LAMPS).toEqual(content.places.filter((p) => p.id !== 'shore').map((p) => p.id));
  const glowing = (lit: string[]) => { const out: string[] = []; shore.buildShore(lit).scene.traverse((o) => { if (o.userData.glow) out.push(o.userData.glow); }); return out; };
  expect(glowing([])).toEqual([]);
  expect(glowing(['record-shop'])).toEqual(['record-shop']);
});

test('dispose 释放全部几何体和材质', () => {
  const r = shore.buildShore(['record-shop']), left = trackDisposals(r.scene);
  r.dispose();
  expect(left()).toEqual([]);
});
