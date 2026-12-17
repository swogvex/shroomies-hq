import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** Records requests that leave our own origin, and console errors. */
export function watch(page: Page, origin: string) {
  const foreign: string[] = [];
  const errors: string[] = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.origin !== origin) foreign.push(r.url());
  });
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return { foreign, errors };
}

/** An axe scan of the page itself: the sticker find pop is decorative (aria-hidden, announced through a status line)
 *  and only on screen for a few seconds, so a scan that lands mid-fade must not judge its half-transparent label. */
export function axe(page: Page) {
  return new AxeBuilder({ page }).exclude('[data-sticker-pop]');
}

/** Opens `path` with the clock at noon UTC on the day the site was built (not today: a build just before midnight UTC
 *  and a test just after it would ask for a day the page does not hold). Returns that day as YYYY-MM-DD. */
export async function atBuildNoon(page: Page, path: string) {
  await page.goto(path);
  const days = await page.locator('[data-days] [data-day]').evaluateAll((els) => [...new Set(els.map((e) => (e as HTMLElement).dataset.day!))].sort());
  const build = days[1]!; // the page holds [yesterday, build day, tomorrow]
  await page.clock.setFixedTime(new Date(`${build}T12:00:00Z`));
  await page.goto(path);
  return build;
}

export const nextDay = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
