import { describe, expect, it } from 'vitest';
import { randomChars, safeEqual } from '../../src/lib/crypto';
import { hashCode, newCode, readCode } from '../../src/lib/wall/codes';
import { COUNTRIES } from '../../src/lib/wall/countries';
import { fold, judge } from '../../src/lib/wall/filter';
import { findContacts, length, mask, normalise } from '../../src/lib/wall/text';
import { capsuleDate, parseNote, parseReaction, parseReport } from '../../src/lib/wall/validate';

const kinds = (t: string) => findContacts(normalise(t)).map((s) => s.kind);

describe('normalise', () => {
  it('folds compatibility forms, drops invisible characters and collapses whitespace', () => {
    expect(normalise('  ｈｉ​ tiff\n\n\t!! ')).toBe('hi tiff !!');
    expect(normalise('a\u0000b‮c')).toBe('abc');
  });
  it('keeps emoji built with joiners whole', () => {
    expect(normalise('love 👩‍🎤 you')).toBe('love 👩‍🎤 you');
  });
  it('counts code points like Postgres does', () => {
    expect(length('🍄🍄')).toBe(2);
  });
});

describe('contact data (EN and ES notes)', () => {
  it.each([
    ['write me at tiff.fan@gmail.com', 'email'],
    ['escríbeme: fan (at) hotmail (dot) com', 'email'],
    ['check https://example.org/x', 'link'],
    ['go to www.mysite.net', 'link'],
    ['follow x.com/someone', 'link'],
    ['my page is coolfan . xyz', 'link'],
    ['follow me @shroomfan_22', 'handle'],
    ['sígueme en @fan.de.tiff', 'handle'],
    ['call 612 345 678', 'phone'],
    ['llámame al +34 612-34-56-78', 'phone'],
    ['text (316) 555-0199', 'phone'],
  ])('%s → %s', (text, kind) => {
    expect(kinds(text)).toContain(kind);
  });
  it.each([
    'HALO on repeat since 3 Apr 2026',
    'from 2017 2021 2026 with you',
    'my top 5 songs: kansas, halo, loyola',
    'I am 19 and from Spain',
    'see you at the show. Love from Madrid.',
    'te quiero tiff, gracias por todo',
    '10/10 album',
    'I loved it. It was great',
    'hola. es mi canción favorita',
    'gracias. me salvaste el año',
  ])('leaves an ordinary note alone: %s', (text) => {
    expect(kinds(text)).toEqual([]);
  });
  it('masks only the offending part, keeping the length', () => {
    const t = 'love u! mail me a@b.com ok';
    const m = mask(t, findContacts(t));
    expect(m).toBe('love u! mail me ••••••• ok');
    expect(m.length).toBe(t.length);
  });
});

describe('word filter', () => {
  it('folds case, accents and leetspeak; glue joins a word cut by symbols', () => {
    expect(fold('MÁRICÓN')).toBe('maricon');
    expect(fold('sl00ttt')).toBe('sloottt'); // 0→o, letters kept as typed
    expect(fold('k1ll y0urs3lf')).toBe('kill yourself');
    expect(fold('fu-ck y.o.u', true)).toBe('fuck you');
  });
  it.each([
    'you are a whore', 'kill yourself', 'k y s', 'go kill urself', 'K Y S pls', 'hope u get cancer', 'i know where you live',
    'eres una puta', 'mátate', 'MARICÓN', 'r3tard', 'sieg heil', 'n i g g e r', 'niiiiggerrr', 'fu-ck you tiff',
    'w.h.o.r.e', 'muéreteeee', 'h1j0 de put4', 'hijo de puuuta', 'te voy a matar', 'la concha de tu madre',
    'eres un sudaca', 'pinche joto', 'vete a tu pais sudaca', 'go back ching chong', 'tranny', 'subnormal de mierda',
  ])('blocks %s', (t) => {
    expect(judge(normalise(t)).block).toBe(true);
  });
  it('blocks a hateful nickname too', () => {
    expect(judge('nice song', 'slut99').block).toBe(true);
  });
  it.each([
    'SPOILED BITCH is my anthem',
    "You're So Fucking Mean To Me made me cry",
    'APESHIT live was insane',
    'joder qué temazo',
    'la mejor canción de la historia',
    'I listened in Scunthorpe, Essex and Sussex',
    'computer science major crying to HALO',
    'greetings from Nigeria and Niger!',
    'my favourite rapper featured on this',
    'my therapist told me to listen to HALO',
    'spooky season playlist',
    'from Japan and Pakistan with love',
    'a raccoon ate my merch lol',
    'el concierto empezó tarde pero valió la pena',
    'la disputa entre mis amigos: KANSAS o HALO',
    'mi color favorito es el violeta',
    'computadora llena de sus canciones',
    'grape soda and LOVER TOFU FRUIT',
  ])('lets her titles and everyday words through: %s', (t) => {
    expect(judge(normalise(t))).toEqual({ block: false, flagged: false, reason: null });
  });
  it('flags doubtful notes for review instead of blocking', () => {
    expect(judge('she copied that song')).toMatchObject({ block: false, flagged: true, reason: 'word' });
    expect(judge('WHY DOES NOBODY TALK ABOUT THIS ALBUM')).toMatchObject({ flagged: true, reason: expect.stringContaining('caps') });
    expect(judge('HALO!!!!!!!!')).toMatchObject({ flagged: true, reason: 'repeat' });
    expect(judge('qué mono el vinilo negro')).toMatchObject({ block: false, flagged: true });
    expect(judge('she is so mid and overrated')).toMatchObject({ block: false, flagged: true });
    expect(judge('el concierto está retrasado')).toMatchObject({ block: false, flagged: true });
  });
});

