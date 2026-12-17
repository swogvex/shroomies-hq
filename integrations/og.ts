// Share cards (14-spec-return-loop, B2-OG board): after the build, every page that carries <meta name="shq:og"> (written
// by Base.astro from the page's own data) gets its 1200 × 630 PNG, drawn with satori and rasterised with resvg, and the
// meta is removed from the HTML. Our own fonts (static instances in og-fonts/), the brand SVGs and stickers; cover art
// only on release cards. A card that fails to draw falls back to the badge on paper.
import type { AstroIntegration } from 'astro';
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import satori from 'satori';
import sharp from 'sharp';
import { t, type Locale } from '../src/i18n/index.ts';
import { formatDate } from '../src/lib/dates.ts';
import { lcdText } from '../src/lib/lcd.ts';
import { OG_H as H, OG_W as W, type OgCard } from '../src/lib/og.ts';

type Node = { type: string; props: Record<string, unknown> };
type Style = Record<string, string | number>;
const h = (type: string, style: Style, ...children: (Node | string | false | undefined)[]): Node => ({
  type,
  props: { style: { display: 'flex', boxSizing: 'border-box', ...style }, children: children.filter((c) => c !== false && c !== undefined) },
});
const img = (src: string, w: number, hgt: number, style: Style = {}): Node => ({ type: 'img', props: { src, width: w, height: hgt, style } });

const font = (file: string) => readFileSync(new URL(`og-fonts/${file}`, import.meta.url));
const FONTS = [
  { name: 'Narrow', data: font('anybody-900-55.ttf'), weight: 900 as const },
  { name: 'Mid', data: font('anybody-900-120.ttf'), weight: 900 as const },
  { name: 'Wide', data: font('anybody-900-150.ttf'), weight: 900 as const },
  { name: 'Body', data: font('atkinson-400.ttf'), weight: 400 as const },
  { name: 'Body', data: font('atkinson-700.ttf'), weight: 700 as const },
  { name: 'Marker', data: font('permanent-marker.ttf'), weight: 400 as const },
  { name: 'LCD', data: font('vt323.ttf'), weight: 400 as const },
];
// resvg draws the live text inside the brand SVGs and stickers (Anybody 900 at several widths, Atkinson)
const RESVG_FONTS = ['anybody-900-55.ttf', 'anybody-900-120.ttf', 'anybody-900-150.ttf', 'atkinson-400.ttf', 'atkinson-700.ttf', 'permanent-marker.ttf'].map((f) => fileURLToPath(new URL(`og-fonts/${f}`, import.meta.url)));

const resvgOptions = (width: number) => ({ fitTo: { mode: 'width' as const, value: width }, font: { fontFiles: RESVG_FONTS, loadSystemFonts: false, defaultFontFamily: 'Atkinson Hyperlegible Next' } });
// resvg ignores our fonts inside an SVG nested as an image, so the brand marks and stickers go in as PNGs at 2×
const rasters = new Map<string, string>();
const svg = (path: string, width: number) => {
  const key = `${path}@${width}`;
  if (!rasters.has(key)) {
    const png = new Resvg(readFileSync(new URL(`../public/${path}`, import.meta.url), 'utf8'), resvgOptions(width * 2)).render().asPng();
    rasters.set(key, `data:image/png;base64,${png.toString('base64')}`);
  }
  return rasters.get(key)!;
};

// em widths measured from the instances (average capitals, a little extra so the estimate errs wide)
const EM = { Narrow: 0.43, Mid: 0.92, Wide: 1.14, Mixed: 0.88 } as const;

/** The biggest size (≤ max) at which the text wraps into the box without breaking a word. */
export function fit(text: string, em: number, box: { w: number; h: number }, max: number, lh = 0.9): number {
  const words = text.split(/\s+/);
  for (let size = max; size > 20; size -= 2) {
    const width = (s: string) => s.length * em * size;
    if (words.some((w) => width(w) > box.w)) continue;
    let lines = 1;
    let line = '';
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (width(next) > box.w) { lines++; line = w; } else line = next;
    }
    if (lines * size * lh <= box.h) return size;
  }
  return 20;
}

const C = { ink: '#121216', paper: '#ededea', strobe: '#2335f0', aura: '#ff4a1c', auraText: '#c23815', lemon: '#fff36b', cork: '#d9c7a0', muted: '#c9cbd6', mutedInk: '#4a4b55' };
const grain = (dot: string): Style => ({
  backgroundImage: `radial-gradient(circle, ${dot} 1.2px, transparent 1.6px)`,
  backgroundSize: '6px 6px',
});

