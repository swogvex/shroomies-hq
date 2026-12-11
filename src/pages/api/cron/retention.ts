// Daily clean-up (18-privacy-legal): rejected notes go after 30 days, IP-hash rate limits and admin login attempts
// after 24 hours. Reactions and reports (device hashes) leave with their note (on delete cascade).
import type { APIRoute } from 'astro';
import { db, fail, fromCron, json } from '../../../lib/wall/server';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  if (!fromCron(request)) return json({ error: 'unauthorised' }, 401);
  try {
    const sql = db();
    const [notes, limits, attempts] = await sql.transaction([
      sql`delete from notes where status = 'rejected' and coalesce(reviewed_at, created_at) < now() - interval '30 days'`,
      sql`delete from rate_limits where day < (now() at time zone 'utc')::date`,
      sql`delete from admin_attempts where at < now() - interval '24 hours'`,
    ], { fullResults: true });
    return json({ notes: notes!.rowCount, rateLimits: limits!.rowCount, adminAttempts: attempts!.rowCount });
  } catch (e) {
    return fail('retention', e);
  }
};

/** Any other method: 405 (17-security). */
export const ALL: APIRoute = () => json({ error: 'method' }, 405, { Allow: 'POST' });
