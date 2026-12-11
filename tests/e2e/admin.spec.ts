// The moderation desk against a mocked /admin/api/: login states, the three lists, shortcuts, undo and delete.
// The API's queries run against the preview database by hand (see the PR).
import { test, expect, type Page, type Route } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { watch } from './helpers';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const row = (n: number, extra: object = {}) => ({
  id: id(n), created_at: '2026-12-08T10:00:00Z', message: `note ${n}`, nickname: 'tofu', country: 'ES', style: 'postit', lang: 'es',
  open_on: null, flagged: false, filter_reason: null, report_count: 0, featured_week: null, status: 'pending', ...extra,
});
const LISTS: Record<string, object[]> = {
  queue: [row(1, { flagged: true, filter_reason: 'ALL CAPS', message: '<img src=x onerror=alert(1)>' }), row(2), row(3)],
  hidden: [row(4, { status: 'hidden', report_count: 3 })],
  approved: [row(5, { status: 'approved' })],
};

async function mock(page: Page, opts: { admin?: boolean; login?: number } = {}) {
  let admin = opts.admin ?? true;
  const actions: unknown[] = [];
  const queries: string[] = [];
  await page.route('**/admin/api/**', async (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    const name = url.pathname.split('/').filter(Boolean).at(-1)!;
    if (name === 'session') return route.fulfill({ json: { admin } });
    if (name === 'login') {
      const status = opts.login ?? 200;
      if (status === 200) admin = true;
      return route.fulfill({ status, json: {} });
    }
    if (name === 'logout') return (admin = false), route.fulfill({ json: { ok: true } });
    if (!admin) return route.fulfill({ status: 401, json: {} });
    if (name === 'notes') {
      queries.push(url.search);
      const view = url.searchParams.get('view')!;
      return route.fulfill({ json: { notes: LISTS[view], counts: { queue: 3, flagged: 1, hidden: 1, approved: 1 } } });
    }
    actions.push(req.postDataJSON());
    return route.fulfill({ json: { ok: true } });
  });
  return { actions, queries };
}

test('login: wrong password, too many tries, then in; nothing leaves the site; no axe violations', async ({ page, baseURL }) => {
  const { foreign } = watch(page, new URL(baseURL!).origin);
  await mock(page, { admin: false, login: 401 });
  await page.goto('/admin/');
  const pass = page.getByLabel('Contraseña');
  await expect(pass).toBeFocused();
  await pass.fill('nope');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('Contraseña incorrecta.')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.unrouteAll();
  await mock(page, { admin: false, login: 429 });
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText(/Demasiados intentos/)).toBeVisible();

  await page.unrouteAll();
  await mock(page, { admin: false });
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.locator('.row')).toHaveCount(3);
  expect(foreign).toEqual([]); // the 401 and 429 are expected console noise
});

test('queue: flagged first, text escaped, A approves with undo, R rejects, delete asks first; no axe violations', async ({ page }) => {
  const { actions } = await mock(page);
  await page.goto('/admin/');
  const rows = page.locator('.row');
  await expect(rows).toHaveCount(3);
  await expect(rows.first()).toHaveAttribute('data-flagged', '');
  await expect(rows.first().locator('.full')).toHaveText('<img src=x onerror=alert(1)>');
  await expect(page.locator('[data-rows] img')).toHaveCount(0);
  await expect(page.getByText('1 nota dudosa va primero.')).toBeVisible();
  await expect(page.locator('[data-count="queue"]')).toHaveText('(3)');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await rows.first().focus();
  await page.keyboard.press('a');
  await expect(page.getByRole('status').filter({ hasText: 'Aprobada.' })).toBeVisible();
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toBeFocused();
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(rows).toHaveCount(3); // reloaded
  await rows.nth(1).focus();
  await page.keyboard.press('r');
  await expect(page.getByRole('status').filter({ hasText: 'Rechazada.' })).toBeVisible();
  expect(actions).toEqual([
    { id: id(1), action: 'approve' },
    { id: id(1), action: 'back', to: 'pending' },
    { id: id(2), action: 'reject' },
  ]);

  await page.getByRole('button', { name: 'Publicadas' }).click();
  await expect(rows).toHaveCount(1);
  await page.getByRole('button', { name: 'Borrar' }).click();
  await expect(page.getByText('¿Borrarla para siempre?')).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  expect(actions).toHaveLength(3);
  await page.getByRole('button', { name: 'Borrar' }).click();
  await page.getByRole('button', { name: 'Sí, borrar' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Borrada para siempre.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Deshacer' })).toBeHidden();
  expect(actions.at(-1)).toEqual({ id: id(5), action: 'delete' });
});

test('hidden and search: restore undoes back to hidden; the search query reaches the API; logout returns to login', async ({ page }) => {
  const { actions, queries } = await mock(page);
  await page.goto('/admin/');
  await page.getByRole('button', { name: 'Ocultas' }).click();
  await page.getByRole('button', { name: 'Restaurar' }).click();
  await page.getByRole('button', { name: 'Deshacer' }).click();
  expect(actions).toEqual([{ id: id(4), action: 'restore' }, { id: id(4), action: 'back', to: 'hidden' }]);

  await page.getByRole('button', { name: 'Publicadas' }).click();
  await page.getByLabel('Buscar en las publicadas').fill('tofu 100%');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect.poll(() => queries.at(-1)).toBe('?view=approved&q=tofu%20100%25');

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByLabel('Contraseña')).toBeVisible();
  await expect(page.locator('.row')).toHaveCount(0);
});
