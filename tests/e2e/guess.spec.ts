import { test, expect, type Page } from '@playwright/test';
import { discFor } from '../../src/lib/guess';
import { axe, watch } from './helpers';

const DAY = '2026-12-24';
/** Opens the game on a fixed day and returns the answer and four wrong releases. */
async function open(page: Page, path = '/play/guess/') {
  await page.clock.setFixedTime(new Date(`${DAY}T12:00:00`));
  await page.goto(path);
  const discs = JSON.parse((await page.locator('[data-guess-data]').textContent())!).discs as { slug: string; title: string; clues: string[] }[];
  const slug = discFor(discs.map((d) => d.slug), DAY);
  return { answer: discs.find((d) => d.slug === slug)!, wrong: discs.filter((d) => d.slug !== slug).slice(0, 5) };
}
const guess = async (page: Page, slug: string) => {
  await page.locator('#guess-pick').selectOption(slug);
  await page.locator('[data-pick] button').click();
};
const clues = (page: Page) => page.locator('[data-clue]:visible');

test('a miss uncovers a line, a reload keeps the game, and the right disc ends it', async ({ page, baseURL, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { foreign, errors } = watch(page, new URL(baseURL!).origin);
  const { answer, wrong } = await open(page);
  await expect(clues(page)).toHaveText(answer.clues.slice(0, 1));
  await expect(page.locator('[data-guess] dl')).not.toContainText(answer.clues[1]!); // covered clues are not in the sheet at all
  expect((await axe(page).analyze()).violations).toEqual([]);

  await guess(page, wrong[0]!.slug);
  await expect(clues(page)).toHaveText(answer.clues.slice(0, 2));
  await expect(page.locator('[data-say]')).toContainText(answer.clues[1]!);
  await expect(page.locator('#guess-pick')).toBeFocused();
  await page.reload();
  await expect(clues(page)).toHaveCount(2);
  await expect(page.locator('[data-misses] li')).toHaveText([wrong[0]!.title]);

  await guess(page, answer.slug);
  await expect(page.locator('[data-answer]')).toHaveText(answer.title);
  await expect(page.locator('[data-answer]')).toBeFocused();
  await expect(page.locator('[data-pick]')).toBeHidden();
  await expect(clues(page)).toHaveCount(5);
  await expect(page.locator('[data-open]')).toHaveAttribute('href', `/music/${answer.slug}/`);
  await page.locator('[data-copy]').click();
  await expect(page.locator('[data-copy-status]')).not.toBeEmpty();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('Shroomies HQ guess #3 · 2/5 🍄🍄⬜⬜⬜');
  expect(copied).not.toContain(answer.title);
  expect((await axe(page).analyze()).violations).toEqual([]);
  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
});

test('five misses name the disc, the next day brings a new one (ES, phone, dark)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.addInitScript(() => localStorage.setItem('shq:theme', 'dark'));
  const { answer, wrong } = await open(page, '/es/play/guess/');
  for (const w of wrong) await guess(page, w.slug);
  await expect(page.locator('[data-answer]')).toHaveText(answer.title);
  await expect(page.locator('[data-count]')).toHaveText('X/5');
  expect((await axe(page).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.clock.setFixedTime(new Date('2026-12-25T12:00:00'));
  await page.reload();
  await expect(clues(page)).toHaveCount(1);
  await expect(page.locator('[data-count]')).toHaveText('Intento 1 de 5');
});

test('damaged storage starts a clean game; home and tracker lead here', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('shq:guess', '{"day":"2026-12-24","answer":5,"guesses":"x"}'));
  await open(page);
  await expect(clues(page)).toHaveCount(1);
  for (const path of ['/', '/tracker/']) {
    await page.goto(path);
    await expect(page.locator('.guess-teaser')).toHaveAttribute('href', '/play/guess/');
  }
});
