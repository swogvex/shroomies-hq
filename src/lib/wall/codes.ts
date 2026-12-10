// Delete codes (17-security): 10 characters from 31 (no 0/O/1/I/L), shown once as SHRM-XXXXX-XXXXX,
// stored only as SHA-256(code + pepper). 31^10 ≈ 8 × 10^14 codes: guessing one is out of reach.
import { randomChars, sha256 } from '../crypto';

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export function newCode(): { code: string; shown: string } {
  const code = randomChars(10, ALPHABET);
  return { code, shown: `SHRM-${code.slice(0, 5)}-${code.slice(5)}` };
}

/** What a visitor pasted, back to the 10 characters (prefix, dashes, spaces and case forgiven), or null. */
export function readCode(input: unknown): string | null {
  if (typeof input !== 'string' || input.length > 40) return null;
  const c = input.toUpperCase().replace(/^\s*SHRM/, '').replace(/[\s-]/g, '');
  return c.length === 10 && [...c].every((ch) => ALPHABET.includes(ch)) ? c : null;
}

export const hashCode = (code: string, pepper: string) => sha256(code + pepper);
