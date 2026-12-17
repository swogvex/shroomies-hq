import { test, expect } from '@playwright/test';
import { axe } from './helpers';

const era = (page: import('@playwright/test').Page) => page.evaluate(() => document.documentElement.dataset.era);

test('the era switch dresses the whole site, is kept, and works by keyboard', async ({ page }) => {
  await page.goto('/music/');
  const group = page.getByRole('group', { name: 'Dress the site in an era' });
  await expect(group.getByRole('radio', { name: 'HALO' })).toBeChecked();
  const kicker = () => page.locator('.kicker').first().evaluate((k) => getComputedStyle(k).color);
  const before = await kicker();

  await group.getByText('The Projects', { exact: true }).click();
  expect(await era(page)).toBe('projects');
  expect(await kicker()).not.toBe(before);
  await expect(group.getByText('The Projects: the red-orange of an aura')).toBeVisible();

  await page.keyboard.press('ArrowRight'); // native radio group: the next era
  expect(await era(page)).toBe('ltf');

  await page.goto('/es/stickers/'); // another page, another language: the same skin from first paint
  expect(await era(page)).toBe('ltf');
  await expect(page.getByRole('radio', { name: 'LOVER TOFU FRUIT' })).toBeChecked();
  const { violations } = await axe(page).include('[data-era-skin]').analyze();
  expect(violations).toEqual([]);
});

test('without JavaScript the switch is not shown', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/music/');
  await expect(page.locator('[data-era-skin]')).toBeHidden();
  await page.close();
});
