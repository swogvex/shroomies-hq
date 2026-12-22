// The room's rules (10-spec-room), kept free of the DOM so they can be unit-tested. Data: src/assets/rooms/<room>/<room>.json.
import type { Slot } from './time-slot';

export type Toggle = { blend: Record<string, 'plus-lighter' | 'difference'>; onByDefault: string[] };
export type Hotspot = { id: string; action: string; unlock: string | null; clicks: number; rect: [number, number, number, number]; path: string };
export type Room = {
  room: string;
  contentKey: 'la' | 'wichita' | 'dorm' | 'backstage';
  chip: string;
  title: { en: string; es: string };
  defaultState: string;
  slotToState: Record<Slot, string>;
  states: { id: string; label: { en: string; es: string }; time: string }[];
  toggles: Record<string, Toggle>;
  ambientHotspot: string | null;
  mobileStart: number;
  hotspots: Hotspot[];
};

/** The rooms in the order of the era bar. LA '26 is the default one: it lives at /room/. */
export const roomOrder = ['wichita-2017', 'dorm-2021', 'la-2026', 'backstage-halo'] as const;
export const roomPath = (id: string) => (id === 'la-2026' ? '/room/' : `/room/${id}/`);

/** The light a visitor sees first: their time slot's state. */
export const stateFor = (room: Pick<Room, 'slotToState' | 'defaultState'>, slot: string | undefined) =>
  room.slotToState[slot as Slot] ?? room.defaultState;

/** The window / stage door: the next state, wrapping. */
export function nextState(room: Pick<Room, 'states'>, id: string): string {
  const i = room.states.findIndex((s) => s.id === id);
  return room.states[(i + 1) % room.states.length]!.id;
}

/** A light that is already in the base picture of this state (it is drawn on). */
export const litInBase = (t: Toggle, state: string) => t.onByDefault.includes(state);

/**
 * Whether the overlay picture shows. plus-lighter overlays add the light, difference overlays remove a light the base
 * picture already has: either way the overlay shows only when the wanted light differs from the base picture.
 */
export const overlayShown = (t: Toggle, state: string, on: boolean) => on !== litInBase(t, state);

/** "Wub": the radio switched on after midnight on the visitor's real clock (not the chosen light), before morning. */
export const afterMidnight = (hour: number) => hour < 6;

/**
 * Whether using an object gives its sticker. `n`: times it was used; `on`: the toggle it moves, if any, is now on.
 * Two wait for their moment: the LA radio (after midnight) and the backstage controller (while the show is on).
 */
export function earns(h: Pick<Hotspot, 'unlock' | 'clicks'>, now: { n: number; on: boolean; state: string; hour: number }): boolean {
  if (h.unlock === 'room-la-radio-night') return now.on && afterMidnight(now.hour);
  if (h.unlock === 'room-backstage-controller') return now.on && now.state === 'show';
  return !!h.unlock && now.n >= h.clicks;
}

/** Hotspots smallest first, so a small object that overlaps a big one is drawn on top and takes the click. */
export const byArea = (hs: readonly Hotspot[]) => [...hs].sort((a, b) => a.rect[2] * a.rect[3] - b.rect[2] * b.rect[3]);
