// The room's rules (10-spec-room), kept free of the DOM so they can be unit-tested. Data: src/assets/rooms/<room>/<room>.json.
import type { Slot } from './time-slot';

export type Toggle = { blend: Record<string, 'plus-lighter' | 'difference'>; onByDefault: string[] };
export type Hotspot = { id: string; action: string; unlock: string | null; clicks: number; rect: [number, number, number, number]; path: string };
export type Room = {
  room: string;
  contentKey: 'la' | 'wichita' | 'dorm' | 'backstage';
  chip: string;
  defaultState: string;
  slotToState: Record<Slot, string>;
  states: { id: string; label: { en: string; es: string }; time: string }[];
  toggles: Record<string, Toggle>;
  ambientHotspot: string | null;
  mobileStart: number;
  hotspots: Hotspot[];
};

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

/** Hotspots smallest first, so a small object that overlaps a big one is drawn on top and takes the click. */
export const byArea = (hs: readonly Hotspot[]) => [...hs].sort((a, b) => a.rect[2] * a.rect[3] - b.rect[2] * b.rect[3]);