describe('note body', () => {
  const ok = { message: 'love you tiff', style: 'postit', lang: 'en', t: 9000 };
  it('accepts a minimal note and trims optional fields to null', () => {
    expect(parseNote({ ...ok, nickname: '', country: '', website: '' })).toEqual({
      message: 'love you tiff', nickname: null, country: null, style: 'postit', capsule: null, lang: 'en', bot: false,
    });
  });
  it('rejects unknown fields, styles, countries and languages', () => {
    expect(parseNote({ ...ok, extra: 1 })).toEqual({ reason: 'invalid' });
    expect(parseNote({ ...ok, style: 'poster' })).toEqual({ reason: 'invalid' });
    expect(parseNote({ ...ok, country: 'XX' })).toEqual({ reason: 'invalid' });
    expect(parseNote({ ...ok, lang: 'fr' })).toEqual({ reason: 'invalid' });
    expect(parseNote({ ...ok, openOn: '2030-01-01' })).toEqual({ reason: 'invalid' });
    expect(parseNote([ok])).toEqual({ reason: 'invalid' });
  });
  it('checks lengths after normalising', () => {
    expect(parseNote({ ...ok, message: ' ​ ' })).toEqual({ reason: 'length' });
    expect(parseNote({ ...ok, message: 'a'.repeat(281) })).toEqual({ reason: 'length' });
    expect(parseNote({ ...ok, message: 'a'.repeat(270) + '          ' + 'b' })).not.toHaveProperty('reason');
    expect(parseNote({ ...ok, nickname: 'n'.repeat(25) })).toEqual({ reason: 'length' });
  });
  it('refuses contact data in the note or the nickname, naming the kinds', () => {
    expect(parseNote({ ...ok, message: 'dm @me_now' })).toEqual({ reason: 'contact', kinds: ['handle'] });
    expect(parseNote({ ...ok, nickname: 'me@mail.com' })).toEqual({ reason: 'contact', kinds: ['email'] });
  });
  it('marks honeypot and too-fast sends as bots', () => {
    expect(parseNote({ ...ok, website: 'spam' })).toMatchObject({ bot: true });
    expect(parseNote({ ...ok, t: 1200 })).toMatchObject({ bot: true });
  });
  it('opens time capsules on the next birthday or HALO anniversary', () => {
    expect(capsuleDate('birthday', new Date('2026-12-10T12:00Z'))).toBe('2027-01-30');
    expect(capsuleDate('halo', new Date('2026-12-10T12:00Z'))).toBe('2027-04-03');
    expect(capsuleDate('halo', new Date('2027-04-03T08:00Z'))).toBe('2028-04-03'); // never opens on the day it is sent
    expect(capsuleDate('halo', new Date('2027-01-05T08:00Z'))).toBe('2027-04-03');
  });
  it('validates reactions and reports strictly', () => {
    const id = '0b6c3f0e-9a51-4c43-9f2a-1d2e3f4a5b6c';
    expect(parseReaction({ noteId: id, emoji: 'heart', device: id })).toEqual({ noteId: id, emoji: 'heart', device: id });
    expect(parseReaction({ noteId: id, emoji: '💖', device: id })).toBeNull();
    expect(parseReaction({ noteId: "x' or 1=1", emoji: 'heart', device: id })).toBeNull();
    expect(parseReport({ noteId: id, device: id, more: true })).toBeNull();
  });
});

