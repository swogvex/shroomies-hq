// The room island (10-spec-room): light states, toggles, objects, the note, the list view and the room stickers.
import { cleanOwned } from '../lib/stickers';
import { readJSON } from '../lib/storage';
import { fx, power } from './room-sound';
import { earns, litInBase, nextState, overlayShown, stateFor, type Hotspot, type Room } from '../lib/room';

const root = document.querySelector<HTMLElement>('[data-room-root]');

if (root) {
  const room = JSON.parse(root.querySelector('[data-room-data]')!.textContent!) as Room;
  const html = document.documentElement;
  const scene = root.querySelector<HTMLElement>('[data-scene]')!;
  const cam = root.querySelector<HTMLElement>('[data-cam]')!;
  const note = root.querySelector<HTMLElement>('[data-note]')!;
  const noteExtra = note.querySelector<HTMLElement>('[data-note-extra]')!;
  const cta = note.querySelector<HTMLAnchorElement>('[data-note-cta]')!;
  const quiet = () => 'calm' in html.dataset || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frames = new Map([...scene.querySelectorAll<HTMLImageElement>('.fr')].map((i) => [i.dataset.state!, i]));
  const overlays = [...scene.querySelectorAll<HTMLImageElement>('.ov')];
  const buttons = new Map([...scene.querySelectorAll<HTMLButtonElement>('[data-hs]')].map((b) => [b.dataset.hs!, b]));
  const spots = new Map(room.hotspots.map((h) => [h.id, h]));
  const clicks = new Map<string, number>();
  const bassfluff = 'bassfluff' in html.dataset && !('calm' in html.dataset);

  let state = stateFor(room, html.dataset.slot);
  // a toggle follows the light (the dorm LED is on at 2 a.m.) until the visitor switches it; in Bassfluff hours the
  // party lights start on (disco, LED, neon)
  const chosen = new Map<string, boolean>();
  const isOn = (id: string) => chosen.get(id) ?? (litInBase(room.toggles[id]!, state) || (bassfluff && ['disco', 'led', 'neon'].includes(id)));

  // ---- pictures ----
  const warm = (img: HTMLImageElement) => {
    img.loading = 'eager';
    img.classList.add('warm');
  };
  // shown once it can be drawn, so a light never fades to an empty picture; a newer choice wins
  const reveal = (img: HTMLImageElement, wanted: () => boolean) => {
    warm(img);
    img.decode().catch(() => {}).then(() => requestAnimationFrame(() => wanted() && img.classList.add('on')));
  };
  const paint = () => {
    scene.dataset.state = state;
    const now = state;
    reveal(frames.get(now)!, () => {
      if (state !== now) return false;
      for (const [id, img] of frames) if (id !== now) img.classList.remove('on');
      return true;
    });
    for (const img of overlays) {
      const show = () => img.dataset.state === state && overlayShown(room.toggles[img.dataset.toggle!]!, state, isOn(img.dataset.toggle!));
      if (show()) reveal(img, show);
      else img.classList.remove('on');
    }
    scene.classList.toggle('ambient', !!room.ambientHotspot && isOn(room.ambientHotspot) && !quiet());
    for (const b of root.querySelectorAll<HTMLButtonElement>('[data-light]')) b.setAttribute('aria-pressed', String(b.dataset.light === state));
    root.querySelector('[data-time]')!.textContent = room.states.find((s) => s.id === state)!.time;
  };
  const setState = (id: string) => {
    state = id;
    paint();
  };
  // the other lights load when the light control is about to be used, never on their own (about 400 KB)
  const warmAll = () => frames.forEach(warm);
  const lights = root.querySelector<HTMLElement>('[data-lights]')!;
  lights.addEventListener('pointerenter', warmAll, { once: true });
  lights.addEventListener('focusin', warmAll, { once: true });

  // ---- objects: placed in % of 1440 × 860 through the CSSOM (inline style attributes are blocked by the CSP) ----
  for (const b of buttons.values()) {
    const [x, y, w, h] = b.dataset.rect!.split(' ').map(Number) as [number, number, number, number];
    b.style.setProperty('left', `${(x / 1440) * 100}%`);
    b.style.setProperty('top', `${(y / 860) * 100}%`);
    b.style.setProperty('width', `${(w / 1440) * 100}%`);
    b.style.setProperty('height', `${(h / 860) * 100}%`);
    b.style.setProperty('z-index', b.dataset.z!);
  }
  if (room.ambientHotspot) {
    const [x, y, w] = spots.get(room.ambientHotspot)!.rect;
    const n = scene.querySelector<HTMLElement>('[data-ambient]')!;
    n.style.setProperty('left', `${((x + w * 0.3) / 1440) * 100}%`);
    n.style.setProperty('top', `${((y - 10) / 860) * 100}%`);
  }

  // ---- the note ----
  let open: { id: string; extra: HTMLElement | null; home: HTMLElement | null } | null = null;
  const closeNote = () => {
    if (!open) return;
    if (open.extra) open.home!.append(open.extra); // the song / the phone go back into the list
    buttons.get(open.id)?.setAttribute('aria-expanded', 'false');
    note.hidden = true;
    open = null;
  };
  const showNote = (h: Hotspot, item: HTMLDetailsElement) => {
    closeNote();
    const text = (sel: string) => item.querySelector(sel)!.textContent!;
    const [name, hint] = [item.querySelector('summary b')!.textContent!, text('summary').split(' · ').slice(1).join(' · ')];
    note.querySelector('[data-note-hint]')!.textContent = hint;
    note.querySelector('[data-note-name]')!.textContent = name;
    note.querySelector('[data-note-line]')!.textContent = text('.item-body > p');
    const link = item.querySelector<HTMLAnchorElement>('.item-body > a');
    cta.hidden = !link;
    if (link) [cta.href, cta.textContent] = [link.href, link.textContent];
    const extra = item.querySelector<HTMLElement>('[data-extra]');
    if (extra) noteExtra.append(extra); // moved, not copied: the player gate keeps its listeners
    note.hidden = false;
    fx('pop');
    place(h);
    buttons.get(h.id)?.setAttribute('aria-expanded', 'true');
    open = { id: h.id, extra, home: extra && item.querySelector('.item-body') };
  };
  // beside the object (right of it on the left half, left of it on the right half), kept inside the scene and under the chip
  const place = (h: Hotspot) => {
    const box = scene.getBoundingClientRect();
    const k = box.width / 1440;
    const [x, y, w, hh] = h.rect;
    const [nw, nh] = [note.offsetWidth, note.offsetHeight];
    const chip = root.querySelector<HTMLElement>('.room-chip')!;
    const clamp = (v: number, max: number, min = 8) => Math.round(Math.min(Math.max(v, min), Math.max(max, 8)));
    note.style.setProperty('--nx', `${clamp(x + w / 2 < 720 ? (x + w) * k + 16 : x * k - 16 - nw, box.width - nw - 8)}px`);
    note.style.setProperty('--ny', `${clamp((y + hh / 2) * k - nh / 2, box.height - nh - 8, chip.offsetTop + chip.offsetHeight + 8)}px`);
  };
  // the note grows when a player opens or the radio dial finds a song
  new ResizeObserver(() => open && place(spots.get(open.id)!)).observe(note);
  note.querySelector('[data-note-close]')!.addEventListener('click', () => {
    const id = open?.id;
    closeNote();
    if (id) buttons.get(id)?.focus();
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) {
      const id = open.id;
      closeNote();
      buttons.get(id)?.focus();
    }
  });

  // ---- what an object does: the same from the scene and from the list ----
  const unlock = (rule: string) => document.dispatchEvent(new CustomEvent('shq:unlock', { detail: rule }));
  const act = (h: Hotspot) => {
    const n = (clicks.get(h.id) ?? 0) + 1;
    clicks.set(h.id, n);
    const [kind, arg] = h.action.split(':') as [string, string | undefined];
    if (kind === 'toggle') {
      chosen.set(arg!, !isOn(arg!));
      fx('switch');
      paint();
    } else if (kind === 'light') setState(nextState(room, state));
    if (earns(h, { n, on: kind === 'toggle' && isOn(arg!), state, hour: new Date().getHours() })) unlock(h.unlock!);
  };

  const items = new Map([...root.querySelectorAll<HTMLDetailsElement>('[data-item]')].map((d) => [d.dataset.item!, d]));
  for (const [id, b] of buttons) {
    b.addEventListener('click', () => {
      const h = spots.get(id)!;
      // a second click closes the note, once the object has had the clicks it wants (the bunny: three squeezes)
      if (open?.id === id && clicks.get(id)! >= h.clicks && !h.action.startsWith('toggle') && h.action !== 'light') return closeNote();
      act(h);
      showNote(h, items.get(id)!);
    });
  }
  for (const [id, d] of items) {
    d.addEventListener('toggle', () => {
      if (!d.open) return;
      if (open?.id === id) closeNote(); // the extra comes back to the list before the item shows it
      act(spots.get(id)!);
    });
  }

  // ---- light control, watch the day, show objects ----
  let watching = 0;
  const stopWatch = () => clearTimeout(watching);
  lights.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-light]');
    if (!b) return;
    stopWatch();
    fx('switch');
    setState(b.dataset.light!); // the visitor's choice wins over the clock for this visit
  });
  root.querySelector('[data-watch]')!.addEventListener('click', () => {
    stopWatch();
    warmAll();
    const back = state;
    const steps = [...room.states.map((s) => s.id), back];
    const step = (i: number) => {
      setState(steps[i]!);
      if (i < steps.length - 1) watching = window.setTimeout(() => step(i + 1), 2600);
    };
    step(0);
  });
  const objects = root.querySelector<HTMLButtonElement>('[data-objects]')!;
  objects.addEventListener('click', () => objects.setAttribute('aria-pressed', String(scene.classList.toggle('show-objects'))));

  // ---- our own small sounds: off until asked for, on every visit ----
  const sound = root.querySelector<HTMLButtonElement>('[data-sound]')!;
  let loud = false;
  sound.addEventListener('click', () => {
    loud = !loud;
    power(loud);
    sound.textContent = (loud ? sound.dataset.on : sound.dataset.off)!;
  });
  document.addEventListener('room:tune', () => fx('tune'));

  // ---- parallax: the camera follows the mouse up to 13 px ----
  scene.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || quiet()) return;
    const r = scene.getBoundingClientRect();
    cam.style.setProperty('--mx', `${(((e.clientX - r.left) / r.width - 0.5) * -26).toFixed(1)}px`);
    cam.style.setProperty('--my', `${(((e.clientY - r.top) / r.height - 0.5) * -26).toFixed(1)}px`);
  });
  scene.addEventListener('pointerleave', () => {
    cam.style.removeProperty('--mx');
    cam.style.removeProperty('--my');
  });

  // ---- stickers found so far, on the chip ----
  const found = root.querySelector<HTMLElement>('[data-found]')!;
  const count = () => (found.textContent = String(Object.keys(cleanOwned(readJSON('stickers', {}))).length));
  document.addEventListener('shq:found', count);
  count();

  // ---- phones: the panned scene starts at mobileStart of its width ----
  const scroller = root.querySelector<HTMLElement>('[data-scroller]')!;
  if (scroller.scrollWidth > scroller.clientWidth) scroller.scrollLeft = room.mobileStart * scroller.scrollWidth;

  frames.get(state)!.classList.add('warm', 'on'); // already on screen: no fade, no waiting
  scene.dataset.ready = '';
  paint();
}
