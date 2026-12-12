import { describe, expect, it } from 'vitest';
import { appleAlbumId, matchPreviews, type AppleSong } from '../../src/lib/previews';

const song = (n: number, name: string, extra: Partial<AppleSong> = {}): AppleSong => ({
  collectionId: 1,
  trackNumber: n,
  trackName: name,
  previewUrl: `https://audio-ssl.itunes.apple.com/${n}.m4a`,
  trackViewUrl: `https://music.apple.com/us/album/x/1?i=${n}&uo=4`,
  ...extra,
});

describe('apple previews', () => {
  it('reads the album id from both link shapes', () => {
    expect(appleAlbumId('https://music.apple.com/jp/album/1425833451')).toBe('1425833451');
    expect(appleAlbumId('https://music.apple.com/us/album/bubble/1425833451?i=1425833453')).toBe('1425833451');
    expect(appleAlbumId('https://open.spotify.com/album/abc')).toBeNull();
  });

  it('matches by title, ignoring case, punctuation and (feat. …)', () => {
    const out = matchPreviews([{ n: 1, title: "Don't Go" }], [song(4, 'Dont Go (feat. Someone)'), song(1, 'Other')]);
    expect(out[1]).toEqual({ audio: 'https://audio-ssl.itunes.apple.com/4.m4a', apple: 'https://music.apple.com/us/album/x/1?i=4' });
  });

  it('falls back to the position only when the album has the same number of songs', () => {
    const tracks = [{ n: 1, title: 'A' }, { n: 2, title: 'B' }];
    expect(Object.keys(matchPreviews(tracks, [song(1, 'A (Live)x'), song(2, 'Bee')]))).toEqual(['1', '2']);
    // a guest feature: one track of someone else's longer album, never matched by position
    expect(matchPreviews([{ n: 1, title: 'Mine' }], [song(1, 'Theirs'), song(2, 'Other')])).toEqual({});
  });

  it('skips songs without a preview and second discs', () => {
    expect(matchPreviews([{ n: 1, title: 'A' }], [song(1, 'A', { previewUrl: undefined })])).toEqual({});
    expect(matchPreviews([{ n: 1, title: 'A' }], [song(1, 'A', { discNumber: 2 })])).toEqual({});
  });

  it('keeps only links on Apple\'s own hosts', () => {
    expect(matchPreviews([{ n: 1, title: 'A' }], [song(1, 'A', { previewUrl: 'https://evil.example/a.m4a' })])).toEqual({});
    expect(matchPreviews([{ n: 1, title: 'A' }], [song(1, 'A', { trackViewUrl: 'javascript:alert(1)' })])).toEqual({});
  });
});
