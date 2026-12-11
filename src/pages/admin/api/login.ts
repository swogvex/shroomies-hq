// Owner login: 5 wrong passwords per 15 minutes per IP hash, then wait. Same answer for every wrong password.
import type { APIRoute } from 'astro';
import { newSession, sessionCookie, verifyPassword } from '../../../lib/wall/admin';
import { db, env, fail, ipHash, json, readBody } from '../../../lib/wall/server';

export const prerender = false;
const MAX_TRIES = 5;

export const POST: APIRoute = async ({ request, clientAddress, site }) => {
  const read = await readBody(request, site);
  if ('error' in read) return read.error;
  const b = read.body as Record<string, unknown> | null;
  if (typeof b !== 'object' || b === null || Array.isArray(b) || Object.keys(b).some((k) => k !== 'password') || typeof b.password !== 'string' || b.password.length > 512)
    return json({ error: 'invalid' }, 400);
  try {
    const ip = await ipHash(clientAddress);
    const sql = db();
    // the attempt is written before the count, so guesses sent at the same instant cannot all pass the check together
    const [, [row]] = await sql.transaction([
      sql`insert into admin_attempts (ip_hash) values (${ip})`,
      sql`select count(*)::int as n from admin_attempts where ip_hash = ${ip} and at > now() - interval '15 minutes'`,
    ]);
    if ((row!.n as number) > MAX_TRIES) return json({ reason: 'limit' }, 429);
    if (!(await verifyPassword(b.password, env('ADMIN_PASSWORD_HASH')))) return json({ reason: 'wrong' }, 401);
    await sql`delete from admin_attempts where ip_hash = ${ip}`;
    return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(await newSession(env('SESSION_SECRET'))) });
  } catch (e) {
    return fail('login', e);
  }
};
