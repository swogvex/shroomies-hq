// GET approved notes (30 a page, note of the week first) · POST a new note (pending until the owner reads it).
import type { APIRoute } from 'astro';
import { newCode, hashCode } from '../../../lib/wall/codes';
import { COUNTRIES } from '../../../lib/wall/countries';
import { judge } from '../../../lib/wall/filter';
import { LIMITS, db, env, fail, ipHash, json, readBody, spend, used } from '../../../lib/wall/server';
import { capsuleDate, parseNote } from '../../../lib/wall/validate';

export const prerender = false;
const PAGE = 30;

/** Monday of this week (UTC), the key of the note of the week. */
function monday(now = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

type Row = { id: string; created_at: Date; message: string; nickname: string | null; country: string | null; style: string; open_on: string | null; counts: Record<string, number> };
const today = () => new Date().toISOString().slice(0, 10);
// a time capsule is returned sealed: no text, no nickname, until its day
const view = (r: Row) =>
  r.open_on && r.open_on > today()
    ? { id: r.id, sealed: true, openOn: r.open_on, country: r.country, style: r.style }
    : { id: r.id, createdAt: r.created_at, message: r.message, nickname: r.nickname, country: r.country, style: r.style, counts: r.counts };

const cursorOf = (r: Row) => Buffer.from(`${new Date(r.created_at).toISOString()}|${r.id}`).toString('base64url');
function readCursor(c: string | null): [string, string] | null | 'bad' {
  if (!c) return null;
  const [ts, id] = Buffer.from(c, 'base64url').toString().split('|');
  return ts && id && !Number.isNaN(Date.parse(ts)) && /^[0-9a-f-]{36}$/.test(id) ? [ts, id] : 'bad';
}

export const GET: APIRoute = async ({ url }) => {
  const country = url.searchParams.get('country');
  if (country && !COUNTRIES.has(country)) return json({ error: 'invalid' }, 400);
  const cursor = readCursor(url.searchParams.get('cursor'));
  if (cursor === 'bad') return json({ error: 'invalid' }, 400);
  try {
    const week = monday();
    const after = cursor?.[0] ?? null;
    // one keyset query; the note of the week leads page 1 and is left out of later pages
    const rows = (await db()`
      select n.id, n.created_at, n.message, n.nickname, n.country, n.style, n.open_on::text,
             coalesce(n.featured_week = ${week}::date, false) as featured,
             coalesce((select json_object_agg(emoji, c) from (select emoji, count(*)::int as c from reactions r
                       where r.note_id = n.id group by emoji) x), '{}'::json) as counts
      from notes n
      where n.status = 'approved'
        and (${country}::text is null or n.country = ${country})
        and (${after}::timestamptz is null
             or (n.featured_week is distinct from ${week}::date and (n.created_at, n.id) < (${after}::timestamptz, ${cursor?.[1] ?? null}::uuid)))
      order by featured desc, n.created_at desc, n.id desc
      limit ${PAGE + 1}`) as (Row & { featured: boolean })[];
    const page = rows.slice(0, PAGE);
    const featured = page[0]?.featured ? page.shift()! : null;
    return json(
      { featured: featured ? view(featured) : null, notes: page.map(view), next: rows.length > PAGE ? cursorOf(page.at(-1)!) : null },
      200,
      { 'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=60' },
    );
  } catch (e) {
    return fail('list', e);
  }
};

export const POST: APIRoute = async ({ request, clientAddress, site }) => {
  const read = await readBody(request, site);
  if ('error' in read) return read.error;
  const note = parseNote(read.body);
  if ('reason' in note) return note.reason === 'invalid' ? json({ error: 'invalid' }, 400) : json(note, 422);
  // bots get the same answer a person gets, and nothing is stored
  if (note.bot) return json({ status: 'pending', deleteCode: newCode().shown }, 201);
  const verdict = judge(note.message, note.nickname ?? '');
  if (verdict.block) return json({ reason: 'blocked' }, 422);
  try {
    const ip = await ipHash(clientAddress);
    if ((await used(ip, 'note')) >= LIMITS.note) return json({ reason: 'limit' }, 429);
    const { code, shown } = newCode();
    await db()`
      insert into notes (message, nickname, country, style, lang, open_on, delete_code_hash, flagged, filter_reason)
      values (${note.message}, ${note.nickname}, ${note.country}, ${note.style}, ${note.lang},
              ${note.capsule ? capsuleDate(note.capsule) : null}, ${await hashCode(code, env('DELETE_CODE_PEPPER'))}, ${verdict.flagged}, ${verdict.reason})`;
    await spend(ip, 'note');
    return json({ status: 'pending', deleteCode: shown }, 201);
  } catch (e) {
    return fail('create', e);
  }
};
