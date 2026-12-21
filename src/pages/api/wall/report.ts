// One report per device and per connection (each day) per note; the third report hides an approved note until the owner
// looks at it. The device id is made by the browser, so the connection check stops one person forging devices to hide a note.
import type { APIRoute } from 'astro';
import { db, deviceHash, fail, ipHash, json, readBody, spend } from '../../../lib/wall/server';
import { parseReport } from '../../../lib/wall/validate';

export const prerender = false;
const HIDE_AT = 3;

export const POST: APIRoute = async ({ request, clientAddress, site }) => {
  const read = await readBody(request, site);
  if ('error' in read) return read.error;
  const r = parseReport(read.body);
  if (!r) return json({ error: 'invalid' }, 400);
  try {
    const ip = await ipHash(clientAddress);
    if (!(await spend(ip, 'report'))) return json({ reason: 'limit' }, 429);
    if (!(await spend(`${ip}:${r.noteId}`, 'noteReport'))) return json({ ok: true }, 202); // same answer as a counted report
    await db()`
      with added as (
        insert into reports (note_id, device_hash)
        select id, ${await deviceHash(r.device)} from notes where id = ${r.noteId}::uuid and status = 'approved'
        on conflict do nothing
        returning note_id
      )
      update notes set report_count = report_count + 1,
                       status = case when report_count + 1 >= ${HIDE_AT} then 'hidden'::note_status else status end
      where id in (select note_id from added)`;
    return json({ ok: true }, 202); // same answer whether or not it counted
  } catch (e) {
    return fail('report', e);
  }
};
