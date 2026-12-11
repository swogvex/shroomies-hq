// Fan wall notes as DOM, shared by the wall and the home preview. Every visitor text goes in with textContent:
// nothing from the API is ever parsed as HTML.
import { read, readJSON, write, writeJSON } from '../lib/storage';

export const REACTIONS = [
  ['shroom', '🍄'],
  ['cd', '💿'],
  ['bolt', '⚡'],
  ['heart', '🫶'],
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

/** Counts on the keys stay short (1.2K) so four always fit in one row; the label keeps the exact number. */
const short = (n: number) => (n < 1000 ? String(n) : new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n));

const STYLES = new Set(['postit', 'ticket', 'cutout', 'cdr', 'tape', 'sticker']);

/** One note on the cork. `interactive` adds the reaction buttons and the report menu (the wall, not the preview). */
export function noteEl(n: Note, s: Strings, lang: string, opts: { featured?: boolean; interactive?: boolean } = {}): HTMLLIElement {
  const li = el('li', 'wall-note');
  li.dataset.style = opts.featured ? 'week' : STYLES.has(n.style) ? n.style : 'postit';
  li.dataset.id = n.id;
  const where = countryName(n.country, lang);

  if (n.sealed) {
    li.dataset.sealed = '';
    const date = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${n.openOn}T00:00:00Z`));
    li.append(el('span', 'seal', '✶'), el('p', 'sealed-title', fill(s.sealed!, { date })), el('p', 'meta', [s.sealedNote, where].filter(Boolean).join(' · ')));
    return li;
  }

  li.append(el('span', 'pin'));
  if (opts.featured) li.append(el('p', 'week-label', `★ ${s.week}`));
  else if (n.style === 'ticket') li.append(el('p', 'admit', 'ADMIT ONE'));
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
    b.append(el('span', 'glyph', glyph), el('span', 'count', short(n.counts?.[key] ?? 0)));
    b.setAttribute('aria-label', fill(s.react!, { name: s[`r.${key}`]!, n: String(n.counts?.[key] ?? 0) }));
    bar.append(b);
  }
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
export function showCounts(note: HTMLElement, counts: Partial<Record<Emoji, number>>, mine: Emoji | undefined, s: Strings) {
  for (const b of note.querySelectorAll<HTMLButtonElement>('[data-react]')) {
    const key = b.dataset.react as Emoji;
    const n = String(counts[key] ?? 0);
    b.querySelector('.count')!.textContent = short(counts[key] ?? 0);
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
