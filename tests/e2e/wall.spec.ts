// The wall's front end against a mocked API: every state of B2-States is reached here. The API itself is covered by
// the unit tests and was exercised against the preview database (see the PR).
import { test, expect, type Page, type Route } from '@playwright/test';
import { axe, watch } from './helpers';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const PAGE = {
  featured: { id: id(1), style: 'postit', country: 'CA', message: 'From the well video to Coachella. Proud of you', nickname: 'tofu', counts: { bolt: 31 } },
  notes: [
    { id: id(2), style: 'postit', country: 'US', message: 'Saw you at Elsewhere night 2', nickname: 'bunnybass', counts: { shroom: 12 } },
    { id: id(3), style: 'ticket', country: 'ES', message: 'Gracias por PRETTY4U', nickname: null, counts: {} },
    { id: id(4), sealed: true, openOn: '2027-04-03', country: 'PT', style: 'tape' },
    { id: id(5), style: 'cutout', country: null, message: '<img src=x onerror=alert(1)>', nickname: '<b>x</b>', counts: {} },
  ],
  next: 'next-page',
};
const PAGE2 = { featured: null, notes: [{ id: id(6), style: 'sticker', country: 'BR', message: 'page two', nickname: 'bia', counts: {} }], next: null };

/** Mock the wall API; `post` answers POST /notes/. Returns the bodies the page sent. */
async function mock(page: Page, opts: { list?: (url: URL) => object | number; post?: { status: number; json: object } } = {}) {
  const sent: Record<string, unknown[]> = { notes: [], react: [], report: [], delete: [] };
  await page.route('**/api/wall/**', async (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    const name = url.pathname.split('/').filter(Boolean).at(-1)!;
    if (req.method() === 'GET') {
      const answer = opts.list ? opts.list(url) : url.searchParams.get('cursor') ? PAGE2 : PAGE;
      return typeof answer === 'number' ? route.fulfill({ status: answer, json: {} }) : route.fulfill({ json: answer });
    }
    sent[name]!.push(req.postDataJSON());
    if (name === 'notes') return route.fulfill(opts.post ?? { status: 201, json: { status: 'pending', deleteCode: 'SHRM-7Q4KM-2PXAB' } });
    if (name === 'react') return route.fulfill({ json: { counts: { shroom: 13 } } });
    if (name === 'report') return route.fulfill({ status: 202, json: {} });
    return route.fulfill({ json: { ok: true } });
  });
  return sent;
}

test('board: note of the week first, every note escaped, a capsule sealed, load more, no axe violations (EN/ES)', async ({ page, baseURL }) => {
  const { foreign, errors } = watch(page, new URL(baseURL!).origin);
  await mock(page);
  for (const path of ['/wall/', '/es/wall/']) {
    await page.goto(path);
    await expect(page.locator('[data-featured] .wall-note')).toHaveAttribute('data-style', 'week');
    await expect(page.locator('[data-notes] .wall-note')).toHaveCount(4);
    // visitor text is text, never HTML
    await expect(page.locator('[data-notes] .wall-note').nth(3).locator('.msg')).toHaveText('<img src=x onerror=alert(1)>');
    await expect(page.locator('[data-notes] img')).toHaveCount(0);
    await expect(page.locator('[data-sealed] .msg')).toHaveCount(0);
    await expect(page.locator('[data-board]')).toHaveAttribute('aria-busy', 'false');
    const { violations } = await axe(page).analyze();
    expect(violations, path).toEqual([]);
  }
  await page.getByRole('button', { name: 'Cargar más notas' }).click();
  await expect(page.locator('[data-notes] .wall-note')).toHaveCount(5);
  await expect(page.locator('[data-more]')).toBeHidden();
  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
});

