import type { Page } from '@playwright/test';

export const btn = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });

/** Listens to 《恋人へ》 up to its choices, by keyboard only. */
export async function openAlbumToEnd(page: Page): Promise<void> {
  await page.goto('/?place=record-shop&lang=zh');
  await page.keyboard.press('ArrowLeft');
  await page.getByTestId('near').getByRole('button', { name: '《恋人へ》' }).press('Enter');
  for (let i = 0; i < 4; i++) await page.keyboard.press('Space');
}

/** Choices ignore the mouse for a moment after they appear. */
export const settle = (page: Page) => page.waitForTimeout(450);

/** Goes on until the choices are showing. */
export async function readToEnd(page: Page, lang = 'zh'): Promise<void> {
  const on = btn(page, lang === 'zh' ? '往下听' : 'Go on');
  await page.getByTestId('choices').getByRole('button').first().waitFor();
  while (await on.isVisible()) await on.click();
  await settle(page);
}

export async function skipToShore(page: Page): Promise<void> {
  await page.goto('/?lang=zh');
  await btn(page, '醒来').click();
  await btn(page, '跳过').click();
  await page.getByTestId('near').getByRole('button', { name: '海' }).waitFor();
}

export async function openMap(page: Page): Promise<void> {
  if (!page.url().startsWith('http')) await page.goto('/?place=record-shop&lang=zh');
  await btn(page, '地图').click();
  await page.getByTestId('map').waitFor();
}

export const choose = (page: Page, name: string) => page.getByTestId('choices').getByRole('button', { name }).click();

/** Finds the record shop's key the way a visitor would. */
export async function takeKey(page: Page, dismiss = true): Promise<void> {
  await openAlbumToEnd(page);
  await settle(page);
  await choose(page, '放回墙上。');
  await page.getByTestId('turn-right').click();
  await page.getByTestId('near').getByRole('button', { name: '爵士' }).click();
  for (const pick of ['你一晃就响。', '我能看看里面吗？', '收好钥匙。']) { await readToEnd(page); await choose(page, pick); }
  if (!dismiss) return;
  await btn(page, '收好').click();
  await readToEnd(page);
}

/** Starts from a save that already holds these keys. Call before the first goto. */
export const preload = (page: Page, keys: string[], seen: string[] = [], visited?: string[]) => page.addInitScript((save) => {
  if (!localStorage.getItem('offshore.v1')) localStorage.setItem('offshore.v1', save);
}, JSON.stringify({ v: 1, started: true, seen, keys, visited, lang: 'zh', sound: false, paint: true }));
