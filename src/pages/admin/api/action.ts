// One moderation action on one note. 'back' undoes a queue decision within the undo window (it puts the note back
// where it was). Owner session required; every value goes in as a query parameter.
import type { APIRoute } from 'astro';
import { monday } from '../../../lib/wall/admin';
import { db, fail, isAdmin, json, readBody } from '../../../lib/wall/server';

export const prerender = false;
const ACTIONS = ['approve', 'reject', 'feature', 'clearNick', 'unpublish', 'restore', 'delete', 'back'] as const;
type Action = (typeof ACTIONS)[number];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const POST: APIRoute = async ({ request, site }) => {
  const read = await readBody(request, site);
  if ('error' in read) return read.error;
  const b = read.body as Record<string, unknown> | null;
  const ok =
    typeof b === 'object' && b !== null && !Array.isArray(b) && Object.keys(b).every((k) => ['id', 'action', 'to'].includes(k)) &&
    typeof b.id === 'string' && UUID.test(b.id) && ACTIONS.includes(b.action as Action) &&
    (b.action !== 'back' || b.to === 'pending' || b.to === 'hidden');
  if (!ok) return json({ error: 'invalid' }, 400);
  try {
    if (!(await isAdmin(request))) return json({ error: 'unauthorised' }, 401);
    const id = b.id as string;
    const sql = db();
    const week = monday();
    switch (b.action as Action) {
      case 'approve':
        await sql`update notes set status = 'approved', reviewed_at = now() where id = ${id}`;
        break;
      case 'reject':
        await sql`update notes set status = 'rejected', reviewed_at = now(), featured_week = null where id = ${id}`;
        break;
      case 'feature': // at most one note of the week
        await sql.transaction([
          sql`update notes set featured_week = null where featured_week = ${week}::date`,
          sql`update notes set status = 'approved', reviewed_at = now(), featured_week = ${week}::date where id = ${id}`,
        ]);
        break;
      case 'clearNick':
        await sql`update notes set nickname = null where id = ${id}`;
        break;
      case 'unpublish':
        await sql`update notes set status = 'pending', featured_week = null where id = ${id}`;
        break;
      case 'restore': // reports looked at: back on the wall with a clean count
        await sql.transaction([
          sql`delete from reports where note_id = ${id}`,
          sql`update notes set status = 'approved', report_count = 0, reviewed_at = now() where id = ${id}`,
        ]);
        break;
      case 'delete':
        await sql`delete from notes where id = ${id}`;
        break;
      case 'back':
        await sql`update notes set status = ${b.to as string}::note_status, reviewed_at = null, featured_week = null where id = ${id}`;
        break;
    }
    return json({ ok: true });
  } catch (e) {
    return fail('admin-action', e);
  }
};