/** Fan line and URL: on every card, inside the safe zone. */
const foot = (locale: Locale, ink: string, muted: string) =>
  h('div', { position: 'absolute', left: 60, right: 60, bottom: 36, justifyContent: 'space-between', alignItems: 'baseline', fontFamily: 'Body', fontSize: 28 },
    h('span', { color: muted }, t(locale, 'aura.fanLine')),
    h('span', { color: ink, fontWeight: 700 }, 'shroomieshq.xyz'),
  );

const frame = (bg: Style, ...children: (Node | false | undefined)[]) =>
  h('div', { width: W, height: H, position: 'relative', overflow: 'hidden', fontFamily: 'Body', ...bg }, ...children);

const at = (style: Style, child: Node) => h('div', { position: 'absolute', ...style }, child);

async function cover(file: string | null): Promise<string | null> {
  if (!file) return null;
  const jpg = await sharp(fileURLToPath(new URL(`../src/assets/covers/${file}`, import.meta.url))).resize(388, 388, { fit: 'cover' }).jpeg({ quality: 88 }).toBuffer();
  return `data:image/jpeg;base64,${jpg.toString('base64')}`;
}

export async function cardTree(card: OgCard, locale: Locale): Promise<Node> {
  switch (card.kind) {
    case 'badge':
      return frame({ backgroundColor: C.paper, ...grain('rgba(18,18,22,.10)') },
        at({ left: 96, top: 60, transform: 'rotate(-6deg)' }, img(svg('brand/badge.svg', 430), 430, 430)),
        at({ left: 560, top: 205 }, img(svg('brand/wordmark.svg', 580), 580, 155)),
        foot(locale, C.ink, C.mutedInk),
      );

    case 'default': {
      const title = card.title.toUpperCase();
      return frame({ backgroundColor: C.paper, ...grain('rgba(18,18,22,.10)') },
        at({ left: 52, top: 52, transform: 'rotate(-4deg)' }, img(svg('brand/flyer.svg', 300), 300, 380)),
        at({ left: 410, top: 70 }, img(svg('brand/wordmark.svg', 660), 660, 177)),
        h('div', { position: 'absolute', left: 424, top: 260, width: 520, height: 280, alignItems: 'center' },
          h('p', { margin: 0, fontFamily: 'Wide', fontSize: fit(title, EM.Wide, { w: 520, h: 250 }, 84, 0.95), lineHeight: 0.95, color: C.ink }, title)),
        at({ left: 960, top: 290, transform: 'rotate(-8deg)' }, img(svg('stickers/mix-for-tiff.svg', 160), 160, 160)),
        at({ left: 1030, top: 410, transform: 'rotate(10deg)' }, img(svg('stickers/bunny-fruit.svg', 130), 130, 130)),
        foot(locale, C.ink, C.mutedInk),
      );
    }

    case 'song': {
      const title = card.title.toUpperCase();
      const day = lcdText(formatDate(card.day, locale, { weekday: 'short', day: 'numeric', month: 'short' }).replace(/[.,]/g, ''));
      return frame({ backgroundColor: C.ink },
        h('div', { position: 'absolute', left: 60, top: 48, alignItems: 'center', gap: 14, padding: '6px 22px', borderRadius: 14, backgroundImage: 'linear-gradient(#cff57a, #a8db43)', color: '#17230a', fontFamily: 'LCD', fontSize: 44 },
          h('div', { width: 0, height: 0, borderTop: '11px solid transparent', borderBottom: '11px solid transparent', borderLeft: '18px solid #17230a' }),
          `${lcdText(t(locale, 'home.songChip'))} · ${day}`,
        ),
        h('div', { position: 'absolute', left: 56, top: 130, width: 800, height: 370, flexDirection: 'column', justifyContent: 'center', gap: 26 },
          h('p', { margin: 0, fontFamily: 'Wide', fontSize: fit(title, EM.Wide, { w: 800, h: 290 }, 190, 0.88), lineHeight: 0.88, color: '#ffffff' }, title),
          h('p', { margin: 0, marginLeft: 4, fontSize: 32, color: C.muted }, `${t(locale, 'mixtape.from', { release: card.release, year: card.year })} · ${t(locale, 'home.same')}`),
        ),
        at({ right: 10, top: 110, transform: 'rotate(8deg)' }, img(svg('stickers/over-ears.svg', 300), 300, 300)),
        foot(locale, '#ffffff', C.muted),
      );
    }

    case 'release': {
      const art = await cover(card.cover);
      const title = card.title.toUpperCase();
      const meta = [
        t(locale, `type.${card.type}` as 'type.album'),
        formatDate(card.date, locale),
        card.tracks === 1 ? t(locale, 'release.track') : t(locale, 'release.tracks', { n: String(card.tracks) }),
      ].join(' · ');
      const box: Style = { width: 400, height: 400, border: '6px solid #ffffff', boxShadow: `16px 16px 0 ${C.ink}` };
      return frame({ backgroundColor: C.strobe, ...grain('rgba(255,255,255,.09)') },
        at({ left: 60, top: 54, transform: 'rotate(-2deg)' },
          art
            ? h('div', box, img(art, 388, 388))
            : h('div', { ...box, backgroundColor: C.ink, padding: 28, alignItems: 'flex-end' },
                h('p', { margin: 0, fontFamily: 'Narrow', fontSize: fit(title, EM.Narrow, { w: 332, h: 330 }, 150, 0.85), lineHeight: 0.85, color: '#ffffff' }, title))),
        h('div', { position: 'absolute', left: 540, top: 50, width: 600, height: 430, flexDirection: 'column', justifyContent: 'center', gap: 22 },
          h('p', { margin: 0, fontSize: 30, fontWeight: 700, color: '#dfe3ff' }, meta),
          h('p', { margin: 0, marginLeft: -4, fontFamily: 'Wide', fontSize: fit(title, EM.Wide, { w: 600, h: 250 }, 120, 0.9), lineHeight: 0.9, color: '#ffffff' }, title),
          h('p', { margin: 0, marginTop: 6, width: 540, fontSize: 28, lineHeight: 1.3, color: '#ffffff' }, t(locale, 'og.releaseLine')),
        ),
        foot(locale, '#ffffff', '#dfe3ff'),
      );
    }

    case 'journal': {
      const kicker = [t(locale, 'og.journal'), formatDate(card.date, locale), t(locale, `journal.${card.type}` as 'journal.tour')].join(' · ').toUpperCase();
      return frame({ backgroundColor: C.cork, ...grain('rgba(18,18,22,.08)') },
        h('div', { position: 'absolute', left: 72, top: 40, width: 880, height: 480, alignItems: 'center' },
        h('div', { position: 'relative', width: 880, flexDirection: 'column', gap: 18, padding: '40px 44px', backgroundColor: '#ffffff', border: `4px solid ${C.ink}`, boxShadow: `16px 16px 0 ${C.ink}`, transform: 'rotate(-1.5deg)' },
          h('div', { position: 'absolute', top: -22, left: 360, width: 180, height: 44, backgroundColor: 'rgba(255,255,255,.7)', transform: 'rotate(-3deg)' }),
          h('p', { margin: 0, fontSize: 28, fontWeight: 700, color: C.auraText }, kicker),
          h('p', { margin: 0, fontFamily: 'Mid', fontSize: fit(card.title, EM.Mixed, { w: 790, h: 250 }, 76, 1.02), lineHeight: 1.02, color: C.ink }, card.title),
        )),
        at({ right: 34, top: 300, transform: 'rotate(10deg)' }, img(svg('stickers/ict-lax.svg', 220), 220, 220)),
        foot(locale, C.ink, C.mutedInk),
      );
    }

    case 'since': {
      const digits = String(card.days).length;
      const peak = Math.max(2, ...card.spark);
      const lastOn = card.spark.findLastIndex((c) => c > 0);
      const by = card.credit !== 'Tiffany Day' ? ` (${card.credit})` : '';
      return frame({ backgroundColor: C.ink },
        h('div', { position: 'absolute', left: 56, top: 30, right: 60, alignItems: 'flex-start', gap: 36 },
          h('p', { margin: 0, fontFamily: 'Narrow', fontSize: digits <= 2 ? 380 : digits === 3 ? 300 : 230, lineHeight: 0.82, color: '#ffffff' }, String(card.days)),
          h('div', { flexDirection: 'column', gap: 20, paddingTop: 34, flex: 1 },
            h('p', { margin: 0, fontFamily: 'Wide', fontSize: fit(t(locale, 'og.since'), EM.Wide, { w: 1080 - (digits <= 2 ? 360 : digits === 3 ? 400 : 420), h: 150 }, 64, 1), lineHeight: 1, color: '#ffffff' }, t(locale, 'og.since')),
            h('p', { margin: 0, fontSize: 30, color: C.muted }, `${card.title}${by} · ${formatDate(card.date, locale)}`),
          ),
        ),
        h('div', { position: 'absolute', left: 60, right: 60, bottom: 104, height: 170, alignItems: 'flex-end', gap: 10 },
          ...card.spark.map((c, i) => h('div', { flex: 1, height: `${Math.max(6, Math.round((c / peak) * 100))}%`, backgroundColor: c === 0 ? '#3a3b46' : i === lastOn ? C.aura : C.strobe, borderRadius: 3 })),
        ),
        foot(locale, '#ffffff', C.muted),
      );
    }

    case 'wall': {
      const title = t(locale, 'wall.title').toUpperCase();
      return frame({ backgroundColor: C.cork, ...grain('rgba(18,18,22,.08)') },
        h('div', { position: 'absolute', left: 70, top: 72, width: 470, height: 400, padding: 38, backgroundColor: C.lemon, boxShadow: '8px 12px 0 rgba(0,0,0,.25)', transform: 'rotate(-4deg)', fontFamily: 'Marker', fontSize: 64, lineHeight: 1.1, color: C.ink }, t(locale, 'og.wallNote')),
        h('div', { position: 'absolute', left: 640, top: 360, width: 380, height: 160, backgroundColor: C.strobe, transform: 'rotate(-3deg)' }),
        h('div', { position: 'absolute', left: 590, top: 120, width: 440, height: 250, padding: 30, alignItems: 'center', backgroundColor: '#ffffff', border: `4px dashed ${C.ink}`, transform: 'rotate(5deg)' },
          h('p', { margin: 0, fontFamily: 'Mid', fontSize: fit(title, EM.Mid, { w: 372, h: 180 }, 76, 0.95), lineHeight: 0.95, color: C.ink }, title)),
        at({ right: 30, top: 24, transform: 'rotate(10deg)' }, img(svg('stickers/streak-30.svg', 190), 190, 190)),
        foot(locale, C.ink, C.ink),
      );
    }

    case 'aura': {
      const q = t(locale, 'og.auraQ').toUpperCase();
      return frame({ backgroundColor: C.paper, ...grain('rgba(18,18,22,.10)') },
        h('div', { position: 'absolute', left: 0, top: 380, width: W, height: 120, backgroundColor: C.aura }),
        at({ left: 70, top: 56, transform: 'rotate(-6deg)' }, img(svg('brand/badge.svg', 420), 420, 420)),
        h('div', { position: 'absolute', left: 540, top: 40, width: 600, height: 340, alignItems: 'center' },
          h('p', { margin: 0, fontFamily: 'Wide', fontSize: fit(q, EM.Wide, { w: 600, h: 300 }, 104, 0.92), lineHeight: 0.92, color: C.ink }, q)),
        at({ left: 960, top: 340, transform: 'rotate(12deg)' }, img(svg('stickers/echo-well.svg', 170), 170, 170)),
        foot(locale, C.ink, C.mutedInk),
      );
    }
  }
}