describe('delete codes and hashing', () => {
  it('makes SHRM-XXXXX-XXXXX codes without look-alike characters', () => {
    for (let i = 0; i < 200; i++) {
      const { code, shown } = newCode();
      expect(shown).toMatch(/^SHRM-[2-9A-HJKMNP-Z]{5}-[2-9A-HJKMNP-Z]{5}$/);
      expect(readCode(shown)).toBe(code);
    }
  });
  it('forgives case, spaces and a missing prefix, and refuses anything else', () => {
    expect(readCode(' shrm-abcde-fghjk ')).toBe('ABCDEFGHJK');
    expect(readCode('ABCDE FGHJK')).toBe('ABCDEFGHJK');
    expect(readCode('SHRM-ABCDE-FGHJ0')).toBeNull(); // 0 is not in the alphabet
    expect(readCode({})).toBeNull();
  });
  it('hashes with the pepper', async () => {
    expect(await hashCode('ABCDEFGHJK', 'p1')).not.toBe(await hashCode('ABCDEFGHJK', 'p2'));
    expect(await hashCode('ABCDEFGHJK', 'p1')).toMatch(/^[0-9a-f]{64}$/);
  });
  it('draws characters evenly', () => {
    const counts = new Map<string, number>();
    for (const c of randomChars(31_000, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ23456')) counts.set(c, (counts.get(c) ?? 0) + 1);
    expect(Math.min(...counts.values())).toBeGreaterThan(800);
    expect(Math.max(...counts.values())).toBeLessThan(1200);
  });
  it('compares in constant time and correctly', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
  });
  it('knows the 249 ISO countries', () => {
    expect(COUNTRIES.size).toBe(249);
    expect(COUNTRIES.has('ES') && COUNTRIES.has('US') && !COUNTRIES.has('EU')).toBe(true);
  });
});

describe('scatter', async () => {
  const { scatter } = await import('../../src/scripts/wall-notes');
  it('gives each note the same spot on every visit and keeps every number in [0, 1)', () => {
    const a = scatter('note-1');
    const b = scatter('note-1');
    const xs = Array.from({ length: 50 }, () => a());
    expect(Array.from({ length: 50 }, () => b())).toEqual(xs);
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
    expect(scatter('note-2')()).not.toBe(scatter('note-1')());
  });
});

describe('pack', async () => {
  const { pack } = await import('../../src/scripts/wall-notes');
  const gap = { x: 20, y: 28, jitter: 80, wander: 6 };
  const boxes = Array.from({ length: 40 }, (_, i) => ({ id: `note-${i}`, w: [176, 264, 216, 184, 232][i % 5]!, h: [176, 120, 150, 232, 140][i % 3]! }));
  const width = 1100;
  const { spots, height } = pack(boxes, width, gap);

  it('keeps every note inside the cork and never lets two touch', () => {
    spots.forEach((s, i) => {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x + boxes[i]!.w).toBeLessThanOrEqual(width + 0.01);
      expect(s.y + boxes[i]!.h).toBeLessThanOrEqual(height + 0.01);
      for (let j = 0; j < i; j++) {
        const a = { ...s, ...boxes[i]! };
        const b = { ...spots[j]!, ...boxes[j]! };
        const apart = a.x + a.w + gap.x <= b.x + 0.02 || b.x + b.w + gap.x <= a.x + 0.02 || a.y + a.h <= b.y + 0.02 || b.y + b.h <= a.y + 0.02;
        expect(apart, `${i} and ${j}`).toBe(true);
      }
    });
  });

  it('fills the first row in no order, stays short, and never moves placed notes when more arrive', () => {
    const top = spots.slice(0, 4).map((s) => s.x);
    expect(top).not.toEqual([...top].sort((a, b) => a - b));
    // about 5 notes a row on 1100 px: 40 notes fit in well under 10 rows of the tallest paper
    expect(height).toBeLessThan(10 * 260);
    expect(pack(boxes.slice(0, 25), width, gap).spots).toEqual(spots.slice(0, 25));
  });

  it('shrinks a note wider than a phone cork to fit', () => {
    const { spots: one } = pack([{ id: 'x', w: 500, h: 100 }], 320, gap);
    expect(one[0]!.x).toBe(0);
  });
});

describe('wall map', async () => {
  const { spreadPins } = await import('../../src/scripts/wall-map');
  const { COUNTRIES } = await import('../../src/lib/wall/countries');
  const world = (await import('../../src/data/world-dots.json')).default;
  it('keeps every pin apart, even two on the same spot, and leaves lone pins alone', () => {
    const pins = [{ x: 100, y: 100 }, { x: 100, y: 100 }, { x: 108, y: 96 }, { x: 95, y: 110 }, { x: 400, y: 50 }];
    const out = spreadPins(pins, 31);
    for (const [i, a] of out.entries()) for (const b of out.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(30);
    expect(out[4]).toEqual(pins[4]);
    expect(spreadPins(pins, 31)).toEqual(out);
  });
  it('draws only countries the wall accepts (and land without a code)', () => {
    expect([...Object.keys(world.land), ...Object.keys(world.at)].filter((c) => c && !COUNTRIES.has(c))).toEqual([]);
  });
});
