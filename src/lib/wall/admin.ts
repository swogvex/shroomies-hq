// The owner's admin login (16-moderation, 17-security): one long password stored as a PBKDF2-SHA256 hash, and an
// 8-hour session in an HttpOnly cookie scoped to /admin. Web Crypto only; usable from Node scripts and the server.
import { hmac, safeEqual } from '../crypto.ts'; // .ts: also run by scripts/admin-hash.ts under Node

export const ITERATIONS = 600_000;
export const SESSION_HOURS = 8;
export const COOKIE = 'shq_admin';

const enc = new TextEncoder();
const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256));
}

/** "pbkdf2$<iterations>$<salt>$<hash>" (base64), the value of ADMIN_PASSWORD_HASH. */
export async function hashPassword(password: string, iterations = ITERATIONS): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${iterations}$${b64(salt)}$${b64(await derive(password, salt, iterations))}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [kind, iter, salt, hash] = stored.split('$');
  const iterations = Number(iter);
  if (kind !== 'pbkdf2' || !Number.isInteger(iterations) || iterations < 1 || !salt || !hash) return false;
  try {
    return safeEqual(b64(await derive(password, unb64(salt), iterations)), hash);
  } catch {
    return false; // a malformed hash in the env never logs anyone in
  }
}

/** "<expires ms>.<32 random bytes hex>.<HMAC of both>": nothing is stored server-side, the signature is the proof. */
export async function newSession(secret: string, now = Date.now()): Promise<string> {
  const body = `${now + SESSION_HOURS * 3_600_000}.${[...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
  return `${body}.${await hmac(secret, body)}`;
}

export async function validSession(token: string | undefined, secret: string, now = Date.now()): Promise<boolean> {
  const parts = token?.split('.') ?? [];
  if (parts.length !== 3) return false;
  const [exp, rand, sig] = parts as [string, string, string];
  if (!/^\d+$/.test(exp) || !/^[0-9a-f]{64}$/.test(rand) || Number(exp) <= now) return false;
  return safeEqual(sig, await hmac(secret, `${exp}.${rand}`));
}

/** The session cookie: only the owner ever gets one (visitors never do). */
export const sessionCookie = (token: string) => `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/admin; Max-Age=${SESSION_HOURS * 3600}`;
export const clearCookie = () => `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/admin; Max-Age=0`;

export function readCookie(header: string | null): string | undefined {
  for (const part of (header ?? '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === COOKIE) return v.join('=');
  }
  return undefined;
}

/** Monday of this week (UTC): the key of the note of the week. */
export function monday(now = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
