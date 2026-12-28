import { beforeAll, describe, expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import type { Room } from '../../src/rooms/types.ts';
import { stubDocument, trackDisposals } from './scene.ts';

const content = validate(readContentDir('content')).content!;
const albums = content.works.filter((w) => w.room === 'record-shop' && w.featured);
let build: typeof import('../../src/rooms/record-shop.ts').buildRecordShop;
let room: Room;

beforeAll(async () => {
  stubDocument();
  ({ buildRecordShop: build } = await import('../../src/rooms/record-shop.ts'));
  room = build(albums);
});

describe('唱片店', () => {
  test('四个朝向', () => expect(room.views.map((v) => v.name)).toEqual(['north', 'east', 'south', 'west']));

  test('每个热点都有对应的对话和名字', () => {
    for (const h of room.hotspots) {
      expect(content.talks).toHaveProperty([h.userData.talk]);
      const [kind] = h.userData.talk.split(':');
      if (kind !== 'work' && h.userData.talk !== 'record-shop:keeper') expect(content.ui).toHaveProperty([h.userData.talk]);
    }
  });

  test('每个朝向至少两个热点', () => {
    for (let v = 0; v < 4; v++) expect(room.hotspots.filter((h) => h.userData.view === v).length).toBeGreaterThanOrEqual(2);
  });

  test('只有重点唱片上西墙', () => {
    const r = build([...albums, { ...albums[0]!, id: 'extra', featured: false }]);
    expect(r.hotspots.filter((h) => h.userData.talk.startsWith('work:')).map((h) => h.userData.view)).toEqual([3, 3, 3]);
  });

  test('开了减弱动态效果，时间过去画面不动', () => {
    const pose = () => { const out: number[] = []; room.scene.updateMatrixWorld(true); room.scene.traverse((o) => out.push(...o.matrixWorld.elements)); return out; };
    room.update(1.3, { calm: true, talking: false }); const a = pose();
    room.update(9.1, { calm: true, talking: false });
    expect(pose()).toEqual(a);
  });

  test('dispose 释放全部几何体和材质', () => {
    const left = trackDisposals(room.scene);
    room.dispose();
    expect(left()).toEqual([]);
  });
});
