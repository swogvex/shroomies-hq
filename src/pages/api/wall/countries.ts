// GET how many approved notes each country has, for the wall map. Totals only; the country is already on every note.
import type { APIRoute } from 'astro';
import { db, fail, json } from '../../../lib/wall/server';

export const prerender = false;

export const GET: APIRoute = async () => {
  try {
    const rows = (await db()`select country, count(*)::int as n from notes where status = 'approved' group by country`) as { country: string | null; n: number }[];
    return json(
      { countries: Object.fromEntries(rows.filter((r) => r.country).map((r) => [r.country, r.n])), none: rows.find((r) => !r.country)?.n ?? 0 },
      200,
      { 'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=60' },
    );
  } catch (e) {
    return fail('countries', e);
  }
};
