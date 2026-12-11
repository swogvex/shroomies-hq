// The owner's lists: the queue (flagged first, oldest first), notes hidden by reports, and approved notes (search).
// Counts for the tabs come along. Owner session required; the text never leaves this response (no logs).
import type { APIRoute } from 'astro';
import { db, fail, isAdmin, json } from '../../../lib/wall/server';

export const prerender = false;
const LIMIT = 100;

export const GET: APIRoute = async ({ request, url }) => {
  try {
    if (!(await isAdmin(request))) return json({ error: 'unauthorised' }, 401);
    const view = url.searchParams.get('view') ?? 'queue';
    const q = (url.searchParams.get('q') ?? '').slice(0, 80);
    const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    const sql = db();
    const rows =
      view === 'queue'
        ? await sql`select id, created_at, message, nickname, country, style, lang, open_on::text, flagged, filter_reason, report_count, featured_week::text, status
                    from notes where status = 'pending' order by flagged desc, created_at asc limit ${LIMIT}`
        : view === 'hidden'
          ? await sql`select id, created_at, message, nickname, country, style, lang, open_on::text, flagged, filter_reason, report_count, featured_week::text, status
                    from notes where status = 'hidden' order by created_at asc limit ${LIMIT}`
          : view === 'approved'
            ? await sql`select id, created_at, message, nickname, country, style, lang, open_on::text, flagged, filter_reason, report_count, featured_week::text, status
                    from notes where status = 'approved' and (${q} = '' or message ilike ${like} or nickname ilike ${like})
                        order by created_at desc limit ${LIMIT}`
            : null;
    if (!rows) return json({ error: 'invalid' }, 400);
    const [counts] = await sql`select count(*) filter (where status = 'pending')::int as queue,
                                      count(*) filter (where status = 'pending' and flagged)::int as flagged,
                                      count(*) filter (where status = 'hidden')::int as hidden,
                                      count(*) filter (where status = 'approved')::int as approved from notes`;
    return json({ notes: rows, counts });
  } catch (e) {
    return fail('admin-list', e);
  }
};
