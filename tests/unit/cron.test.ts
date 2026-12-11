import { afterEach, describe, expect, it } from 'vitest';
import { fromCron } from '../../src/lib/wall/server';
import { ALL as digestALL, digest, POST as digestPOST } from '../../src/pages/api/cron/moderation-digest';
import { ALL as retentionALL, POST as retentionPOST } from '../../src/pages/api/cron/retention';

const SECRET = 'c'.repeat(40);
const call = (auth?: string) => new Request('https://shroomieshq.xyz/api/cron/retention/', { method: 'POST', headers: auth ? { authorization: auth } : {} });
afterEach(() => delete process.env.CRON_SECRET);

describe('cron guard', () => {
  it('lets in only the exact bearer secret, and nobody when the secret is unset or short', () => {
    process.env.CRON_SECRET = SECRET;
    expect(fromCron(call(`Bearer ${SECRET}`))).toBe(true);
    for (const bad of [undefined, SECRET, `Bearer ${SECRET}x`, 'Bearer ', `bearer ${SECRET}`]) expect(fromCron(call(bad))).toBe(false);
    process.env.CRON_SECRET = 'short';
    expect(fromCron(call('Bearer short'))).toBe(false);
    delete process.env.CRON_SECRET;
    expect(fromCron(call('Bearer '))).toBe(false);
  });
  it('both jobs refuse a caller without the secret before touching the database', async () => {
    process.env.CRON_SECRET = SECRET;
    for (const POST of [retentionPOST, digestPOST]) {
      const res = await POST({ request: call('Bearer nope'), site: new URL('https://shroomieshq.xyz') } as never);
      expect(res.status).toBe(401);
    }
    for (const ALL of [retentionALL, digestALL]) expect((await ALL({} as never)).status).toBe(405);
  });
});

describe('digest email', () => {
  it('carries counts and the admin link only', () => {
    const { subject, text } = digest({ queue: 4, flagged: 1, hidden: 2 }, 'https://shroomieshq.xyz/');
    expect(subject).toBe('Muro: 6 notas esperan revisión');
    expect(text).toContain('En la cola: 4 (1 dudosas)');
    expect(text).toContain('Ocultas por denuncias: 2');
    expect(text).toContain('https://shroomieshq.xyz/admin/');
    expect(digest({ queue: 1, flagged: 0, hidden: 0 }, 'https://x.dev').subject).toBe('Muro: 1 nota espera revisión');
  });
});
