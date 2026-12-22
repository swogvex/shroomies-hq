import { describe, expect, it } from 'vitest';
import { discFor, discNumber, gameFor, isOver, isWon, shareText, titleClue } from '../../src/lib/guess';

const slugs = Array.from({ length: 38 }, (_, i) => `r${i}`);
const day = '2026-12-24';
const game = (guesses: string[]) => ({ day, answer: 'r1', guesses });

describe('guess the release', () => {
  it('gives one disc per date and uses every release before repeating', () => {
    const days = Array.from({ length: 38 }, (_, i) => new Date(Date.UTC(2026, 11, 22 + i)).toISOString().slice(0, 10));
    expect(new Set(days.map((d) => discFor(slugs, d))).size).toBe(38);
    expect(discNumber('2026-12-22')).toBe(1);
    expect(discNumber('2027-01-01')).toBe(11);
    expect(discNumber('2020-01-01')).toBe(1); // a wrong clock never shows #-2546
  });

  it('keeps a started game, even if a new release reshuffles the rotation', () => {
    expect(gameFor(game(['r2']), slugs, day)).toEqual(game(['r2']));
    expect(gameFor(game(['r2']), slugs, '2026-12-25').guesses).toEqual([]);
  });

  it('starts afresh from a damaged value and drops what does not belong', () => {
    const fresh = { day, answer: discFor(slugs, day), guesses: [] };
    for (const bad of [{}, { day }, { day, answer: 'nope', guesses: [] }, { day, answer: 'r1', guesses: 'r2' }, { day, answer: 7, guesses: [] }]) {
      expect(gameFor(bad, slugs, day)).toEqual(fresh);
    }
    expect(gameFor({ day, answer: 'r1', guesses: ['r2', null, 'x', 'r2', 'r1', 'r3'] }, slugs, day)).toEqual(game(['r2', 'r1']));
    expect(gameFor(game(['r2', 'r3', 'r4', 'r5', 'r6', 'r7']), slugs, day).guesses).toHaveLength(5);
  });

  it('knows when it ends and shares the score without the answer', () => {
    expect(isOver(game(['r2']))).toBe(false);
    const won = game(['r2', 'r3', 'r1']);
    expect([isWon(won), isOver(won)]).toEqual([true, true]);
    expect(shareText(won)).toBe('Shroomies HQ guess #3 · 3/5 🍄🍄🍄⬜⬜');
    const lost = game(['r2', 'r3', 'r4', 'r5', 'r6']);
    expect([isWon(lost), isOver(lost)]).toEqual([false, true]);
    expect(shareText(lost)).toBe('Shroomies HQ guess #3 · X/5 ⬜⬜⬜⬜⬜');
  });

  it('counts only letters and digits in the title clue', () => {
    expect(titleClue("I'M ALIVE")).toEqual({ first: 'I', n: 7 });
    expect(titleClue('PRETTY4U')).toEqual({ first: 'P', n: 8 });
  });
});
