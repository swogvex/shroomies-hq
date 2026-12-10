import { describe, expect, it } from 'vitest';
import { hashPassword, monday, newSession, readCookie, sessionCookie, validSession, verifyPassword } from '../../src/lib/wall/admin';

describe('admin password', () => {
  it('verifies the right password and refuses a wrong or malformed one', async () => {
    const stored = await hashPassword('correct horse battery staple', 1000);
    expect(stored).toMatch(/^pbkdf2\$1000\$[\w+/=]+\$[\w+/=]+$/);
    expect(await verifyPassword('correct horse battery staple', stored)).toBe(true);
    expect(await verifyPassword('correct horse battery stapl', stored)).toBe(false);
    for (const bad of ['', 'pbkdf2$x$a$b', 'sha1$1000$a$b', 'pbkdf2$1000$%%%$b', stored.replace(/\$[^$]+$/, '$')]) expect(await verifyPassword('x', bad)).toBe(false);
  });
  it('salts every hash', async () => {
    expect(await hashPassword('same', 1000)).not.toBe(await hashPassword('same', 1000));
  });
});

describe('admin session', () => {
  const secret = 's'.repeat(40);
  it('accepts its own token until it expires, refuses tampering and other secrets', async () => {
    const now = 1_800_000_000_000;
    const token = await newSession(secret, now);
    expect(await validSession(token, secret, now + 1000)).toBe(true);
    expect(await validSession(token, secret, now + 8 * 3_600_000 + 1)).toBe(false);
    expect(await validSession(token, 'other'.repeat(8), now)).toBe(false);
    const [exp, rand, sig] = token.split('.');
    expect(await validSession(`${Number(exp) + 9_999_999}.${rand}.${sig}`, secret, now)).toBe(false);
    expect(await validSession(undefined, secret, now)).toBe(false);
    expect(await validSession('a.b', secret, now)).toBe(false);
  });
  it('reads only its own cookie, scoped to /admin and out of reach of scripts', () => {
    expect(readCookie('x=1; shq_admin=a.b=c; y=2')).toBe('a.b=c');
    expect(readCookie('shq_adminx=1')).toBeUndefined();
    expect(readCookie(null)).toBeUndefined();
    expect(sessionCookie('t')).toMatch(/HttpOnly; Secure; SameSite=Strict; Path=\/admin;/);
  });
  it('keys the note of the week by Monday', () => {
    expect(monday(new Date('2026-12-13T23:00:00Z'))).toBe('2026-12-07'); // Sunday
    expect(monday(new Date('2026-12-07T00:00:00Z'))).toBe('2026-12-07');
  });
});
