// Monday digest (16-moderation): how many notes wait, sent to the owner through Resend. Counts only: no note text
// ever reaches the mailbox. Nothing waiting, no email.
import type { APIRoute } from 'astro';
import { db, env, fail, fromCron, json } from '../../../lib/wall/server';

export const prerender = false;

export function digest(c: { queue: number; flagged: number; hidden: number }, site: string) {
  const subject = `Muro: ${c.queue + c.hidden} ${c.queue + c.hidden === 1 ? 'nota espera' : 'notas esperan'} revisión`;
  const text = [
    'Resumen semanal del muro de Shroomies HQ.',
    '',
    `En la cola: ${c.queue}${c.flagged ? ` (${c.flagged} dudosas)` : ''}`,
    `Ocultas por denuncias: ${c.hidden}`,
    '',
    `Revisar: ${new URL('/admin/', site)}`,
  ].join('\n');
  return { subject, text };
}

export const POST: APIRoute = async ({ request, site }) => {
  if (!fromCron(request)) return json({ error: 'unauthorised' }, 401);
  try {
    const [c] = await db()`select count(*) filter (where status = 'pending')::int as queue,
                                  count(*) filter (where status = 'pending' and flagged)::int as flagged,
                                  count(*) filter (where status = 'hidden')::int as hidden from notes`;
    const counts = c as { queue: number; flagged: number; hidden: number };
    if (counts.queue + counts.hidden === 0) return json({ sent: false, ...counts });
    const { subject, text } = digest(counts, site?.href ?? new URL(request.url).origin);
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env('MOD_EMAIL_FROM'), to: [env('MOD_EMAIL_TO')], subject, text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw Object.assign(new Error('resend'), { code: String(res.status) });
    return json({ sent: true, ...counts });
  } catch (e) {
    return fail('digest', e);
  }
};

/** Any other method: 405 (17-security). */
export const ALL: APIRoute = () => json({ error: 'method' }, 405, { Allow: 'POST' });
