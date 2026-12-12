import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { watch } from './helpers';

const owned = (page: import('@playwright/test').Page) => page.evaluate(() => JSON.parse(localStorage.getItem('shq:stickers') ?? '{}') as Record<string, string>);

test('the first visit finds Flash: it pops, is announced, lights the backpack dot and shows in the album', async ({ page, baseURL }) => {
  const { foreign, errors } = watch(page, new URL(baseURL!).origin);
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto('/journal/');
  await expect(page.locator('[data-sticker-pop]')).toBeVisible();
  await expect(page.locator('[data-sticker-say]')).toContainText('Flash');
  await expect(page.locator('[data-sticker-pop]')).toBeHidden({ timeout: 6000 });
  await expect(page.locator('[data-stickers-new]')).toBeVisible();
  expect(Object.keys(await owned(page))).toEqual(['flash']);

  await page.locator('[data-stickers-key]').click();
  await expect(page).toHaveURL(/\/stickers\/$/);
  const flash = page.locator('[data-slot-id="flash"]');
  await expect(flash).toHaveAttribute('data-found', '');
  await expect(flash.locator('[data-new]')).toBeVisible();
  await expect(flash.locator('img')).toHaveAttribute('src', '/stickers/flash.svg');
  await expect(page.locator('[data-slot-id="wub"] img')).toHaveAttribute('src', '/stickers/locked/wub.svg');
  await expect(page.locator('[data-score]')).toHaveText('1 / 24 · STREAK 1 / 30');
  await expect(page.locator('[data-stickers-new]')).toBeHidden();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
});

test('pages award their stickers once: the tracker, the oldest release', async ({ page }) => {
  await page.goto('/tracker/');
  await expect.poll(async () => Object.keys(await owned(page)).sort()).toEqual(['flash', 'ict-lax']);
  await page.goto('/music/bubble/');
  await expect.poll(async () => Object.keys(await owned(page)).sort()).toEqual(['flash', 'ict-lax', 'real-gold']);
  await page.goto('/tracker/');
  await page.waitForTimeout(300);
  await expect(page.locator('[data-sticker-pop]')).toBeHidden(); // nothing new: no pop
});

test('a backup code round-trips into an empty browser, merges, and a broken code is refused', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/tracker/');
  await expect.poll(async () => Object.keys(await owned(page)).length).toBe(2);
  await page.goto('/es/stickers/');
  await page.getByRole('button', { name: 'Copiar mi código' }).click();
  const code = await page.locator('[data-code]').inputValue();
  expect(code).toMatch(/^SHQ1-/);
  await expect(page.locator('[data-backup-say]')).toContainText('Código copiado');

  await page.evaluate(() => localStorage.clear());
  await page.goto('/es/stickers/'); // a fresh browser: only Flash
  await expect(page.locator('[data-score]')).toHaveText('1 / 24 · RACHA 1 / 30');
  await page.locator('[data-code]').fill(code.slice(0, -1) + (code.endsWith('x') ? 'y' : 'x'));
  await page.getByRole('button', { name: 'Restaurar' }).click();
  await expect(page.locator('[data-backup-say]')).toContainText('no parece correcto');
  await page.locator('[data-code]').fill(code);
  await page.getByRole('button', { name: 'Restaurar' }).click();
  await expect(page.locator('[data-backup-say]')).toHaveText('Hecho: tienes 2 de 24.');
  await expect(page.locator('[data-slot-id="ict-lax"]')).toHaveAttribute('data-found', '');
});

test('without JavaScript the album says where it lives', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/stickers/');
  await expect(page.getByText('turn on JavaScript to open it')).toBeVisible();
  await expect(page.locator('[data-slot-id]')).toHaveCount(24);
  await page.close();
});
