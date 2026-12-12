// Fan wall notes as DOM, shared by the wall and the home preview. Every visitor text goes in with textContent:
// nothing from the API is ever parsed as HTML.
import { read, readJSON, write, writeJSON } from '../lib/storage';

export const REACTIONS = [
  ['shroom', '🍄'],
  ['cd', '💿'],
  ['bolt', '⚡'],
  ['heart', '❤️'],
] as const;
export type Emoji = (typeof REACTIONS)[number][0];

export type Note = {
  id: string;
  style: string;
  country: string | null;
  sealed?: boolean;
  openOn?: string;
  message?: string;
  nickname?: string | null;
  counts?: Partial<Record<Emoji, number>>;
};
export type Page = { featured: Note | null; notes: Note[]; next: string | null };

/** The page's strings, read once from data-strings (JSON written by Astro at build time). */
export type Strings = Record<string, string>;
export const fill = (s: string, vars: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

export const countryName = (code: string | null, lang: string) => {
  if (!code) return '';
  try {
    return new Intl.DisplayNames([lang], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
};

/** The reaction this device gave each note (one per note; reacting again changes it). */
export const myReactions = () => readJSON<Record<string, Emoji>>('wall-reacted', {});
export const saveReaction = (id: string, emoji: Emoji) => writeJSON('wall-reacted', { ...myReactions(), [id]: emoji });

/** Counts on the keys stay at three characters (999, 1K, 12K) so four always fit in one row; the label keeps the exact number. */
const short = (n: number) => (n < 1000 ? String(n) : new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 0 }).format(n));

const STYLES = new Set(['postit', 'ticket', 'cutout', 'cdr', 'tape', 'sticker']);
const PINS = ['aura', 'strobe', 'lemon', 'plush', 'lcd-1'];

/** Numbers in [0, 1) that depend only on the note id, so a note lands in the same spot, tilt and pin on every visit. */
export function scatter(id: string): () => number {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Where the note sits on the cork (CSSOM custom properties, allowed by the CSP; the CSS turns them into lengths). */
function place(li: HTMLElement, id: string, featured: boolean) {
  const r = scatter(id);
  const tilt = featured ? -0.75 : (r() * 2 - 1) * 3.5;
  li.style.setProperty('--tilt', `${tilt.toFixed(2)}deg`);
  li.style.setProperty('--pin-x', `${(30 + r() * 40).toFixed(1)}%`);
  li.style.setProperty('--pin', `var(--c-${featured ? 'lemon' : PINS[Math.floor(r() * PINS.length)]})`);
  li.style.setProperty('--tape-tilt', `${((r() * 2 - 1) * 6).toFixed(1)}deg`);
  li.dataset.serial = String(Math.floor(r() * 900000) + 100000);
}

export type Box = { id: string; w: number; h: number };
export type Spot = { x: number; y: number };

/**
 * Spots on the cork for boxes in order (px, top-left corners), never overlapping and always inside `width`. Each box
 * takes the highest free spot it can find, but among spots about as high (within `jitter`) it picks one at random,
 * leaning away from the note placed just before, so the first row fills left, right and middle in no order, gaps
 * under short notes get filled, and the board stays short. Seeded by the ids: the same notes land in the same spots on every visit, and adding notes at the end never
 * moves the ones already placed.
 */
export function pack(boxes: Box[], width: number, gap: { x: number; y: number; jitter: number; wander: number }): { spots: Spot[]; height: number } {
  const taken: (Spot & { w: number; h: number })[] = [];
  const free = (x: number, y: number, w: number, h: number) =>
    taken.every((t) => x + w + gap.x <= t.x + 0.01 || t.x + t.w + gap.x <= x + 0.01 || y + h + gap.y <= t.y + 0.01 || t.y + t.h + gap.y <= y + 0.01);
  const spots = boxes.map(({ id, w: wide, h: tall }) => {
    const r = scatter(`${id}:spot`);
    const w = Math.min(wide, width);
    const h = tall + r() * gap.y * 0.6; // a little drop of its own, so neighbours never line up like a grid
    const room = width - w;
    // the edges, beside each note and (`wander`) a few random spots: a narrow cork takes none, they would leave gaps
    // too thin for another note
    const xs = [0, room, ...Array.from({ length: gap.wander }, () => r() * room)];
    for (const t of taken) xs.push(t.x + t.w + gap.x, t.x - gap.x - w);
    const ys = [0, ...taken.map((t) => t.y + t.h + gap.y)].sort((a, b) => a - b);
    const last = taken.at(-1);
    let best = { x: 0, y: 0, score: Infinity };
    for (const x of xs) {
      if (x < -0.01 || x > room + 0.01) continue;
      const y = ys.find((y) => free(x, y, w, h))!; // the lowest one is always free
      const away = last ? Math.abs(x + w / 2 - (last.x + last.w / 2)) / width : 0;
      const score = y + gap.jitter * (r() - away);
      if (score < best.score) best = { x: Math.min(Math.max(x, 0), room), y, score };
    }
    taken.push({ x: best.x, y: best.y, w, h });
    return { x: best.x, y: best.y + h - tall };
  });
  return { spots, height: Math.max(0, ...spots.map((s, i) => s.y + boxes[i]!.h)) };
}

/** One note on the cork. `interactive` adds the reaction buttons and the report menu (the wall, not the preview). */
export function noteEl(n: Note, s: Strings, lang: string, opts: { featured?: boolean; interactive?: boolean } = {}): HTMLLIElement {
  const li = el('li', 'wall-note');
  li.dataset.style = opts.featured ? 'week' : STYLES.has(n.style) ? n.style : 'postit';
  li.dataset.id = n.id;
  place(li, n.id, !!opts.featured);
  const where = countryName(n.country, lang);

  if (n.sealed) {
    li.dataset.sealed = '';
    const date = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${n.openOn}T00:00:00Z`));
    li.append(el('span', 'pin'), el('span', 'seal', '✶'), el('p', 'sealed-title', fill(s.sealed!, { date })), el('p', 'meta', [s.sealedNote, where].filter(Boolean).join(' · ')));
    return li;
  }

  li.append(el('span', 'pin'));
  if (opts.featured) li.append(el('p', 'week-label', `★ ${s.week}`));
  else if (n.style === 'ticket') {
    const stub = el('div', 'stub');
    stub.setAttribute('aria-hidden', 'true'); // print on the ticket, not part of the message
    stub.append(el('span', 'admit', 'ADMIT ONE'), el('span', 'serial', `Nº ${li.dataset.serial}`));
    li.append(stub);
  }
  li.append(el('p', 'msg', n.message ?? ''));
  const meta = el('div', 'meta');
  const who = el('p', 'who');
  who.append(el('span', 'nick', n.nickname || s.anon), ...(where ? [document.createTextNode(` · ${where}`)] : []));
  meta.append(who);
  li.append(meta);
  if (opts.interactive) {
    meta.append(...moreMenu(s));
    li.append(reactionBar(n, s));
  }
  return li;
}

function reactionBar(n: Note, s: Strings): HTMLDivElement {
  const bar = el('div', 'reacts');
  const mine = myReactions()[n.id];
  for (const [key, glyph] of REACTIONS) {
    const b = el('button', 'react');
    b.type = 'button';
    b.dataset.react = key;
    b.setAttribute('aria-pressed', String(mine === key));
    b.append(el('span', 'glyph', glyph), el('span', 'count'));
    bar.append(b);
  }
  showCounts(bar, n.counts ?? {}, mine, s);
  return bar;
}

/** The ⋯ button beside the nickname and its one-item menu (Report). */
function moreMenu(s: Strings): [HTMLButtonElement, HTMLDivElement] {
  const more = el('button', 'more', '⋯');
  more.type = 'button';
  more.setAttribute('aria-label', s.more!);
  more.setAttribute('aria-expanded', 'false');
  const menu = el('div', 'menu');
  menu.hidden = true;
  const report = el('button', 'report', s.report);
  report.type = 'button';
  menu.append(report);
  return [more, menu];
}

/** Counts after a reaction, shown at once and corrected by the server's answer. */
export function showCounts(note: Element, counts: Partial<Record<Emoji, number>>, mine: Emoji | undefined, s: Strings) {
  for (const b of note.querySelectorAll<HTMLButtonElement>('[data-react]')) {
    const key = b.dataset.react as Emoji;
    const n = String(counts[key] ?? 0);
    b.querySelector('.count')!.textContent = short(counts[key] ?? 0);
    b.dataset.n = n; // the exact count: the shown one may be shortened (1K)
    b.setAttribute('aria-pressed', String(mine === key));
    b.setAttribute('aria-label', fill(s.react!, { name: s[`r.${key}`]!, n }));
  }
}

/** The device id: a random UUID kept in this browser, only ever sent to be hashed (one reaction per device). */
export function deviceId(): string {
  const known = read('device');
  if (known && /^[0-9a-f-]{36}$/i.test(known)) return known;
  const id = crypto.randomUUID();
  write('device', id);
  return id;
}
