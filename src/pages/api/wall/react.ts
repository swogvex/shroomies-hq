// One reaction per device per note; reacting again changes it. Only approved, opened notes take reactions.
import type { APIRoute } from 'astro';
import { db, deviceHash, fail, ipHash, json, readBody, spend } from '../../../lib/wall/server';
import { parseReaction } from '../../../lib/wall/validate';

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress, site }) => {
  const read = await readBody(request, site);
  if ('error' in read) return read.error;
  const r = parseReaction(read.body);
  if (!r) return json({ error: 'invalid' }, 400);
  try {
    if (!(await spend(await ipHash(clientAddress), 'react'))) return json({ reason: 'limit' }, 429);
    const device = await deviceHash(r.device);
    const sql = db();
    const [, rows] = await sql.transaction([
      sql`insert into reactions (note_id, emoji, device_hash)
          select id, ${r.emoji}, ${device} from notes
          where id = ${r.noteId}::uuid and status = 'approved' and (open_on is null or open_on <= current_date)
          on conflict (note_id, device_hash) do update set emoji = excluded.emoji, created_at = now()`,
      sql`select emoji, count(*)::int as c from reactions where note_id = ${r.noteId}::uuid group by emoji`,
    ]);
    return json({ counts: Object.fromEntries((rows as { emoji: string; c: number }[]).map((x) => [x.emoji, x.c])) });
  } catch (e) {
    return fail('react', e);
  }
};
