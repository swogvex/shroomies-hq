// Apple's official 30-second previews (iTunes lookup, fetched at build time by scripts/sync-discography.ts).
// The browser asks Apple for the audio only when the visitor presses play.

/** One song's preview: the m4a and the song's own Apple Music page. */
export type Preview = { audio: string; apple: string };
/** Release MusicBrainz id → track number → preview. */
export type Previews = Record<string, Record<number, Preview>>;
/** The fields of an iTunes lookup song result that matter here. */
export type AppleSong = { collectionId: number; trackNumber: number; discNumber?: number; trackName: string; previewUrl?: string; trackViewUrl?: string };

/** The album id at the end of an Apple Music link (…/album/name/1425833451 or …/album/1425833451?i=…). */
export const appleAlbumId = (url: string) => url.match(/\/album\/(?:[^/?]+\/)?(\d+)/)?.[1] ?? null;

/** Title without "(feat. …)", "- Remix" punctuation or case, so "Bubble (feat. X)" meets "bubble". */
const key = (title: string) => title.toLowerCase().replace(/\s*[([].*?[)\]]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');

/**
 * Pairs a release's tracks with Apple's songs of the same album: by title first, by position when the album has
 * the same number of songs (a guest feature is matched by title only, since its position belongs to someone else's album).
 */
export function matchPreviews(tracks: readonly { n: number; title: string }[], songs: readonly AppleSong[]): Record<number, Preview> {
  const out: Record<number, Preview> = {};
  // only Apple's own hosts reach the page (the links go into href and the audio src)
  const usable = songs.filter((s) => s.previewUrl?.startsWith('https://audio-ssl.itunes.apple.com/') && s.trackViewUrl?.startsWith('https://music.apple.com/') && (s.discNumber ?? 1) === 1);
  for (const t of tracks) {
    const s = usable.find((s) => key(s.trackName) === key(t.title)) ?? (songs.length === tracks.length ? usable.find((s) => s.trackNumber === t.n) : undefined);
    if (s) out[t.n] = { audio: s.previewUrl!, apple: s.trackViewUrl!.replace(/[?&]uo=\d+/, '') };
  }
  return out;
}
