// Wall text checks shared by the form (instant feedback) and the API (the authority): 16-moderation steps 1–2.
// The word lists are NOT here: they stay on the server (filter.ts) so the page never ships them.

export const MAX_MESSAGE = 280;
export const MAX_NICKNAME = 24;

const pictographic = /[\p{Extended_Pictographic}️]/u;

/** NFKC, control and invisible characters out (an emoji joiner between emoji stays), whitespace collapsed, trimmed. */
export function normalise(text: string): string {
  const chars = [...text.normalize('NFKC')];
  return chars
    .filter((c, i) => {
      if (c === '‍') return pictographic.test(chars[i - 1] ?? '') && pictographic.test(chars[i + 1] ?? '');
      return !/[\p{Cc}\p{Cf}]/u.test(c) || /\s/.test(c);
    })
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Length as the database counts it (code points). */
export const length = (text: string) => [...text].length;

export type ContactKind = 'email' | 'link' | 'handle' | 'phone';
export type Span = { kind: ContactKind; start: number; end: number };

const TLD = 'com|net|org|io|me|co|xyz|fan|app|dev|link|ly|gg|tv|fm|es|us|uk|de|fr|it|mx|ar|cl|pe|br|ca|au|jp|info|biz|tk|be|to|cc|site|online|store|shop|live|page|bio|im';
const patterns: [ContactKind, RegExp][] = [
  ['email', /[\p{L}\p{N}._%+-]+(?:@|\s?\(at\)\s?|\s?\[at\]\s?)[\p{L}\p{N}-]+(?:\s?(?:\.|\(dot\)|\[dot\])\s?[\p{L}\p{N}-]+)+/giu],
  ['link', /(?:https?:\/\/|www\.)\S+/giu],
  // "site . com" counts only with spaces on both sides: "loved it. It was…" must stay a sentence
  ['link', new RegExp(`(?<![\\p{L}\\p{N}@.-])[\\p{L}\\p{N}-]+(?:\\.[\\p{L}\\p{N}-]+)*(?:\\.| \\. )(?:${TLD})\\b(?:/\\S*)?`, 'giu')],
  ['handle', /(?<![\p{L}\p{N}_.])@[\p{L}\p{N}_.]{2,}/gu],
  ['phone', /\+?\s?\d(?:[\s().\-/]{0,2}\d){6,}/gu],
];
const yearsOnly = /^(?:(?:19|20)\d\d[\s./-]*)+$/; // "2017 2021 2026" is a timeline, not a phone

/** Every email, link, @handle and phone number in the text, as spans to mask. */
export function findContacts(text: string): Span[] {
  const spans: Span[] = [];
  for (const [kind, re] of patterns) {
    for (const m of text.matchAll(re)) {
      if (kind === 'phone' && yearsOnly.test(m[0].trim())) continue;
      const start = m.index!;
      const end = start + m[0].length;
      if (!spans.some((s) => start < s.end && end > s.start)) spans.push({ kind, start, end });
    }
  }
  return spans.sort((a, b) => a.start - b.start);
}

/** The text with each contact span replaced by dots of the same length (the "CAN'T PIN THIS" state). */
export function mask(text: string, spans: Span[]): string {
  let out = text;
  for (const s of [...spans].reverse()) out = out.slice(0, s.start) + '•'.repeat(s.end - s.start) + out.slice(s.end);
  return out;
}
