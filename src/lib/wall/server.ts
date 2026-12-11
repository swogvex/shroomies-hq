// Server plumbing for the wall API: env, database, request guards, rate limits. Never imported by the browser.
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { hmac, safeEqual } from '../crypto';
import { readCookie, validSession } from './admin';

/** A server secret read at run time (Vercel env), never inlined at build. */
export function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`missing env ${name}`);
  return v;
}

let client: NeonQueryFunction<false, false> | null = null;
export const db = () => (client ??= neon(env('DATABASE_URL')));

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });

const MAX_BODY = 2048;

/** CSRF + shape guard for every POST: same origin, JSON, ≤ 2 KB. Returns the parsed body or an error response. */
export async function readBody(request: Request, site: URL | undefined): Promise<{ body: unknown } | { error: Response }> {
  const origin = request.headers.get('origin');
  const self = new URL(request.url).origin;
  // the request's own origin covers previews and localhost; the configured site covers production behind a proxy
  if (!origin || (origin !== self && origin !== site?.origin)) return { error: json({ error: 'forbidden' }, 403) };
  if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) return { error: json({ error: 'unsupported' }, 415) };
  const declared = Number(request.headers.get('content-length') ?? 0);
  if (declared > MAX_BODY) return { error: json({ error: 'too large' }, 413) };
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY) return { error: json({ error: 'too large' }, 413) };
  try {
    return { body: JSON.parse(text) };
  } catch {
    return { error: json({ error: 'invalid' }, 400) };
  }
}

const today = () => new Date().toISOString().slice(0, 10);

/** The visitor's IP as a hash that changes every day (raw IPs are never stored). */
export async function ipHash(ip: string): Promise<string> {
  return hmac(env('IP_HASH_SECRET') + today(), ip);
}

export const deviceHash = (device: string) => hmac(env('DEVICE_HASH_SECRET'), device);

export const LIMITS = { note: 3, react: 60, report: 20, delete: 20 } as const;
export type Bucket = keyof typeof LIMITS;

/** Today's count for this key and bucket, without counting. */
export async function used(key: string, bucket: Bucket): Promise<number> {
  const rows = await db()`select count from rate_limits where key_hash = ${key} and bucket = ${bucket} and day = ${today()}`;
  return (rows[0]?.count as number | undefined) ?? 0;
}

/** Counts one use and says whether it is still within today's limit. */
export async function spend(key: string, bucket: Bucket): Promise<boolean> {
  const rows = await db()`
    insert into rate_limits (key_hash, bucket, day, count) values (${key}, ${bucket}, ${today()}, 1)
    on conflict (key_hash, bucket, day) do update set count = rate_limits.count + 1
    returning count`;
  return (rows[0]!.count as number) <= LIMITS[bucket];
}

/** Logs the error kind only: never a note, a code or a hash. */
export function fail(where: string, e: unknown): Response {
  // the message is left out on purpose: Postgres errors can quote the values of the row
  console.error(`[wall] ${where}:`, e instanceof Error ? e.name : 'unknown', (e as { code?: string })?.code ?? '');
  return json({ error: 'unavailable' }, 503);
}

/** Scheduled jobs (GitHub Actions) prove themselves with `Authorization: Bearer <CRON_SECRET>`; nothing else can call them. */
export function fromCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  return !!secret && secret.length >= 32 && safeEqual(request.headers.get('authorization') ?? '', `Bearer ${secret}`);
}

/** True only for a request carrying the owner's valid session cookie. */
export const isAdmin = (request: Request) => validSession(readCookie(request.headers.get('cookie')), env('SESSION_SECRET'));