test('reactions: one per device, changing it moves the count; report thanks the visitor', async ({ page }) => {
  const sent = await mock(page);
  await page.goto('/wall/');
  const note = page.locator('[data-notes] .wall-note').first();
  await note.locator('[data-react="shroom"]').click();
  await expect(note.locator('[data-react="shroom"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(note.locator('[data-react="shroom"] .count')).toHaveText('13');
  expect(sent.react![0]).toMatchObject({ noteId: id(2), emoji: 'shroom' });
  expect((sent.react![0] as { device: string }).device).toMatch(/^[0-9a-f-]{36}$/);
  // the same reaction again sends nothing
  await note.locator('[data-react="shroom"]').click();
  expect(sent.react).toHaveLength(1);

  await note.getByRole('button', { name: 'More options for this note' }).click();
  await note.getByRole('button', { name: 'Report this note' }).click();
  await expect(note.getByRole('status')).toHaveText('Thanks, it will be checked.');
  expect(sent.report![0]).toMatchObject({ noteId: id(2) });
});

test('filter: an empty country says so and offers the form; the URL keeps the choice', async ({ page }) => {
  await mock(page, { list: (url) => (url.searchParams.get('country') === 'PT' ? { featured: null, notes: [], next: null } : PAGE) });
  await page.goto('/wall/');
  await page.locator('[data-filter]').selectOption('PT');
  await expect(page.locator('[data-empty-label]')).toHaveText('No notes from Portugal yet');
  await expect(page).toHaveURL(/country=PT/);
  await page.getByRole('link', { name: '+ Be the first' }).click();
  await expect(page).toHaveURL(/#leave$/);
});

test('error: unplugged with a retry that loads the wall', async ({ page }) => {
  let fail = true;
  await mock(page, { list: () => (fail ? 500 : PAGE) });
  await page.goto('/wall/');
  await expect(page.getByRole('heading', { name: 'Unplugged' })).toBeVisible();
  fail = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('[data-notes] .wall-note')).toHaveCount(4);
  await expect(page.locator('[data-error]')).toBeHidden();
});

test('form: contact data is caught before sending, masked, and the text stays', async ({ page }) => {
  const sent = await mock(page);
  await page.goto('/wall/');
  const box = page.getByLabel('Your note');
  await box.fill('dm me at @tiffstan or call 612 345 678');
  await expect(page.locator('[data-count]')).toHaveText('38 / 280');
  await page.getByRole('button', { name: /Pin it to the wall/ }).click();
  const problem = page.locator('[data-problem]');
  await expect(problem).toContainText("Can't pin this");
  await expect(problem).toContainText('an @handle or a phone number');
  await expect(problem.locator('.masked')).not.toContainText('tiffstan');
  await expect(box).toBeFocused();
  await expect(box).toHaveValue('dm me at @tiffstan or call 612 345 678');
  expect(sent.notes).toHaveLength(0);
});

for (const [name, post, text] of [
  ['blocked by the filter', { status: 422, json: { reason: 'blocked' } }, "This note can't be pinned. Check the wall rules."],
  ['rate limited', { status: 429, json: { reason: 'limit' } }, "You've pinned 3 notes today. Come back tomorrow."],
  ['server error', { status: 500, json: {} }, "The note didn't send."],
] as const) {
  test(`form: ${name}`, async ({ page }) => {
    await mock(page, { post });
    await page.goto('/wall/');
    await page.getByLabel('Your note').fill('You made my year');
    await page.getByRole('button', { name: /Pin it to the wall/ }).click();
    await expect(page.locator('[data-problem]')).toContainText(text);
    await expect(page.getByLabel('Your note')).toHaveValue('You made my year');
  });
}

test('form: a sent note shows its delete code, the draft is cleared, the honeypot and timer go along', async ({ page }) => {
  const sent = await mock(page);
  await page.goto('/es/wall/');
  await page.getByLabel('Tu nota').fill('Gracias por HALO');
  await page.getByLabel('Apodo').fill('luz');
  await page.locator('label.style-card', { hasText: 'Recorte' }).click();
  await page.getByLabel(/Cápsula del tiempo/).selectOption('halo');
  await page.getByRole('button', { name: /Clávala en el muro/ }).click();
  await expect(page.locator('[data-code]')).toHaveText('SHRM-7Q4KM-2PXAB');
  await expect(page.locator('[data-pinned]')).toBeFocused();
  expect(sent.notes![0]).toMatchObject({ message: 'Gracias por HALO', nickname: 'luz', style: 'cutout', openOn: 'halo', lang: 'es', website: '' });
  expect(typeof (sent.notes![0] as { t: number }).t).toBe('number');
  await page.getByRole('button', { name: 'Escribir otra nota' }).click();
  await expect(page.getByLabel('Tu nota')).toHaveValue('');
});

test('form: the draft survives a reload in the same tab', async ({ page }) => {
  await mock(page);
  await page.goto('/wall/');
  await page.getByLabel('Your note').fill('half written');
  await page.reload();
  await expect(page.getByLabel('Your note')).toHaveValue('half written');
});

test('delete page: a code that cannot exist is caught; a valid one gets the same answer every time', async ({ page }) => {
  const sent = await mock(page);
  await page.goto('/wall/delete/');
  await page.getByLabel('Delete code').fill('hello');
  await page.getByRole('button', { name: 'Delete the note' }).click();
  await expect(page.locator('#d-msg')).toContainText("doesn't look like a delete code");
  expect(sent.delete).toHaveLength(0);
  await page.getByLabel('Delete code').fill('shrm-7q4km-2pxab');
  await page.getByRole('button', { name: 'Delete the note' }).click();
  await expect(page.getByText('If the code was right, the note is gone for good.')).toBeVisible();
  expect(sent.delete![0]).toEqual({ code: 'shrm-7q4km-2pxab' });
  const { violations } = await axe(page).analyze();
  expect(violations).toEqual([]);
});

test('home: the preview shows the newest notes, note of the week first', async ({ page }) => {
  await mock(page);
  await page.goto('/');
  await page.locator('[data-wall-preview]').scrollIntoViewIfNeeded();
  const notes = page.locator('[data-preview-notes] .wall-note');
  await expect(notes).toHaveCount(3);
  await expect(notes.first()).toHaveAttribute('data-style', 'week');
  await expect(page.locator('[data-preview-notes] [data-react]')).toHaveCount(0);
});

for (const size of [{ width: 375, height: 800 }, { width: 1340, height: 900 }]) {
  test(`board at ${size.width} px: every note, pin and tape stays on the cork, none overlap, reactions in one row`, async ({ page }) => {
    await page.setViewportSize(size);
    const many = Array.from({ length: 18 }, (_, i) => ({ ...PAGE.notes[i % 4]!, id: id(10 + i) }));
    await mock(page, { list: () => ({ ...PAGE, notes: many, next: null }) });
    await page.goto('/wall/');
    await expect(page.locator('[data-notes] .wall-note')).toHaveCount(18);
    const problems = await page.locator('[data-board]').evaluate((board) => {
      const cs = getComputedStyle(board);
      const r = board.getBoundingClientRect();
      const inner = { l: r.left + parseFloat(cs.borderLeftWidth), r: r.right - parseFloat(cs.borderRightWidth), t: r.top + parseFloat(cs.borderTopWidth), b: r.bottom - parseFloat(cs.borderBottomWidth) };
      const out: string[] = [];
      const parts = [...board.querySelectorAll<HTMLElement>('.wall-note, .wall-note .pin')].filter((e) => e.offsetWidth);
      for (const e of parts) {
        const x = e.getBoundingClientRect();
        if (x.left < inner.l || x.right > inner.r || x.top < inner.t || x.bottom > inner.b) out.push(`outside: ${e.className}`);
      }
      // layout boxes (before the tilt) never overlap
      const notes = [...board.querySelectorAll<HTMLElement>('.wall-note')].map((n) => ({ x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight }));
      notes.forEach((a, i) => notes.slice(0, i).forEach((b, j) => {
        if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) out.push(`overlap ${i} ${j}`);
      }));
      for (const bar of board.querySelectorAll<HTMLElement>('.reacts')) {
        const tops = new Set([...bar.children].map((c) => (c as HTMLElement).offsetTop));
        if (tops.size > 1 || bar.scrollWidth > bar.clientWidth + 1) out.push('reactions wrap');
      }
      return out;
    });
    expect(problems).toEqual([]);
  });
}

test('a long note shows its first lines and opens whole in a dialog that closes with Escape', async ({ page }) => {
  const long = 'I drove six hours with my best friend for this. '.repeat(5).trim();
  await mock(page, { list: () => ({ featured: null, notes: [{ ...PAGE.notes[0]!, message: long }, PAGE.notes[1]!], next: null }) });
  await page.goto('/wall/');
  const notes = page.locator('[data-notes] .wall-note');
  await expect(notes.nth(1).locator('.read-all')).toBeHidden(); // a short note has nothing hidden
  await notes.first().getByRole('button', { name: 'Read it all' }).click();
  const viewer = page.getByRole('dialog', { name: 'Read it all' });
  await expect(viewer.locator('.msg')).toHaveText(long);
  const { violations } = await axe(page).include('[data-viewer]').analyze();
  expect(violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(notes.first().getByRole('button', { name: 'Read it all' })).toBeFocused();
});

test('map: loads on demand, a country leads to its notes, and a failure can be retried', async ({ page, baseURL }) => {
  const { foreign, errors } = watch(page, new URL(baseURL!).origin);
  const many = Object.fromEntries(['US', 'ES', 'GB', 'FR', 'DE', 'PT', 'JP', 'CO', 'BR', 'GF'].map((c, i) => [c, 20 - i])); // GF has no place of its own on the map
  let asked = 0;
  await mock(page, { list: (url) => (url.pathname.includes('/countries/') ? (asked++, { countries: many, none: 2 }) : url.searchParams.get('country') ? PAGE2 : PAGE) });
  await page.goto('/es/wall/');
  await expect(page.locator('[data-notes] .wall-note')).toHaveCount(4);
  expect(asked).toBe(0);
  await page.getByRole('button', { name: 'Mapa' }).click();
  await expect(page.locator('[data-map-sum]')).toContainText('155 notas desde 10 países');
  await expect(page.locator('[data-map-rest]')).toHaveText('Otras 2 no dicen de dónde vienen.');
  await expect(page.locator('[data-map-list] li')).toHaveCount(10);
  await expect(page.locator('.map-pin')).toHaveCount(9);
  await expect(page.locator('[data-cork]')).toBeHidden();
  expect((await axe(page).analyze()).violations).toEqual([]);

  await page.locator('[data-map-list] button', { hasText: 'España' }).press('Enter');
  await expect(page).toHaveURL(/country=ES/);
  await expect(page.locator('[data-filter]')).toHaveValue('ES');
  await expect(page.locator('[data-notes] .wall-note')).toHaveCount(1);
  await expect(page.locator('[data-map]')).toBeHidden();
  await page.getByRole('button', { name: 'Mapa' }).click();
  await page.locator('.map-pin[data-code="JP"]').click();
  await expect(page).toHaveURL(/country=JP/);
  expect(asked).toBe(1);
  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
});

test('map on a phone: eight countries first, the rest on request; error and retry', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  let fails = true;
  const many = Object.fromEntries(['US', 'ES', 'GB', 'FR', 'DE', 'PT', 'JP', 'CO', 'BR'].map((c) => [c, 1]));
  await mock(page, { list: (url) => (url.pathname.includes('/countries/') ? (fails ? 500 : { countries: many, none: 0 }) : PAGE) });
  await page.goto('/wall/');
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await expect(page.locator('[data-map-sum]')).toHaveText("The map didn't load.");
  fails = false;
  await page.locator('[data-map-retry]').click();
  await expect(page.locator('[data-map-list] li:visible')).toHaveCount(8);
  await page.getByRole('button', { name: 'See all 9 countries' }).click();
  await expect(page.locator('[data-map-list] li:visible')).toHaveCount(9);
  await expect(page.locator('[data-map-list] li').nth(8).locator('button')).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('a country chosen while the first notes are still loading wins over them', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/api/wall/notes/**', async (route) => {
    const country = new URL(route.request().url()).searchParams.get('country');
    if (!country) await held;
    await route.fulfill({ json: country ? PAGE2 : PAGE });
  });
  const first = page.waitForRequest('**/api/wall/notes/**');
  await page.goto('/wall/');
  await first;
  await page.locator('[data-filter]').selectOption('BR');
  await expect(page.locator('[data-notes] .wall-note')).toHaveCount(1);
  const late = page.waitForResponse((r) => !r.url().includes('country='));
  release();
  await late;
  await page.waitForTimeout(200); // time for the late answer to do harm
  await expect(page.locator('[data-notes] .wall-note')).toHaveCount(1);
  await expect(page.locator('[data-featured]')).toBeHidden();
});
