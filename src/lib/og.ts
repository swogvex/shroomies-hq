// Share cards (14-spec-return-loop, B2-OG board). A page describes its card here; Base.astro writes the meta tags and
// integrations/og.ts draws the 1200 × 630 PNG at build from the same description. Fan notes never become cards.
import { t, type Locale } from '../i18n';
import { formatDate } from './dates';

export type OgCard =
  | { kind: 'default'; title: string }
  | { kind: 'badge' }
  | { kind: 'song'; title: string; release: string; year: string; day: string }
  /** cover: a file in src/assets/covers/, or null for a typographic cover */
  | { kind: 'release'; title: string; type: string; date: string; tracks: number; cover: string | null }
  | { kind: 'journal'; title: string; date: string; type: string }
  | { kind: 'since'; days: number; title: string; credit: string; date: string; spark: number[] }
  | { kind: 'wall' }
  | { kind: 'aura' };

export const OG_W = 1200;
export const OG_H = 630;

/** Where a page's card is served: one file per page and language. */
export const ogPath = (pagePath: string) => `/og/${pagePath.replace(/^\/|\/$/g, '').replaceAll('/', '--') || 'home'}.png`;

export function ogAlt(card: OgCard, locale: Locale): string {
  switch (card.kind) {
    case 'default': return t(locale, 'og.altDefault', { title: card.title });
    case 'badge': return t(locale, 'og.altBadge');
    case 'song': return t(locale, 'og.altSong', { title: card.title, release: card.release });
    case 'release': return t(locale, 'og.altRelease', { title: card.title, type: t(locale, `type.${card.type}` as 'type.album'), date: formatDate(card.date, locale, { day: 'numeric', month: 'long', year: 'numeric' }) });
    case 'journal': return t(locale, 'og.altJournal', { title: card.title });
    case 'since': return t(locale, 'og.altSince', { n: String(card.days), title: card.title });
    case 'wall': return t(locale, 'og.altWall');
    case 'aura': return t(locale, 'og.altAura');
  }
}
