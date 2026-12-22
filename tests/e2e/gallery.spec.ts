import { test, expect } from '@playwright/test';
import { axe, watch } from './helpers';

for (const path of ['/gallery/', '/es/gallery/']) {
  test(`${path}: tabs, photos and viewer, with no axe violations`, async ({ page, baseURL }) => {
    const { foreign, errors } = watch(page, new URL(baseURL!).origin);
    await page.goto(path);
    const tabs = page.getByRole('tab');
    await expect(tabs).toHaveCount(4);
    await expect(page.locator('[data-panel]:visible')).toHaveCount(1); // only the first collection before any click
    for (let i = 0; i < 4; i++) {
      await tabs.nth(i).click();
      await expect(page.getByRole('tabpanel')).toHaveCount(1);
      expect(await page.locator('[data-print]:visible').count()).toBeGreaterThan(5);
    }
    await page.locator('[data-print]:visible').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect((await axe(page).analyze()).violations).toEqual([]);
    expect(foreign).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('the viewer works by keyboard and gives the focus back', async ({ page }) => {
  await page.goto('/gallery/#live');
  await expect(page.getByRole('tab', { name: 'HALO on tour' })).toHaveAttribute('aria-selected', 'true');
  const prints = page.locator('[data-print]:visible');
  await prints.first().focus();
  await page.keyboard.press('Enter');
  const viewer = page.locator('[data-viewer]');
  const count = viewer.locator('[data-count]');
  const big = viewer.locator('[data-big]');
  await expect(count).toHaveText('PHOTO 1 / 13');
  await page.keyboard.press('ArrowLeft'); // wraps
  await expect(count).toHaveText('PHOTO 13 / 13');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(count).toHaveText('PHOTO 2 / 13');
  await expect.poll(() => big.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  const fitted = (await big.boundingBox())!.width;
  await page.keyboard.press('+');
  expect((await big.boundingBox())!.width).toBeCloseTo(fitted * 1.5, -1);
  await page.keyboard.press('-');
  expect((await big.boundingBox())!.width).toBeCloseTo(fitted, -1);
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(prints.nth(1)).toBeFocused();
});

test('the photo fits the viewer and the page never scrolls sideways', async ({ page }) => {
  for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1280, 720]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/es/gallery/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${width}px`).toBeLessThanOrEqual(0);
    await page.locator('[data-print]:visible').first().click();
    const [img, stage] = [(await page.locator('[data-big]').boundingBox())!, (await page.locator('[data-stage]').boundingBox())!];
    expect(img.width, `${width}px`).toBeGreaterThan(100);
    expect(img.width, `${width}px`).toBeLessThanOrEqual(stage.width + 1);
    expect(img.height, `${width}px`).toBeLessThanOrEqual(stage.height + 1);
  }
});

test('on a computer no photo is left alone in its row', async ({ page }) => {
  for (const width of [960, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/gallery/');
    for (const tab of await page.getByRole('tab').all()) {
      await tab.click();
      // tilt and stagger move a print a little: photos within 100px of each other share a row
      const tops = await page.locator('[data-print]:visible').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
      for (const y of tops) expect(tops.filter((o) => Math.abs(o - y) < 100).length, `${width}px ${await tab.textContent()}`).toBeGreaterThanOrEqual(3);
    }
  }
});

test('without JavaScript every collection shows and a photo links to its file', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto('/gallery/');
  await expect(page.locator('[data-panel]:visible')).toHaveCount(4);
  expect(await page.locator('[data-print]').first().getAttribute('href')).toMatch(/\.webp$/);
});

test('the rooms open the scrapbook', async ({ page }) => {
  for (const room of ['/room/', '/room/wichita-2017/']) {
    await page.goto(room);
    await expect(page.locator('main a[href^="/gallery/"]').first(), room).toBeAttached();
  }
});
