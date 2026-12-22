import { test, expect } from '@playwright/test';
import { axe, watch } from './helpers';

const owned = (page: import('@playwright/test').Page) => page.evaluate(() => JSON.parse(localStorage.getItem('shq:stickers') ?? '{}') as Record<string, string>);
const pictures = (urls: string[]) => urls.filter((u) => /\/_astro\/(morning|afternoon|sunset|night)[.-]/.test(u));

test('the rooms render with no axe violations, third-party requests or console errors', async ({ page, baseURL }) => {
  const { foreign, errors } = watch(page, new URL(baseURL!).origin);
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [path, title, objects] of [
    ['/room/', 'TIFF’S ROOM · LA, 2026', 10],
    ['/es/room/', 'TIFF’S ROOM · LA, 2026', 10],
    ['/room/wichita-2017/', 'TIFF’S ROOM · WICHITA, 2017', 9],
    ['/es/room/dorm-2021/', 'TIFF’S ROOM · DORM, 2021', 11],
    ['/room/backstage-halo/', 'BACKSTAGE · HALO TOUR', 11],
  ] as const) {
    await page.goto(path, { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.locator('[data-hs]')).toHaveCount(objects);
    await expect(page.locator('.eras [aria-current="page"]')).toHaveAttribute('href', path);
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

test('the dorm bunny wants three squeezes; the note stays open meanwhile', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/room/dorm-2021/');
  const bunny = page.locator('[data-hs="bunny"]');
  await bunny.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  expect(Object.keys(await owned(page))).not.toContain('night-shift-bunny');
  await expect(page.locator('[data-note]')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect.poll(async () => Object.keys(await owned(page))).toContain('night-shift-bunny');
});

test('a light that belongs to an hour follows it until the visitor switches it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/room/dorm-2021/');
  const off = page.locator('.ov.on[data-state="night"][data-toggle="led"]'); // difference: shown = the LED is off
  await page.getByRole('button', { name: 'Morning', exact: true }).click();
  await page.getByRole('button', { name: '2 a.m.', exact: true }).click();
  await expect(page.locator('.fr.on')).toHaveAttribute('data-state', 'night');
  await expect(off).toHaveCount(0);
  await page.locator('[data-hs="led"]').focus();
  await page.keyboard.press('Enter');
  await expect(off).toHaveCount(1);
});

test('backstage: the controller gives its sticker only while the show is on', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/room/backstage-halo/');
  await page.getByRole('button', { name: 'Doors', exact: true }).click();
  const decks = page.locator('[data-hs="controller"]');
  await decks.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  expect(Object.keys(await owned(page))).not.toContain('london-set');
  await page.getByRole('button', { name: 'Show', exact: true }).click();
  await decks.focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => Object.keys(await owned(page))).toContain('london-set');
});

test('the radio dial plays one song per year, gives static in the covers years and loads nothing from Apple', async ({ page, baseURL }) => {
  const { foreign, errors } = watch(page, new URL(baseURL!).origin);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/room/');
  await page.locator('[data-hs="radio"]').focus();
  await page.keyboard.press('Enter');
  const dial = page.locator('[data-note] [data-dial]');
  const range = dial.getByRole('slider', { name: 'Radio dial' });
  await range.fill('2018');
  await expect(range).toHaveAttribute('aria-valuetext', /^2018: ./);
  await expect(dial.locator('[data-pl-title]')).toHaveText((await range.getAttribute('aria-valuetext'))!.slice(6));
  await expect(dial.locator('[data-dial-from]')).toHaveAttribute('href', /^\/music\/.+\/#t\d+$/);
  // the note grew with the player: still inside the scene
  await expect.poll(async () => {
    const [note, scene] = [(await page.locator('[data-note]').boundingBox())!, (await page.locator('[data-scene]').boundingBox())!];
    return note.y >= scene.y && note.y + note.height <= scene.y + scene.height;
  }).toBe(true);
  await range.fill('2015');
  await expect(dial.locator('[data-dial-song]')).toBeHidden();
  await expect(dial.getByRole('link', { name: /Wichita/ })).toHaveAttribute('href', '/room/wichita-2017/');
  for (const theme of ['original', 'dark']) {
    await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
    expect((await axe(page).analyze()).violations, theme).toEqual([]);
  }
  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
});

test('sound is off until asked for, and off again on the next visit', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { contexts: AudioContext[] };
    w.contexts = [];
    const Real = window.AudioContext;
    window.AudioContext = class extends Real { constructor() { super(); w.contexts.push(this); } };
  });
  const states = () => page.evaluate(() => (window as unknown as { contexts: AudioContext[] }).contexts.map((c) => c.state));
  await page.goto('/room/backstage-halo/');
  const button = page.locator('[data-sound]');
  await expect(button).toHaveText('Sound: off');
  await page.locator('details[data-item="neon"] summary').click();
  expect(await states()).toEqual([]);
  await button.click();
  await expect(button).toHaveText('Sound: on');
  await expect.poll(states).toEqual(['running']);
  await button.click();
  await expect.poll(states).toEqual(['suspended']);
  await page.reload();
  await expect(button).toHaveText('Sound: off');
});

test('small laptops: the title and the light control never touch, and the buttons stay on one row', async ({ page }) => {
  for (const [width, height] of [[1280, 720], [1024, 600], [768, 1024]] as const) {
    await page.setViewportSize({ width, height });
    for (const path of ['/room/wichita-2017/', '/es/room/wichita-2017/', '/es/room/dorm-2021/', '/es/room/backstage-halo/']) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const box = async (sel: string) => (await page.locator(sel).boundingBox())!;
      const [title, lights, eras, tools] = [await box('.room-chip'), await box('[data-lights]'), await box('.eras'), await box('.room-tools')];
      expect(lights.x - title.x - title.width, `${path} ${width}`).toBeGreaterThan(4);
      if (width >= 1024) expect(tools.y, `${path} ${width}`).toBe(eras.y);
    }
  }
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
