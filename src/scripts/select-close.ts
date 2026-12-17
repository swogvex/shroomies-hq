// An open customizable <select> picker is anchored to its select and rides along when the page scrolls
// (iOS keeps it open while you drag). Close it as soon as the page really scrolls or a finger drags outside it.
// Phones fire a scroll event (and nudge the viewport a few pixels) while the picker opens: that must not close it.
const NUDGE = 24; // px of scrolling that still counts as "the page did not move"
let opened: { select: HTMLSelectElement; at: Map<EventTarget, number> } | null = null;
// the page's own scroll is measured from the tap or key that opens the picker
const mark = (select: HTMLSelectElement) => (opened = { select, at: new Map<EventTarget, number>([[document, scrollY]]) });
for (const type of ['pointerdown', 'keydown']) {
  addEventListener(type, (e) => {
    const select = e.target instanceof Element ? e.target.closest('select') : null;
    if (select) mark(select);
  }, { capture: true, passive: true });
}

const openSelect = () => {
  try { return document.querySelector<HTMLSelectElement>('select:open'); } catch { return null; } // no :open, no base-select picker
};

const closePicker = (open: HTMLSelectElement) => {
  // there is no hidePicker(); re-inserting the select is the one way that closes it in both Chromium and WebKit
  // (blur, disabled, inert and size all fail in at least one); keep the focus where it was for keyboard users
  open.parentNode!.insertBefore(open, open.nextSibling);
  open.focus({ preventScroll: true });
  opened = null;
};

const position = (target: EventTarget) => (target instanceof Element ? target.scrollTop : scrollY);

addEventListener('scroll', (e) => {
  const open = openSelect();
  if (!open || (e.target instanceof Node && open.contains(e.target))) return; // scrolling inside the list itself is fine
  if (opened?.select !== open) mark(open);
  const target = e.target ?? document;
  const start = opened!.at.get(target);
  if (start === undefined) opened!.at.set(target, position(target)); // another scroller: its first scroll sets the mark
  else if (Math.abs(position(target) - start) > NUDGE) closePicker(open);
}, { capture: true, passive: true });

addEventListener('touchmove', (e) => {
  const open = openSelect();
  if (open && !(e.target instanceof Node && open.contains(e.target))) closePicker(open);
}, { passive: true });

