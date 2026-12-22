import { test, expect } from '@playwright/test';
import { axe, watch } from './helpers';

const owned = (page: import('@playwright/test').Page) => page.evaluate(() => JSON.parse(localStorage.getItem('shq:stickers') ?? '{}') as Record<string, string>);
const pictures = (urls: string[]) => urls.filter((u) => /\/_astro\/(morning|afternoon|sunset|night)[.-]/.test(u));

test('the room renders in EN and ES with no axe violations, third-party requests or console errors', async ({ page, baseURL }) => {
  const { foreign, errors } = watch(page, new URL(baseURL!).origin);
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of ['/room/', '/es/room/']) {
    await page.goto(path, { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('TIFF’S ROOM · LA, 2026');
    await expect(page.locator('[data-hs]')).toHaveCount(10);
    expect((await axe(page).analyze()).violations, path).toEqual([]);
  }
  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
});

test('/room/la-2026/ points to /room/', async ({ request }) => {
  const r = await request.get('/room/la-2026/', { maxRedirects: 0 });
  expect([301, 308]).toContain(r.status());
  expect(r.headers().location).toMatch(/\/room\/$/);
});

test('loads one light first and the overlays only when used', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/room/');
  await page.waitForLoadState('load');
  const state = await page.locator('[data-scene]').getAttribute('data-state');
  await page.waitForTimeout(500);
  expect(pictures(asked)).toHaveLength(1); // only the current light; the others and the overlays wait until they are used
  expect(pictures(asked)[0]).toContain(`/_astro/${state}`);
  await page.locator('[data-hs="disco"]').focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => pictures(asked).filter((u) => u.includes('.disco')).length).toBe(1);
  await expect(page.locator('.ov.on')).toHaveAttribute('data-toggle', 'disco');
});

test('keyboard: an object opens its note, Escape closes it and gives focus back', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/room/');
  const radio = page.locator('[data-hs="radio"]');
  await radio.focus();
  await page.keyboard.press('Enter');
  const note = page.locator('[data-note]');
  await expect(note).toBeVisible();
  await expect(note).toHaveAttribute('role', 'status');
  await expect(radio).toHaveAttribute('aria-expanded', 'true');
  await expect(note.locator('[data-gate]').first()).toBeAttached(); // today's song with the player gate, nothing loaded yet
  await expect(page.locator('.ov.on[data-toggle="radio"]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(note).toBeHidden();
  await expect(radio).toBeFocused();
  await expect(page.locator('details[data-item="radio"] [data-extra]')).toBeAttached(); // the song went back to the list
});

test('the light control and the window change the light; the chip follows', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/room/');
  await page.getByRole('button', { name: 'Night', exact: true }).click();
  await expect(page.locator('[data-scene]')).toHaveAttribute('data-state', 'night');
  await expect(page.getByRole('button', { name: 'Night', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-time]')).toHaveText('23:55');
  await page.locator('[data-hs="window"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-scene]')).toHaveAttribute('data-state', 'morning');
});

test('the plant pot gives the secret sticker once, from the scene or from the list', async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/room/');
  await page.locator('[data-hs="plant"]').focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => Object.keys(await owned(page))).toContain('halo-shroom');
  const day = (await owned(page))['halo-shroom'];
  await page.keyboard.press('Enter');
  expect((await owned(page))['halo-shroom']).toBe(day);

  const fresh = await context.browser()!.newContext();
  const list = await fresh.newPage();
  await list.goto('/room/');
  await list.locator('details[data-item="plant"] summary').click();
  await expect.poll(async () => Object.keys(await owned(list))).toContain('halo-shroom');
  await fresh.close();
});

test('phone: the scene pans inside its strip and the page never scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/es/room/');
  const scroller = page.locator('[data-scroller]');
  await expect.poll(() => scroller.evaluate((e) => e.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.getByText('Se ve mejor en un ordenador.')).toBeVisible();
});

test.describe('without JS', () => {
  test.use({ javaScriptEnabled: false });
  test('the list holds every object with its line and links', async ({ page }) => {
    await page.goto('/room/');
    await expect(page.locator('details[data-item]')).toHaveCount(10);
    await page.locator('details[data-item="laptop"] summary').click();
    await expect(page.locator('details[data-item="laptop"] a')).toHaveAttribute('href', '/journal/');
    await expect(page.locator('[data-hs]').first()).toBeHidden();
  });
});
