import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { settle } from './steps.ts';

interface Words {
  wake: string; eyes: string; up: string; map: string; shop: RegExp; around: string; back: string; albums: string[]; jazzy: string;
  rattle: string; look: string; keep: string; pocket: string; on: string; lit: RegExp; resume: string; next: string;
}
const words: Record<'zh' | 'en', Words> = {
  zh: {
    wake: '醒来', eyes: '睁开眼睛。', up: '站起来。', map: '地图', shop: /唱片店/, around: '先看看别的。', back: '放回墙上。',
    albums: ['《恋人へ》', '《Ants From Up There》', '《The Unattended》'], jazzy: '爵士', rattle: '你一晃就响。', look: '我能看看里面吗？',
    keep: '收好钥匙。', pocket: '收好', on: '继续。', lit: /唱片店.*已点亮/, resume: '继续', next: '往下听',
  },
  en: {
    wake: 'Wake up', eyes: 'Open your eyes.', up: 'Get up.', map: 'Map', shop: /Record shop/, around: 'I’ll look around.', back: 'Put it back on the wall.',
    albums: ['恋人へ', 'Ants From Up There', 'The Unattended'], jazzy: 'Jazzy', rattle: 'You rattle when you move.', look: 'Can I look inside?',
    keep: 'Keep the key.', pocket: 'Put it away', on: 'Go on.', lit: /Record shop.*Lit/, resume: 'Continue', next: 'Go on',
  },
};

async function listen(page: Page, w: Words, pick: string | number): Promise<void> {
  const choices = page.getByTestId('choices').getByRole('button'), next = page.getByTestId('choices').getByRole('button', { name: w.next, exact: true });
  await choices.first().waitFor();
  while (await next.isVisible()) await next.click();
  await settle(page);
  await (typeof pick === 'number' ? choices.nth(pick) : choices.filter({ hasText: pick })).click();
}

for (const lang of ['zh', 'en'] as const) {
  test(`从醒来到点亮唱片店（${lang}）`, async ({ page }) => {
    const errors: string[] = [], w = words[lang];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    const near = (name: string) => page.getByTestId('near').getByRole('button', { name, exact: true });
    const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });

    await page.goto(`/?lang=${lang}`);
    await button(w.wake).click();
    await listen(page, w, w.eyes);
    await listen(page, w, w.up);
    await button(w.map).click();
    await button(w.shop).click();
    await listen(page, w, w.around);
    await page.getByTestId('turn-left').click();
    for (const album of w.albums) { await near(album).click(); await listen(page, w, w.back); }
    await page.getByTestId('turn-right').click();
    await near(w.jazzy).click();
    for (const pick of [w.rattle, w.look, w.keep]) await listen(page, w, pick);
    await button(w.pocket).click();
    await listen(page, w, w.on);
    await button(w.map).click();
    await expect(button(w.lit)).toBeVisible();

    await page.goto(`/?lang=${lang}`);
    await button(w.resume).click();
    await expect(button(w.lit)).toBeVisible();
    expect(errors).toEqual([]);
  });
}
