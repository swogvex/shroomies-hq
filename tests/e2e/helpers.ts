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
