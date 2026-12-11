// Ends the owner's session: the cookie is cleared (the signed token simply expires on its own too).
import type { APIRoute } from 'astro';
import { clearCookie } from '../../../lib/wall/admin';
import { json, readBody } from '../../../lib/wall/server';

export const prerender = false;

export const POST: APIRoute = async ({ request, site }) => {
  const read = await readBody(request, site);
  if ('error' in read) return read.error;
  return json({ ok: true }, 200, { 'Set-Cookie': clearCookie() });
};
