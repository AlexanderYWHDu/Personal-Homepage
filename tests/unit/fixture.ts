import { validate } from '../../src/content/validate.ts';
import type { Content } from '../../src/content/types.ts';

const t = (s: string) => ({ zh: s, en: `${s} (en)` });
const line = (who: string, s: string) => ({ who, ...t(s) });
const bye = { ...t('走'), end: true };
const one = (s: string) => ({ start: { lines: [line('narr', s)], choices: [bye] } });
const way = (s: string, enter: string) => ({ start: { lines: [line('narr', s)], choices: [{ ...t('去'), enter }, bye] } });

/** The smallest valid content; a fresh copy every call. */
export const files = (): Record<string, any> => structuredClone({
  'skills.yaml': [{ id: 'picky', stat: 'mind', name: t('挑剔'), cares: t('好不好'), intro: t('我很挑'), value: 4 }],
  'me.yaml': { name: 'N' },
  'about.yaml': { text: t('这个人') },
  'stats.yaml': { mind: 5, spirit: 4, body: 3, hands: 3 },
  'keepers.yaml': [{ id: 'bot', place: 'shop', name: t('机器') }],
  'places.yaml': [
    { id: 'shore', name: t('岸边'), open: true, walls: [], map: { x: 50, y: 90 } },
    { id: 'shop', name: t('店'), open: true, walls: [{ id: 'west', slots: 1, browse: 'x' }], key: 'shop-key', map: { x: 20, y: 40 } },
    { id: 'locked', name: t('锁'), open: false, walls: [{ id: 'west', slots: 2, browse: 'y' }], map: { x: 70, y: 40 } },
    { id: 'cellar', name: t('窖'), open: true, level: 'below', over: 'shop', walls: [], map: { x: 20, y: 40 } },
  ],
  'keys.yaml': [{ id: 'shop-key', place: 'shop', name: t('钥匙'), memory: t('记得') }],
  'items.yaml': [{ id: 'x', place: 'shop', name: t('物'), memory: t('记得它') }],
  'shelves/shop.yaml': { x: [{ name: t('丙') }] },
  'bottles/2.yaml': { id: 'second', needs: { hasKey: 'shop-key' }, title: t('二'), body: t('第二封') },
  'bottles/1.yaml': { id: 'first', title: t('一'), body: t('第一封') },
  'bottles/3.yaml': { id: 'third', needs: { hasItem: 'x' }, title: t('三'), body: { zh: '只有中文' } },
  'ui.yaml': { next: t('继续') },
  'contact.yaml': [],
  'works/a.yaml': {
    id: 'a', kind: 'album', room: 'shop', featured: true, title: t('甲'), by: 'A', year: 2004, image: 'a.jpg',
    links: [{ name: 'X', url: 'https://example.com/a' }], note: t('一句'),
    talk: { start: { lines: [line('narr', '一'), line('picky', '二'), line('bot', '三')], choices: [{ ...t('听'), links: true }, bye] } },
  },
  'talks/shore.yaml': {
    intro: { start: { lines: [line('narr', '醒')], choices: [bye] } },
    sea: one('海'), bottles: one('瓶子'),
  },
  'talks/shop.yaml': {
    keeper: { start: {
      lines: [line('bot', '嗨'), line('you', '嗨')],
      choices: [bye, { ...t('拿'), gives: 'shop-key', end: true, needs: { anyWork: 'shop' } }],
    } },
    x: one('x'), y: one('y'), door: one('门'), lit: one('亮'), hatch: way('暗格', 'cellar'),
  },
  'talks/cellar.yaml': { ladder: way('梯子', 'shop') },
});

export const content = (): Content => {
  const r = validate(files());
  if (!r.content) throw new Error(r.errors.join('\n'));
  return r.content;
};

/** The same island with a corridor, and at its ends two doors that need something: `aft` every key, `fore` the key that lies in `aft`. */
export const shipFiles = (): Record<string, any> => {
  const f = files(), door = (id: string, name: string, needs: object, until: object, y: number) => ({ id, name: t(name), before: { name: t('锁着的门'), until }, needs, open: true, level: 'below', walls: [], map: { x: 50, y } });
  f['places.yaml'].push(
    { id: 'corridor', name: t('走廊'), open: true, level: 'below', walls: [], map: { x: 50, y: 50 } },
    door('fore', '前舱', { hasKey: 'fore-key' }, { hasKey: 'fore-key' }, 10), door('aft', '后舱', { allKeys: true }, { been: 'aft' }, 90),
  );
  f['keys.yaml'].push({ id: 'fore-key', place: 'fore', name: t('前舱的钥匙'), memory: t('记得') });
  f['keepers.yaml'].push({ id: 'stoker', place: 'aft', name: t('炉工') });
  f['bottles/2.yaml'].needs = { hasKey: 'shop-key' };
  f['bottles/9.yaml'] = { id: 'ninth', needs: { ended: true }, title: t('九'), body: t('最后一封') };
  f['ui.yaml']['corridor:fore'] = f['ui.yaml']['corridor:aft'] = t('锁着的门');
  f['talks/corridor.yaml'] = { fore: way('前门', 'fore'), aft: way('后门', 'aft') };
  f['ui.yaml']['fore:log'] = t('日志');
  f['talks/fore.yaml'] = { log: { start: { lines: [line('narr', '还剩一页')], choices: [{ ...t('翻'), page: true }, { ...t('合上'), needs: { ended: true }, end: true }, bye] } } };
  f['talks/aft.yaml'] = { keeper: { start: { lines: [line('stoker', '一')], choices: [bye] } }, last: { start: { lines: [line('narr', '瓶子')], choices: [{ ...t('拿'), gives: 'fore-key', end: true }, bye] } } };
  return f;
};
export const ship = (): Content => {
  const r = validate(shipFiles());
  if (!r.content) throw new Error(r.errors.join('\n'));
  return r.content;
};
