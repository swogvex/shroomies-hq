// Build-time music data for the pages: the corrected discography, covers, mixtapes, song of the day and shows.
// Wrong references in mixtapes or song-of-day.md fail the build with the file and the reference to fix.
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import sharp from 'sharp';
import raw from '../data/discography.json';
import previewData from '../data/previews.json';
import type { Preview, Previews } from './previews.ts';
import { applyCorrections, ownTracks, songKey, type EraId, type Release } from './discography.ts';
import type { Links, RawRelease, Track } from './musicbrainz.ts';
import { matches, songOfDay } from './song-of-day.ts';
import { aroundDay, utcDateKey } from './dates.ts';
import tour from '../data/tour.json';
import { mergeShows, type Show } from './tour.ts';
import { buildDeck } from './aura.ts';

/** Drafts show everywhere except the production site, so previews and local builds can review them. */
export const published = (e: { data: { draft?: boolean } }) => !e.data.draft || process.env.VERCEL_ENV !== 'production';

const coverFiles = import.meta.glob<ImageMetadata>('../assets/covers/*', { eager: true, import: 'default' });
const coverImage = (file: string | null) => (file ? coverFiles[`../assets/covers/${file}`] : undefined);

/** Spine colours from the approved boards; each release gets the one nearest its cover's dominant colour. */
const spines = { flash: [255, 255, 255], night: [58, 60, 72], plush: [255, 143, 199], aura: [255, 74, 28], peri: [154, 166, 255], lemon: [255, 243, 107], strobe: [35, 53, 240], grass: [63, 154, 58] } as const;
export type Spine = keyof typeof spines;

async function spineFor(file: string | null): Promise<Spine> {
  if (!file) return 'night';
  const { dominant: d } = await sharp(`src/assets/covers/${file}`).stats();
  const dist = ([r, g, b]: readonly number[]) => (r - d.r) ** 2 + (g - d.g) ** 2 + (b - d.b) ** 2;
  return (Object.keys(spines) as Spine[]).reduce((a, b) => (dist(spines[b]) < dist(spines[a]) ? b : a));
}

export type ShelfRelease = Omit<Release, 'tracks'> & {
  tracks: (Track & { preview?: Preview })[];
  image?: ImageMetadata;
  /** the cover file in src/assets/covers/ (the share card reads it) */
  coverFile: string | null;
  spine: Spine;
  listen: Links;
  lyrics: Record<string, string>;
  note?: CollectionEntry<'releases'>;
  durationMs: number | null;
};

let cache: Promise<ShelfRelease[]> | undefined;

/** Every visible release, oldest first, with the owner's fan layer (releases/*.md) merged in. */
export function discography(): Promise<ShelfRelease[]> {
  return (cache ??= (async () => {
    const corrections = (await getEntry('discography-corrections', 'discography-corrections'))!.data;
    const eras = (await getCollection('eras')).map((e) => ({ id: e.id as EraId, startsOn: e.data.startsOn }));
    const notes = new Map((await getCollection('releases', published)).map((n) => [n.id, n]));
    const releases = applyCorrections(raw as RawRelease[], corrections, eras);
    for (const slug of notes.keys()) if (!releases.some((r) => r.slug === slug)) throw new Error(`src/content/releases/${slug}.md: no release with that slug in the discography`);
    return Promise.all(
      releases.map(async (r) => {
        const note = notes.get(r.slug);
        const cover = note?.data.cover ?? r.cover;
        const ms = r.tracks.map((t) => t.durationMs);
        return {
          ...r,
          tracks: r.tracks.map((t) => ({ ...t, preview: (previewData as Previews)[r.mbid]?.[t.n] })),
          image: coverImage(cover),
          coverFile: cover ?? null,
          spine: await spineFor(cover),
          listen: { ...r.links, ...note?.data.listen },
          lyrics: note?.data.lyricsSource ?? {},
          note,
          durationMs: ms.length && ms.every((m) => m !== null) ? ms.reduce((a, b) => a! + b!, 0) : null,
        };
      }),
    );
  })());
}

