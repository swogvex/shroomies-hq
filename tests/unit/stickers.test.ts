import { describe, expect, it } from 'vitest';
import { cleanOwned, decodeBackup, encodeBackup, hintFor, merge, recordVisit, visitRules, type Progress } from '../../src/lib/stickers';

const known = new Set(['flash', 'start-over', 'real-gold', 'wub']);
const eras = new Set(['halo', 'ltf']);
const album = [
  { id: 'flash', unlock: 'first-visit' },
  { id: 'day-one', unlock: 'not-live-yet' }, // a rule that cannot fire yet: no hint until it ships
  { id: 'start-over', unlock: 'song-of-day-listened' },
];
const p = (o: Partial<Progress> = {}): Progress => ({ stickers: {}, visits: [], era: null, opened: [], ...o });

describe('stickers', () => {
  it('repairs a visits list with anything but dates in it', () => {
    expect(recordVisit([{ toString: 1 }, null, '<b>', '2026-12-01'] as unknown as string[], '2026-12-02')).toEqual(['2026-12-01', '2026-12-02']);
  });

  it('drops stored stickers whose date is not a date', () => {
    expect(cleanOwned({ flash: '2026-12-01', wub: { toString: 1 }, bubble: '<b>' })).toEqual({ flash: '2026-12-01' });
  });

  it('counts different days once, oldest first, keeping the newest 60', () => {
    expect(recordVisit(['2026-12-02', '2026-12-01'], '2026-12-02')).toEqual(['2026-12-01', '2026-12-02']);
    const many = Array.from({ length: 70 }, (_, i) => `2026-0${1 + Math.floor(i / 28)}-${String((i % 28) + 1).padStart(2, '0')}`);
    const kept = recordVisit(many, '2026-12-12');
    expect(kept).toHaveLength(60);
    expect(kept.at(-1)).toBe('2026-12-12');
  });

  it('a visit fires first-visit, then second-day, then streak-30 on the thirtieth different day', () => {
    expect(visitRules(['2026-12-01'])).toEqual(['first-visit']);
    expect(visitRules(['2026-12-01', '2026-12-03'])).toEqual(['first-visit', 'second-day']);
    expect(visitRules(Array.from({ length: 30 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`))).toContain('streak-30');
  });

  it('hints only after three days without a find, and only for a sticker that can be found today', () => {
    const owned = { flash: '2026-12-01' };
    expect(hintFor(album, { stickers: owned, visits: ['2026-12-01', '2026-12-02', '2026-12-03'] })).toBeNull();
    expect(hintFor(album, { stickers: owned, visits: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'] })?.id).toBe('start-over');
    expect(hintFor(album, { stickers: { ...owned, 'start-over': '2026-12-01' }, visits: ['2026-12-02', '2026-12-03', '2026-12-04'] })).toBeNull();
  });

  it('a backup code round-trips', () => {
    const mine = p({ stickers: { flash: '2026-12-01', 'real-gold': '2026-12-05' }, visits: ['2026-12-01', '2026-12-05'], era: 'ltf', opened: ['flash'] });
    const code = encodeBackup(mine);
    expect(code).toMatch(/^SHQ1-[A-Za-z0-9_-]+-[0-9a-z]{4}$/);
    expect(code.length).toBeLessThan(1024);
    expect(decodeBackup(code, known, eras)).toEqual(mine);
  });

  it('rejects a typo, a cut-off paste, unknown stickers and bad dates', () => {
    const code = encodeBackup(p({ stickers: { flash: '2026-12-01' } }));
    expect(decodeBackup(code.slice(0, -1) + (code.endsWith('a') ? 'b' : 'a'), known, eras)).toBeNull();
    expect(decodeBackup(code.slice(0, 20), known, eras)).toBeNull();
    expect(decodeBackup('hello', known, eras)).toBeNull();
    expect(decodeBackup(encodeBackup(p({ stickers: { 'not-a-sticker': '2026-12-01' } })), known, eras)).toBeNull();
    expect(decodeBackup(encodeBackup(p({ stickers: { flash: '<img>' } })), known, eras)).toBeNull();
  });

  it('restoring merges and never loses a sticker', () => {
    const mine = p({ stickers: { flash: '2026-12-10', wub: '2026-12-11' }, visits: ['2026-12-10', '2026-12-11'], opened: ['wub'] });
    const theirs = p({ stickers: { flash: '2026-12-01', 'real-gold': '2026-12-02' }, visits: ['2026-12-01'], era: 'halo', opened: ['flash'] });
    expect(merge(mine, theirs)).toEqual({
      stickers: { flash: '2026-12-01', 'real-gold': '2026-12-02', wub: '2026-12-11' },
      visits: ['2026-12-01', '2026-12-10', '2026-12-11'],
      era: 'halo',
      opened: ['wub', 'flash'],
    });
  });
});
