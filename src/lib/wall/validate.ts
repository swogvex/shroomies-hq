// Request bodies of the wall API (13-spec-wall): known fields only, every value checked, nothing coerced silently.
import { COUNTRIES } from './countries';
import { MAX_MESSAGE, MAX_NICKNAME, findContacts, length, normalise, type ContactKind } from './text';

export const STYLES = ['postit', 'ticket', 'cutout', 'cdr', 'tape', 'sticker'] as const;
export const EMOJI = ['shroom', 'cd', 'bolt', 'heart'] as const;
export const CAPSULES = ['birthday', 'halo'] as const; // her birthday (30 Jan) · HALO anniversary (3 Apr)
export type Style = (typeof STYLES)[number];
export type Emoji = (typeof EMOJI)[number];

type Body = Record<string, unknown>;
const isObj = (v: unknown): v is Body => typeof v === 'object' && v !== null && !Array.isArray(v);
const only = (b: Body, keys: string[]) => Object.keys(b).every((k) => keys.includes(k));
const str = (v: unknown): v is string => typeof v === 'string';
const opt = (v: unknown) => v === undefined || v === null || v === '';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type NewNote = {
  message: string;
  nickname: string | null;
  country: string | null;
  style: Style;
  capsule: (typeof CAPSULES)[number] | null;
  lang: 'en' | 'es';
  bot: boolean; // honeypot filled or sent too fast: answer as if stored, store nothing
};
export type NoteError = { reason: 'length' } | { reason: 'contact'; kinds: ContactKind[] } | { reason: 'invalid' };

export function parseNote(b: unknown): NewNote | NoteError {
  const keys = ['message', 'nickname', 'country', 'style', 'openOn', 'lang', 'website', 't'];
  if (!isObj(b) || !only(b, keys) || !str(b.message)) return { reason: 'invalid' };
  if (!opt(b.nickname) && !str(b.nickname)) return { reason: 'invalid' };
  if (!opt(b.country) && !(str(b.country) && COUNTRIES.has(b.country))) return { reason: 'invalid' };
  if (!STYLES.includes(b.style as Style)) return { reason: 'invalid' };
  if (!opt(b.openOn) && !CAPSULES.includes(b.openOn as never)) return { reason: 'invalid' };
  if (b.lang !== 'en' && b.lang !== 'es') return { reason: 'invalid' };
  if (!opt(b.website) && !str(b.website)) return { reason: 'invalid' };
  if (typeof b.t !== 'number' || !Number.isFinite(b.t)) return { reason: 'invalid' };

  const message = normalise(b.message);
  const nickname = str(b.nickname) ? normalise(b.nickname) : '';
  if (length(message) < 1 || length(message) > MAX_MESSAGE || length(nickname) > MAX_NICKNAME) return { reason: 'length' };
  const contacts = [...findContacts(message), ...findContacts(nickname)];
  if (contacts.length) return { reason: 'contact', kinds: [...new Set(contacts.map((c) => c.kind))] };
  return {
    message,
    nickname: nickname || null,
    country: str(b.country) && b.country ? b.country : null,
    style: b.style as Style,
    capsule: opt(b.openOn) ? null : (b.openOn as NewNote['capsule']),
    lang: b.lang,
    bot: (str(b.website) && b.website !== '') || b.t < 3000,
  };
}

export function parseReaction(b: unknown): { noteId: string; emoji: Emoji; device: string } | null {
  if (!isObj(b) || !only(b, ['noteId', 'emoji', 'device'])) return null;
  if (!str(b.noteId) || !UUID.test(b.noteId) || !EMOJI.includes(b.emoji as Emoji) || !str(b.device) || !UUID.test(b.device)) return null;
  return { noteId: b.noteId.toLowerCase(), emoji: b.emoji as Emoji, device: b.device.toLowerCase() };
}

export function parseReport(b: unknown): { noteId: string; device: string } | null {
  if (!isObj(b) || !only(b, ['noteId', 'device'])) return null;
  if (!str(b.noteId) || !UUID.test(b.noteId) || !str(b.device) || !UUID.test(b.device)) return null;
  return { noteId: b.noteId.toLowerCase(), device: b.device.toLowerCase() };
}

/** The next opening date of a time capsule, as YYYY-MM-DD (UTC calendar), strictly after today. */
export function capsuleDate(capsule: (typeof CAPSULES)[number], now = new Date()): string {
  const [m, d] = capsule === 'birthday' ? [0, 30] : [3, 3];
  let y = now.getUTCFullYear();
  if (Date.UTC(y, m, d) <= Date.UTC(y, now.getUTCMonth(), now.getUTCDate())) y++;
  return new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
}