export type TrackRef = Track & { release: ShelfRelease };

/** A mixtape or song-of-day reference resolved against every release (guest and remix tracks included). */
export function resolve(releases: readonly ShelfRelease[], ref: string, where: string): TrackRef {
  for (const release of releases) {
    const t = release.tracks.find((t) => matches(ref)({ ...t, release: release.slug }));
    if (t) return { ...t, release };
  }
  throw new Error(`${where}: "${ref}" matches no track in the discography (use a recording id or release-slug#track-number)`);
}

export async function mixtapes() {
  const releases = await discography();
  return (await getCollection('mixtapes', published))
    .sort((a, b) => a.data.order - b.data.order)
    .map((m) => ({ ...m, tracks: m.data.tracks.map((ref) => resolve(releases, ref, `src/content/mixtapes/${m.id}.md`)) }));
}

/** Song of the day for the UTC build date and the day either side, so the browser can switch to the visitor's local date. */
export async function songsOfDays(today = utcDateKey()) {
  const releases = await discography();
  const rules = (await getEntry('song-of-day', 'song-of-day'))!.data;
  for (const ref of [...Object.values(rules.pins), ...rules.exclude]) resolve(releases, ref, 'src/content/song-of-day.md');
  const catalogue = ownTracks(releases);
  return Object.fromEntries(aroundDay(today).map((d) => [d, songOfDay(catalogue, d, rules)!])) as Record<string, (typeof catalogue)[number]>;
}

/** Surprise me pool: her own songs (no collabs, remixes or features) minus song-of-day.md exclusions, as "slug#n". */
export async function surprisePool(): Promise<string[]> {
  const releases = await discography();
  const { exclude } = (await getEntry('song-of-day', 'song-of-day'))!.data;
  const solo = new Set(releases.filter((r) => r.type !== 'collab').map((r) => r.slug));
  return ownTracks(releases)
    .filter((t) => solo.has(t.release) && !exclude.some((ref) => matches(ref)(t)))
    .map((t) => `${t.release}#${t.n}`);
}

let auraCache: ReturnType<typeof loadAura> | undefined;
async function loadAura() {
  const releases = await discography();
  const aura = (await getEntry('aura', 'aura'))!.data;
  const { deck, missing, unknown } = buildDeck(releases, aura.songs);
  // a new song without feelings stays out of the reading; the build never fails for it (25-spec)
  if (missing.length) console.warn(`[aura] src/content/aura.md: no feelings yet, left out of the reading: ${missing.join(' · ')}`);
  if (unknown.length) console.warn(`[aura] src/content/aura.md: these titles match none of her songs: ${unknown.join(' · ')}`);
  return { ...aura, deck: await Promise.all(deck.map(async (s) => ({ ...s, spotify: listenFor(releases, s).spotify ?? null, track: await songTrack(releases, s) }))) };
}
/** The aura reading: aura.md plus the deck of songs that can come out, each with where it plays. */
export const auraReading = () => (auraCache ??= loadAura());

/** Show filter of the shelf: singles include remixes, collabs include her guest features. */
export const showGroup = { album: 'albums', ep: 'eps', single: 'singles', remix: 'singles', collab: 'collabs', guest: 'collabs' } as const;

