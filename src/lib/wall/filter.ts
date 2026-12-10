// Server-only moderation filter (16-moderation steps 3–4). The lists are data files the owner reviews;
// they never reach the browser and are never echoed back to a visitor.
import enHard from './lists/en.txt?raw';
import esHard from './lists/es.txt?raw';
import soft from './lists/soft.txt?raw';

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };

/** Lowercase, accents off, common leetspeak undone, everything else that is not a letter or digit → one space.
 *  `glue` drops symbols inside words instead ("fu-ck", "wh.ore" → one word). */
export function fold(text: string, glue = false): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[013457@$!]/g, (c) => LEET[c]!)
    .replace(/[^\p{L}\p{N}]+/gu, (m) => (glue && !/\s/.test(m) ? '' : ' '))
    .trim();
}

/** A list file → one regex. One entry per line, `#` comments, `word*` also matches longer words.
 *  Each letter may repeat ("fuuuck") but none may be dropped: "nigger" never matches "Niger", "rape" never "rapper". */
function compile(...lists: string[]): RegExp {
  const entries = lists
    .flatMap((l) => l.split('\n'))
    .map((l) => l.replace(/#.*/, '').trim())
    .filter(Boolean)
    .map((l) => {
      const prefix = l.endsWith('*');
      const body = [...fold(l.replace(/\*$/, ''))].map((c) => (c === ' ' ? ' ' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '+')).join('');
      return body + (prefix ? '[^ ]*' : '');
    });
  return new RegExp(`(?<![^ ])(?:${[...new Set(entries)].join('|')})(?![^ ])`, 'u');
}
const hard = compile(enHard, esHard);
const doubtful = compile(soft);

export type Verdict = { block: true } | { block: false; flagged: boolean; reason: string | null };

/** Hard list → block; soft list, shouting or long repeats → stored but reviewed first. Input is already normalised. */
export function judge(...texts: string[]): Verdict {
  const all = texts.filter(Boolean).join(' ');
  const plain = fold(all);
  // also read it with symbols glued ("fu-ck") and with single letters joined ("k y s", "n i g g e r")
  const forms = [plain, fold(all, true), plain.replace(/(?<![^ ])(\p{L}) (?=\p{L}(?![^ ]))/gu, '$1')];
  if (forms.some((f) => hard.test(f))) return { block: true };
  const reasons: string[] = [];
  if (forms.some((f) => doubtful.test(f))) reasons.push('word');
  const caps = all.replace(/[^\p{L}]/gu, '');
  if (caps.length >= 20 && caps.replace(/[^\p{Lu}]/gu, '').length / caps.length > 0.7) reasons.push('caps');
  if (/(.)\1{5,}/u.test(all)) reasons.push('repeat');
  return { block: false, flagged: reasons.length > 0, reason: reasons.join(',') || null };
}
