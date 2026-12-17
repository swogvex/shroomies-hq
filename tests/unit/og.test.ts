import { mkdirSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { fit, renderCard } from '../../integrations/og';
import type { OgCard } from '../../src/lib/og';
import { ogAlt, ogPath } from '../../src/lib/og';

const cards: OgCard[] = [
  { kind: 'default', title: 'Sticker album' },
  { kind: 'badge' },
  { kind: 'song', title: 'Start Over', release: 'HALO', year: '2026', day: '2026-11-24' },
  { kind: 'release', title: 'HALO', type: 'album', date: '2026-04-03', tracks: 13, cover: null },
  { kind: 'journal', title: 'Spring 2027: Seoul, Tokyo and North America', date: '2026-11-15', type: 'tour' },
  { kind: 'since', days: 42, title: 'MEANT TO BE', credit: 'Tiffany Day & glaive', date: '2026-10-13', spark: [0, 1, 0, 2, 0, 1, 0, 0, 1, 0, 3, 0, 1, 0] },
  { kind: 'wall' },
  { kind: 'aura' },
];
const preview = process.env.OG_PREVIEW_DIR; // set it to look at the cards

describe('share cards', () => {
  it('fit keeps every word whole and the lines inside the box', () => {
    const size = fit('SPRING 2027 SEOUL TOKYO AND NORTH AMERICA', 1, { w: 600, h: 200 }, 120);
    expect('AMERICA'.length * size).toBeLessThanOrEqual(600);
    expect(fit('A', 1, { w: 600, h: 200 }, 120)).toBe(120);
  });

  it('one file per page and language', () => {
    expect(ogPath('/')).toBe('/og/home.png');
    expect(ogPath('/es/')).toBe('/og/es.png');
    expect(ogPath('/music/halo/')).toBe('/og/music--halo.png');
  });

  for (const locale of ['en', 'es'] as const) {
    it(`every kind draws a 1200 × 630 PNG with alt text (${locale})`, async () => {
      for (const card of cards) {
        const png = await renderCard(card, locale);
        const meta = await sharp(png).metadata();
        expect([meta.format, meta.width, meta.height]).toEqual(['png', 1200, 630]);
        expect(ogAlt(card, locale)).not.toMatch(/\{\w+\}/);
        if (preview) {
          mkdirSync(preview, { recursive: true });
          writeFileSync(`${preview}/${card.kind}-${locale}.png`, png);
        }
      }
    }, 60_000);
  }
});
