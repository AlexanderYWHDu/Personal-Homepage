import type { Page } from '@playwright/test';

export const btn = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });

/** Listens to 《恋人へ》 up to its choices, by keyboard only. */
export async function openAlbumToEnd(page: Page): Promise<void> {
  await page.goto('/?place=record-shop&lang=zh');
  await page.keyboard.press('ArrowLeft');
  await page.getByTestId('near').getByRole('button', { name: '《恋人へ》' }).press('Enter');
  for (let i = 0; i < 4; i++) await page.keyboard.press('Space');
}
