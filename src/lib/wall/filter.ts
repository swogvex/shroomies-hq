// Server-only moderation filter (16-moderation steps 3–4). The lists are data files the owner reviews;
// they never reach the browser and are never echoed back to a visitor.
import enHard from './lists/en.txt?raw';
import esHard from './lists/es.txt?raw';
import soft from './lists/soft.txt?raw';

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };

/** Lowercase, accents off, common leetspeak undone, repeated letters squeezed: "Fuuuck" and "f4ck" fold alike. */
export function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[013457@$!]/g, (c) => LEET[c]!)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/(\p{L})\1+/gu, '$1')
    .trim();
}

/** A list file: one entry per line, `#` comments; `word*` also matches words that start with it. */
type Entry = { words: string[]; prefix: boolean };
function parse(list: string): Entry[] {
  return list
    .split('\n')
    .map((l) => l.replace(/#.*/, '').trim())
    .filter(Boolean)
    .map((l) => ({ prefix: l.endsWith('*'), words: fold(l.replace(/\*$/, '')).split(' ') }));
}
const hard = [...parse(enHard), ...parse(esHard)];
const doubtful = parse(soft);

function hits(tokens: string[], entries: Entry[]): boolean {
  return entries.some(({ words, prefix }) =>
    tokens.some((_, i) =>
      words.every((w, j) => {
        const t = tokens[i + j];
        return t !== undefined && (t === w || (prefix && j === words.length - 1 && t.startsWith(w)));
      }),
    ),
  );
}

export type Verdict = { block: true } | { block: false; flagged: boolean; reason: string | null };

/** Hard list → block; soft list, shouting or long repeats → stored but reviewed first. Input is already normalised. */
export function judge(...texts: string[]): Verdict {
  const all = texts.filter(Boolean).join(' ');
  const tokens = fold(all).split(' ');
  // the same text without spaces catches "f u c k" spelled out letter by letter
  const letters = fold(all).replace(/\b(\p{L}) (?=\p{L}\b)/gu, '$1').split(' ');
  if (hits(tokens, hard) || hits(letters, hard)) return { block: true };
  const reasons: string[] = [];
  if (hits(tokens, doubtful)) reasons.push('word');
  const caps = all.replace(/[^\p{L}]/gu, '');
  if (caps.length >= 20 && caps.replace(/[^\p{Lu}]/gu, '').length / caps.length > 0.7) reasons.push('caps');
  if (/(.)\1{5,}/u.test(all)) reasons.push('repeat');
  return { block: false, flagged: reasons.length > 0, reason: reasons.join(',') || null };
}
