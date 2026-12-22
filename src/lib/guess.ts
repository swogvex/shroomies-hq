// Guess the release (14-spec-return-loop, idea 6): one unmarked disc per calendar date, the same for everyone on that date.
import { daysSinceEpoch } from './dates.ts';
import { seededShuffle } from './song-of-day.ts';

export const TRIES = 5;
const FIRST_DAY = '2026-12-22'; // disc #1

/** One day's game as stored. The answer is kept too: a rebuild with a new release reshuffles, and must not change a started game. */
export type Game = { day: string; answer: string; guesses: string[] };

export const discNumber = (day: string) => Math.max(1, daysSinceEpoch(day) - daysSinceEpoch(FIRST_DAY) + 1);

/** The release (slug) of a date: every release once before any repeats. */
export function discFor(slugs: readonly string[], day: string): string {
  return seededShuffle(slugs, 'shq-guess')[daysSinceEpoch(day) % slugs.length]!;
}

/** Today's game from whatever the browser has stored: another day, unknown releases or a damaged value start afresh. */
export function gameFor(stored: Partial<Record<keyof Game, unknown>>, slugs: readonly string[], day: string): Game {
  const known = (s: unknown): s is string => typeof s === 'string' && slugs.includes(s);
  if (stored.day !== day || !known(stored.answer) || !Array.isArray(stored.guesses)) return { day, answer: discFor(slugs, day), guesses: [] };
  const guesses = [...new Set(stored.guesses.filter(known))];
  const hit = guesses.indexOf(stored.answer);
  return { day, answer: stored.answer, guesses: guesses.slice(0, hit < 0 ? TRIES : Math.min(hit + 1, TRIES)) };
}

export const isWon = (g: Game) => g.guesses.at(-1) === g.answer;
export const isOver = (g: Game) => isWon(g) || g.guesses.length >= TRIES;

/** "3/5", or "X/5" when the disc kept its secret. */
export const score = (g: Game) => `${isWon(g) ? g.guesses.length : 'X'}/${TRIES}`;

export function shareText(g: Game): string {
  const used = isWon(g) ? g.guesses.length : 0;
  return `Shroomies HQ guess #${discNumber(g.day)} · ${score(g)} ${'🍄'.repeat(used)}${'⬜'.repeat(TRIES - used)}`;
}

/** The last clue: the title's first letter and how many letters and digits it has. */
export function titleClue(title: string): { first: string; n: number } {
  const chars = title.match(/[\p{L}\p{N}]/gu) ?? [];
  return { first: (chars[0] ?? '?').toUpperCase(), n: chars.length };
}