/** 3:21 style duration. */
export const duration = (ms: number) => {
  const s = Math.round(ms / 1000);
  return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/**
 * Where a song can be played: the single of that song when it has a Spotify link (its embed starts on the song),
 * otherwise the release it is shown from.
 */
export function listenFor(releases: readonly ShelfRelease[], song: { title: string; release: string }): Links {
  const title = songKey(song.title);
  const single = releases.find((r) => r.type === 'single' && r.listen.spotify && r.tracks.length === 1 && songKey(r.tracks[0]!.title) === title);
  return (single ?? releases.find((r) => r.slug === song.release))?.listen ?? {};
}

/** One song in the site's own player: Apple's 30-second preview, its Apple Music page, a small cover. */
export type PlayerTrack = { n: number; title: string; audio: string; apple: string; cover?: string; unlock?: string[] };

/** Sticker rules a song fires when it starts playing: any LOVER TOFU FRUIT song gives The meadow. */
const playRules = (release: string) => (release.startsWith('lover-tofu-fruit') ? ['play-ltf'] : []);

const thumb = async (image?: ImageMetadata) => image && (await getImage({ src: image, width: 128, height: 128, format: 'webp', quality: 70 })).src;

/** Every track of a release that has a preview, for the release page's player. */
export async function releaseTracks(r: ShelfRelease): Promise<PlayerTrack[]> {
  const cover = await thumb(r.image);
  return r.tracks.flatMap((t) => (t.preview ? [{ n: t.n, title: t.title, ...t.preview, cover, unlock: playRules(r.slug) }] : []));
}

/** A song for the player: its own track's preview, or the same song on another release (its single), else null. */
export async function songTrack(releases: readonly ShelfRelease[], song: { title: string; release: string; n?: number }): Promise<PlayerTrack | null> {
  const title = songKey(song.title);
  const own = releases.find((r) => r.slug === song.release);
  const mine = own?.tracks.find((t) => t.preview && (song.n ? t.n === song.n : songKey(t.title) === title));
  const other = mine ? undefined : releases.find((r) => r.type !== 'remix' && r.tracks.some((t) => t.preview && songKey(t.title) === title));
  const t = mine ?? other?.tracks.find((t) => t.preview && songKey(t.title) === title);
  return t ? { n: t.n, title: song.title, ...t.preview!, cover: await thumb((mine ? own : other)!.image), unlock: playRules(song.release) } : null;
}

export type PoolTrack = PlayerTrack & { release: string; releaseTitle: string; year: number };

/** Every song of her own that has a preview, each with the release it comes from (the echo well, the radio dial). */
export async function previewPool(): Promise<PoolTrack[]> {
  const releases = await discography();
  const songs = await Promise.all(
    (await surprisePool()).map(async (ref) => {
      const [slug, n] = ref.split('#') as [string, string];
      const r = releases.find((x) => x.slug === slug)!;
      const tr = r.tracks.find((x) => x.n === Number(n))!;
      const track = await songTrack(releases, { title: tr.title, release: slug, n: tr.n });
      return track && { ...track, release: slug, releaseTitle: r.title, year: Number(r.date.slice(0, 4)) };
    }),
  );
  return songs.filter((x) => x !== null);
}

/** Size step (0 = biggest … 3) for a huge display title, so its longest word never breaks and long titles stay short. */
export function titleFit(title: string): 0 | 1 | 2 | 3 {
  const longest = Math.max(...title.split(/\s+/).map((w) => w.length));
  const step = (longest <= 5 ? 0 : longest <= 8 ? 1 : longest <= 11 ? 2 : 3) + (title.length > 30 ? 2 : title.length > 18 ? 1 : 0);
  return Math.min(step, 3) as 0 | 1 | 2 | 3;
}

/** Every show: the synced official feed (src/data/tour.json) fixed by the owner's tours.md. */
export async function allShows(): Promise<Show[]> {
  const { shows: manual, hide } = (await getEntry('tours', 'tours'))!.data;
  return mergeShows(tour as Show[], manual, hide);
}

/** Journal entries in one language, newest first, with their slug (file name without the language folder). */
export async function journal(locale: string) {
  return (await getCollection('journal', (e) => e.id.startsWith(`${locale}/`) && published(e)))
    .map((e) => ({ ...e, slug: e.id.slice(locale.length + 1) }))
    .sort((a, b) => b.data.date.localeCompare(a.data.date) || a.slug.localeCompare(b.slug));
}
