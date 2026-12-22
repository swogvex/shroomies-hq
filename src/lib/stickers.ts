// The sticker album's state and its rules (14-spec-return-loop), kept free of the DOM so it can be unit-tested.
// Everything lives in the visitor's browser: which stickers they found and when, the days they came, the NEW tabs.

/** Sticker id → local date it was found (YYYY-MM-DD). */
export type Owned = Record<string, string>;
export type Progress = { stickers: Owned; visits: string[]; era: string | null; opened: string[] };

export const KEEP_VISITS = 60; // enough for the 30-day streak and the hints, small enough for the backup code
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Rules that can fire today; the gallery waits for its page, so its hints wait too. */
export const LIVE_RULES = new Set([
  'first-visit', 'tracker-visit', 'wall-week-note', 'streak-30', 'song-of-day-listened', 'open-oldest-release',
  '404-shatter', 'second-day', 'aura-twice', 'first-wall-note', 'play-ltf', 'halo-sunset',
  'room-la-radio-night', 'room-la-bed', 'room-la-hook', 'room-la-plant',
  'room-wichita-guitar', 'room-wichita-postcard', 'room-dorm-monitors', 'room-dorm-bunny', 'room-dorm-spindle',
  'room-backstage-controller', 'room-backstage-cases',
]);

/** Today's date added once; the newest KEEP_VISITS different days kept, oldest first. Anything in storage that is not a date is dropped. */
export function recordVisit(visits: readonly string[], today: string): string[] {
  return [...new Set([...visits.filter((d) => typeof d === 'string' && DAY.test(d)), today])].sort().slice(-KEEP_VISITS);
}

/** The stickers in storage, without any entry whose date is not a date. */
export const cleanOwned = (raw: Record<string, unknown>): Owned =>
  Object.fromEntries(Object.entries(raw).filter((e): e is [string, string] => typeof e[1] === 'string' && DAY.test(e[1])));

/** Rules a visit fires on its own: the first visit, a second different day, thirty different days. */
export function visitRules(visits: readonly string[]): string[] {
  return ['first-visit', ...(visits.length >= 2 ? ['second-day'] : []), ...(visits.length >= 30 ? ['streak-30'] : [])];
}

/**
 * One hint after three different days without a new find: the first sticker still missing whose rule can fire.
 * Null otherwise.
 */
export function hintFor<T extends { id: string; unlock: string }>(album: readonly T[], p: Pick<Progress, 'stickers' | 'visits'>): T | null {
  const lastFind = Object.values(p.stickers).sort().at(-1) ?? '';
  if (p.visits.filter((d) => d > lastFind).length < 3) return null;
  return album.find((s) => !p.stickers[s.id] && LIVE_RULES.has(s.unlock)) ?? null;
}

// ---- backup code: SHQ1-<base64url JSON>-<4-char checksum>; restoring merges and never loses a sticker ----

const sum = (s: string) => {
  let h = 0x811c9dc5; // FNV-1a, enough to catch a typo or a cut-off paste
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36).padStart(4, '0').slice(-4);
};
const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

export function encodeBackup(p: Progress): string {
  const body = b64(JSON.stringify({ v: 1, stickers: p.stickers, visits: p.visits.slice(-KEEP_VISITS), era: p.era, opened: p.opened }));
  return `SHQ1-${body}-${sum(body)}`;
}

/** A pasted code back to progress, or null if it is not one of ours (wrong shape, checksum, unknown ids). */
export function decodeBackup(code: string, known: ReadonlySet<string>, eras: ReadonlySet<string>): Progress | null {
  const m = code.trim().match(/^SHQ1-([A-Za-z0-9_-]{1,2000})-([0-9a-z]{4})$/);
  if (!m || sum(m[1]!) !== m[2]) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(unb64(m[1]!));
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (r.v !== 1 || !r.stickers || typeof r.stickers !== 'object' || !Array.isArray(r.visits) || !Array.isArray(r.opened)) return null;
  const stickers: Owned = {};
  for (const [id, day] of Object.entries(r.stickers as Record<string, unknown>)) {
    if (!known.has(id) || typeof day !== 'string' || !DAY.test(day)) return null;
    stickers[id] = day;
  }
  const visits = r.visits.filter((d): d is string => typeof d === 'string' && DAY.test(d));
  const opened = r.opened.filter((id): id is string => typeof id === 'string' && known.has(id));
  const era = typeof r.era === 'string' && eras.has(r.era) ? r.era : null;
  return { stickers, visits: [...new Set(visits)].sort().slice(-KEEP_VISITS), era, opened };
}

/** Both sides together: every sticker (the earliest date), every visit, the NEW tabs already opened on either. */
export function merge(mine: Progress, theirs: Progress): Progress {
  const stickers = { ...theirs.stickers };
  for (const [id, day] of Object.entries(mine.stickers)) if (!stickers[id] || day < stickers[id]!) stickers[id] = day;
  return {
    stickers,
    visits: [...new Set([...mine.visits, ...theirs.visits])].sort().slice(-KEEP_VISITS),
    era: mine.era ?? theirs.era,
    opened: [...new Set([...mine.opened, ...theirs.opened])],
  };
}
