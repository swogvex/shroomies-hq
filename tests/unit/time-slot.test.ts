import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isBassfluff, slotFor } from '../../src/lib/time-slot';
import { eraIds } from '../../src/lib/discography';

describe('slotFor', () => {
  it('follows the four slot boundaries', () => {
    expect([5, 6, 11, 12, 17, 18, 20, 21, 0].map(slotFor)).toEqual(
      ['night', 'morning', 'morning', 'afternoon', 'afternoon', 'sunset', 'sunset', 'night', 'night'],
    );
  });

  it('runs Bassfluff from midnight to 4 a.m.', () => {
    expect([23, 0, 3, 4].map(isBassfluff)).toEqual([false, true, true, false]);
  });

  it('matches public/init.js for every hour', () => {
    const src = readFileSync(new URL('../../public/init.js', import.meta.url), 'utf8');
    for (let hour = 0; hour < 24; hour++) {
      const html = { dataset: {} as Record<string, string> };
      const RealDate = Date;
      const env = {
        document: { documentElement: html },
        localStorage: { getItem: () => null },
        matchMedia: () => ({ matches: false }),
        Date: class extends RealDate { getHours() { return hour; } },
      };
      new Function(...Object.keys(env), src)(...Object.values(env));
      expect(html.dataset.slot, `hour ${hour}`).toBe(slotFor(hour));
      expect('bassfluff' in html.dataset, `bassfluff at ${hour}`).toBe(isBassfluff(hour));
    }
  });

  it('applies a stored era skin from eraIds before first paint, and nothing else', () => {
    const src = readFileSync(new URL('../../public/init.js', import.meta.url), 'utf8');
    for (const era of [...eraIds, 'bogus', null]) {
      const html = { dataset: {} as Record<string, string> };
      const env = {
        document: { documentElement: html },
        localStorage: { getItem: (k: string) => (k === 'shq:era' ? era : null) },
        matchMedia: () => ({ matches: false }),
      };
      new Function(...Object.keys(env), src)(...Object.values(env));
      expect(html.dataset.era, String(era)).toBe(era && (eraIds as readonly string[]).includes(era) ? era : undefined);
    }
  });
});
