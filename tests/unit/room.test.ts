import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml'; // comes with Vite (and so with Vitest); the site reads the same files through Astro
import { afterMidnight, byArea, earns, nextState, overlayShown, roomOrder, stateFor, type Room } from '../../src/lib/room';
import { LIVE_RULES } from '../../src/lib/stickers';

const dir = new URL('../../src/assets/rooms/', import.meta.url);
const rooms = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const load = (r: string) => JSON.parse(readFileSync(new URL(`${r}/${r}.json`, dir), 'utf8')) as Room;
const front = (file: string) => parse(readFileSync(new URL(`../../src/content/${file}`, import.meta.url), 'utf8').split(/^---$/m)[1]!);
const hints = front('room-hints.md').rooms as Record<string, Record<string, { title: object; hint: object; line: object; cta?: object }>>;
const rules = new Set(readdirSync(new URL('../../src/content/stickers/', import.meta.url)).map((f) => front(`stickers/${f}`).unlock as string));

describe('room rules', () => {
  const t = { blend: { night: 'difference' as const, morning: 'plus-lighter' as const }, onByDefault: ['night'] };

  it('starts in the light of the time slot, the default otherwise', () => {
    const room = { slotToState: { morning: 'soundcheck', afternoon: 'doors', sunset: 'show', night: 'after' }, defaultState: 'doors' };
    expect(stateFor(room, 'sunset')).toBe('show');
    expect(stateFor(room, undefined)).toBe('doors');
  });

  it('cycles the light, wrapping', () => {
    const room = { states: [{ id: 'a' }, { id: 'b' }] } as Room;
    expect([nextState(room, 'a'), nextState(room, 'b')]).toEqual(['b', 'a']);
  });

  it('shows the overlay only when the wanted light differs from the picture', () => {
    expect(overlayShown(t, 'morning', true)).toBe(true); // plus-lighter adds the light
    expect(overlayShown(t, 'morning', false)).toBe(false);
    expect(overlayShown(t, 'night', true)).toBe(false); // the light is already drawn in
    expect(overlayShown(t, 'night', false)).toBe(true); // difference takes it away
  });

  it('counts after midnight as 00:00–05:59 on the real clock', () => {
    expect([23, 0, 5, 6].map(afterMidnight)).toEqual([false, true, true, false]);
  });

  it('gives a sticker after the clicks it wants, and at the right moment for the radio and the controller', () => {
    const now = { n: 1, on: true, state: 'doors', hour: 12 };
    expect(earns({ unlock: null, clicks: 1 }, now)).toBe(false);
    expect([1, 2, 3].map((n) => earns({ unlock: 'room-dorm-bunny', clicks: 3 }, { ...now, n }))).toEqual([false, false, true]);
    const radio = { unlock: 'room-la-radio-night', clicks: 1 };
    expect([earns(radio, now), earns(radio, { ...now, hour: 1 }), earns(radio, { ...now, hour: 1, on: false })]).toEqual([false, true, false]);
    const decks = { unlock: 'room-backstage-controller', clicks: 1 };
    expect([earns(decks, now), earns(decks, { ...now, state: 'show' }), earns(decks, { ...now, state: 'show', on: false })]).toEqual([false, true, false]);
  });

  it('has the four rooms in the era bar, and an object for every room sticker', () => {
    expect([...roomOrder].sort()).toEqual([...rooms].sort());
    const given = rooms.flatMap((r) => load(r).hotspots.map((h) => h.unlock));
    expect([...rules].filter((r) => r.startsWith('room-') && !given.includes(r))).toEqual([]);
  });

  it('puts the smallest object on top', () => {
    const h = (id: string, w: number) => ({ id, rect: [0, 0, w, w] }) as Room['hotspots'][number];
    expect(byArea([h('big', 100), h('small', 10)]).map((x) => x.id)).toEqual(['small', 'big']);
  });
});

describe.each(rooms)('room %s', (r) => {
  const room = load(r);

  it('has copy for every object, a button label for every link', () => {
    for (const h of room.hotspots) {
      const c = hints[room.contentKey]?.[h.id];
      expect(c, `${room.contentKey}.${h.id}`).toBeDefined();
      if (h.action.startsWith('link:')) expect(c!.cta, `${room.contentKey}.${h.id}.cta`).toBeDefined();
    }
  });

  it('awards only stickers that exist, and their hints can show', () => {
    for (const h of room.hotspots.filter((x) => x.unlock)) {
      expect(rules.has(h.unlock!), h.unlock!).toBe(true);
      expect(LIVE_RULES.has(h.unlock!), h.unlock!).toBe(true);
    }
  });

  it('has every picture in both sizes, and a blend for every toggle in every light', () => {
    for (const s of room.states) {
      for (const name of [s.id, ...Object.keys(room.toggles).map((t) => `${s.id}.${t}`)]) {
        for (const f of [`${name}.webp`, `${name}-1160.webp`]) expect(existsSync(new URL(`${r}/${f}`, dir)), f).toBe(true);
      }
      for (const [id, t] of Object.entries(room.toggles)) expect(t.blend[s.id], `${id} ${s.id}`).toMatch(/^(plus-lighter|difference)$/);
    }
    for (const h of room.hotspots.filter((x) => x.action.startsWith('toggle:'))) expect(room.toggles[h.action.slice(7)]).toBeDefined();
  });
});
