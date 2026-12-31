import { expect, test, type Page } from '@playwright/test';
import { articles } from '../../src/ashore/articles.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';

const site = validate(readContentDir('content')).content!, english = articles(site).find((o) => o.body.zh === undefined)!;
const at = (page: Page) => { const u = new URL(page.url()); return u.pathname + u.search + u.hash; };
const reads = (page: Page) => page.evaluate(() => document.documentElement.lang);
const asked = (page: Page) => page.evaluate(() => localStorage.getItem('offshore.lang'));
const button = (page: Page, name: string) => page.getByRole('link', { name, exact: true });
const notice = (page: Page) => page.locator('.also-in');
/** From somewhere that is not this site. */
const arrive = async (page: Page, url: string) => { await page.goto('about:blank'); await page.goto(url); };
const READER = { locale: 'en-US', timezoneId: 'America/Chicago' };

test.describe('英文浏览器', () => {
  test.use(READER);
  test('主页自己换成英文，不多一条后退，# 和 ? 都带着', async ({ page }) => {
    await page.goto('/ashore/'); await expect(page).toHaveURL(/5191\/ashore\/en\/$/); expect(await reads(page)).toBe('en');
    const plain = await page.context().newPage(); await plain.goto('/ashore/en/'); expect(await page.evaluate(() => history.length)).toBe(await plain.evaluate(() => history.length));
    await arrive(page, '/ashore/?from=a#now'); await expect.poll(() => at(page)).toBe('/ashore/en/?from=a#now');
    expect(await asked(page)).toBe(null);                                                    // guessed, not chosen
  });
  test('点过“中文”就算选了，以后从外面来也是中文，游戏也是', async ({ page }) => {
    await page.goto('/ashore/'); await expect(page).toHaveURL(/\/en\/$/); await button(page, '中文').first().click(); await expect(page).toHaveURL(/5191\/ashore\/$/); expect(await asked(page)).toBe('zh');
    await arrive(page, '/ashore/en/'); await expect(page).toHaveURL(/5191\/ashore\/$/);
    await page.goto('/'); await expect(page.getByTestId('lang')).toHaveText('English');
  });
  test('按后退回主页，停在原来那种语言', async ({ page }) => {
    await page.goto('/ashore/en/'); await page.goto('/ashore/record-shop/'); await page.locator('.bar .home').click();
    await expect(page).toHaveURL(/5191\/ashore\/$/); await page.waitForTimeout(150); await expect(page).toHaveURL(/5191\/ashore\/$/);             // from inside
    await page.goto('/ashore/writing/'); await page.goBack(); await expect(page).toHaveURL(/5191\/ashore\/$/); await page.waitForTimeout(150); await expect(page).toHaveURL(/5191\/ashore\/$/);
  });
  test('房间页不换，说一声有英文版；点了带着 #，也算选过', async ({ page }) => {
    await page.goto('/ashore/record-shop/#the-unattended'); await expect(notice(page)).toBeVisible(); await expect(notice(page)).toHaveText('This page is also in English'); expect(at(page)).toBe('/ashore/record-shop/#the-unattended');
    await notice(page).getByRole('link').click(); await expect.poll(() => at(page)).toBe('/ashore/en/record-shop/#the-unattended'); expect(await asked(page)).toBe('en'); await expect(notice(page)).toBeHidden();
  });
  test('没有存档的游戏是英文；从 ?lang= 进来只管这一次', async ({ page }) => {
    await page.goto('/'); await expect(page.getByTestId('lang')).toHaveText('中文');
    await page.goto('/?lang=zh&place=record-shop'); await expect.poll(() => reads(page)).toBe('zh-CN'); expect(await asked(page)).toBe(null); expect(await page.evaluate(() => JSON.parse(localStorage.getItem('offshore.v1')!).lang)).toBe(null);
  });
  test('链接里的语言，点过按钮就从网址里去掉，别的留着，刷新也不变回去', async ({ page }) => {
    await page.goto('/?lang=zh&from=a'); await page.getByTestId('lang').click(); await expect.poll(() => at(page)).toBe('/?from=a'); expect(await asked(page)).toBe('en');
    await page.reload(); await expect(page.getByTestId('lang')).toHaveText('中文'); await arrive(page, '/ashore/'); await expect(page).toHaveURL(/\/en\/$/);
  });
});
for (const [reader, at_, other] of [[READER, '', 'zh'], [{ locale: 'zh-CN', timezoneId: 'Asia/Shanghai' }, 'en/', 'en']] as const) test.describe(`读 ${reader.locale} 的人`, () => {
  test.use(reader);
  test('那一行“也有另一种语言”在每一种页上都看得清', async ({ page }) => {
    const both = articles(site).find((o) => o.body.zh !== undefined && o.body.en !== undefined)!;
    for (const path of ['record-shop/', 'arcade/', 'writing/', `writing/${both.id}/`, 'about/']) {
      await page.goto(`/ashore/${at_}${path}`); expect(await reads(page), path).toMatch(new RegExp(`^${other}`)); await expect(notice(page), path).toBeVisible();
      const ratio = await notice(page).getByRole('link').evaluate((a) => {
        const light = (c: string) => { const [r, g, b] = c.match(/[\d.]+/g)!.slice(0, 3).map((n) => { const v = Number(n) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }) as [number, number, number]; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const [x, y] = [light(getComputedStyle(a).color), light(getComputedStyle(a.closest('.also-in')!).backgroundColor)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05);
      });
      expect(ratio, path).toBeGreaterThanOrEqual(4.5);
    }
  });
});
test.describe('英文浏览器，人在上海', () => {
  test.use({ locale: 'en-US', timezoneId: 'Asia/Shanghai' });
  test('用中文', async ({ page }) => { await page.goto('/ashore/en/'); await expect(page).toHaveURL(/5191\/ashore\/$/); });
});
test.describe('中文浏览器，人在美国', () => {
  test.use({ locale: 'zh-CN', timezoneId: 'America/Chicago' });
  test('主页换成中文；游戏里点了 English，这边也跟着', async ({ page }) => {
    await page.goto('/ashore/en/'); await expect(page).toHaveURL(/5191\/ashore\/$/);
    await page.goto('/'); await page.getByTestId('lang').click(); await expect(page.getByTestId('lang')).toHaveText('中文'); await arrive(page, '/ashore/'); await expect(page).toHaveURL(/\/en\/$/);
  });
  test('浏览器不让存，点过 English 以后一直是英文', async ({ page }) => {
    const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message));
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('no'); } }));
    await page.goto('/ashore/'); await button(page, 'English').first().click(); await expect(page).toHaveURL(/\/ashore\/en\/$/);
    await page.locator('.thing[data-room="record-shop"] .tag').click(); await expect.poll(() => at(page)).toMatch(/^\/ashore\/en\/record-shop\//);
    await page.locator('.bar .home').click(); await expect(page).toHaveURL(/\/ashore\/en\/$/); await page.reload(); await page.waitForTimeout(150); await expect(page).toHaveURL(/\/ashore\/en\/$/); expect(bad).toEqual([]);
  });
  test('从英文的游戏点过来，停在英文', async ({ page }) => {
    await page.goto('/?lang=en'); await page.locator('a[href*="ashore/en/"]').first().click(); await expect(page).toHaveURL(/\/ashore\/en\/$/); await page.waitForTimeout(150); await expect(page).toHaveURL(/\/ashore\/en\/$/);
  });
  test('页是中文，或者正文只有英文，就不说有中文版', async ({ page }) => {
    await page.goto('/ashore/record-shop/'); await expect(notice(page)).toBeHidden(); await page.goto('/ashore/en/record-shop/'); await expect(notice(page)).toHaveText('这一页有中文版'); await expect(notice(page)).toBeVisible();
    await page.goto(`/ashore/en/writing/${english.id}/`); await expect(notice(page)).toHaveCount(0);
  });
});
test.describe('爬虫', () => { test.use({ ...READER, userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' }); test('停在原页', async ({ page }) => { await page.goto('/ashore/'); await page.waitForTimeout(150); await expect(page).toHaveURL(/5191\/ashore\/$/); }); });
test.describe('没有 JavaScript 时', () => { test.use({ ...READER, javaScriptEnabled: false }); test('停在原页，也没有多出来的那一行', async ({ page }) => { await page.goto('/ashore/'); await expect(page).toHaveURL(/5191\/ashore\/$/); await page.goto('/ashore/record-shop/'); await expect(notice(page)).toBeHidden(); }); });