export async function renderCard(card: OgCard, locale: Locale): Promise<Buffer> {
  const out = await satori((await cardTree(card, locale)) as never, { width: W, height: H, fonts: FONTS });
  const png = new Resvg(out, resvgOptions(W)).render().asPng();
  return sharp(png).png({ palette: true, quality: 90, effort: 8 }).toBuffer(); // ~4× smaller; flat colours stay exact
}

const unescape = (s: string) => s.replace(/&(quot|amp|lt|gt|#39|#x27);/g, (_, e: string) => ({ quot: '"', amp: '&', lt: '<', gt: '>', '#39': "'", '#x27': "'" })[e]!);
const META = /<meta name="shq:og" content="([^"]*)"\s*\/?>/;

function* htmlFiles(dir: string): Generator<string> {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* htmlFiles(p);
    else if (e.name.endsWith('.html')) yield p;
  }
}

export default function og(): AstroIntegration {
  return {
    name: 'shq:og',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        let n = 0;
        for (const file of htmlFiles(root)) {
          const html = readFileSync(file, 'utf8');
          const m = META.exec(html);
          if (!m) continue;
          const { card, locale, file: png } = JSON.parse(unescape(m[1]!)) as { card: OgCard; locale: Locale; file: string };
          let image: Buffer;
          try {
            image = await renderCard(card, locale);
          } catch (e) {
            logger.warn(`${png}: ${(e as Error).message}; the badge stands in`);
            image = await renderCard({ kind: 'badge' }, locale);
          }
          const out = join(root, png);
          mkdirSync(dirname(out), { recursive: true });
          writeFileSync(out, image);
          writeFileSync(file, html.replace(m[0], ''));
          n++;
        }
        logger.info(`share cards: ${n}`);
      },
    },
  };
}
