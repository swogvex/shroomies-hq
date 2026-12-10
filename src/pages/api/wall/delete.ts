// Delete a note with its code, whatever its status. Always the same answer: no way to probe which codes exist.
import type { APIRoute } from 'astro';
import { hashCode, readCode } from '../../../lib/wall/codes';
import { db, env, fail, ipHash, json, readBody, spend } from '../../../lib/wall/server';

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress, site }) => {
  const read = await readBody(request, site);
  if ('error' in read) return read.error;
  const b = read.body as Record<string, unknown> | null;
  if (typeof b !== 'object' || b === null || Array.isArray(b) || Object.keys(b).some((k) => k !== 'code')) return json({ error: 'invalid' }, 400);
  try {
    if (!(await spend(await ipHash(clientAddress), 'delete'))) return json({ reason: 'limit' }, 429);
    const code = readCode(b.code);
    if (code) await db()`delete from notes where delete_code_hash = ${await hashCode(code, env('DELETE_CODE_PEPPER'))}`;
    return json({ ok: true });
  } catch (e) {
    return fail('delete', e);
  }
};
