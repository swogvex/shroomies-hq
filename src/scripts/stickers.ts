// The sticker engine in the browser (see StickerFinder.astro): counts the visit, fires the rules, plays the find moment.
import { localDateKey } from '../lib/dates';
import { readJSON, writeJSON } from '../lib/storage';
import { recordVisit, visitRules, type Owned } from '../lib/stickers';

type Sticker = { id: string; name: string; svg: string; unlock: string; rarity: 'common' | 'rare' | 'secret' };
const HOLD = { common: 2700, rare: 3700, secret: 5000 }; // how long each tier stays on screen before it flies off
const data = document.querySelector('[data-sticker-data]');

if (data) {
  const { album, lcd, say, rarity } = JSON.parse(data.textContent!) as { album: Sticker[]; lcd: string; say: string; rarity: Record<string, string> };
  const root = document.documentElement;
  const pop = document.querySelector<HTMLElement>('[data-sticker-pop]')!;
  const sayEl = document.querySelector<HTMLElement>('[data-sticker-say]')!;
  const today = localDateKey();
  const visits = recordVisit(readJSON<string[]>('visits', []), today);
  writeJSON('visits', visits);
  const owned = readJSON<Owned>('stickers', {});
  const queue: Sticker[] = [];
  let busy = false;

  const dot = () => {
    const seen = new Set(readJSON<string[]>('stickers-seen', []));
    const d = document.querySelector<HTMLElement>('[data-stickers-new]');
    if (d) d.hidden = !Object.keys(owned).some((id) => !seen.has(id));
  };
  const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));

  // the remote's LCD shows the find for a few seconds, then goes back to its track
  const flashLcd = (text: string) => {
    const lines = [...document.querySelectorAll<HTMLElement>('.remote-lcd .lcd-track')];
    const before = lines.map((l) => l.textContent);
    for (const l of lines) l.textContent = text;
    setTimeout(() => lines.forEach((l, i) => (l.textContent = before[i]!)), 4000);
  };

  // the backpack key where it shows (desktop remote), otherwise the LCD (phones keep the key in the folded tracklist)
  const target = () =>
    ['[data-stickers-key]', '.remote-lcd.lcd-mob', '.remote-lcd'].map((q) => document.querySelector<HTMLElement>(q)).find((e) => e && e.offsetParent !== null && e.getClientRects().length) ?? null;

  const next = () => {
    const s = queue.shift();
    if (!s) return void (busy = false);
    busy = true;
    const n = Object.keys(owned).length - queue.length;
    const text = fill(lcd, { n, total: album.length });
    pop.querySelector<HTMLImageElement>('[data-sticker-img]')!.src = s.svg;
    pop.querySelector('[data-sticker-lcd]')!.textContent = text;
    sayEl.textContent = fill(say, { name: s.name, n, total: album.length });
    flashLcd(text);
    pop.querySelector('[data-sticker-rarity]')!.textContent = rarity[s.rarity]!;
    pop.dataset.rarity = s.rarity;
    pop.style.setProperty('--n', String(text.length)); // the LCD types this many letters (CSSOM, allowed by the CSP)
    const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches || 'calm' in root.dataset;
    pop.classList.remove('play', 'quiet');
    pop.hidden = false;
    void pop.offsetWidth; // restart the CSS timeline for a second find in a row
    pop.classList.add(quiet ? 'quiet' : 'play');
    const stage = pop.querySelector<HTMLElement>('[data-sticker-stage]')!;
    const dim = pop.querySelector<HTMLElement>('.sp-dim')!;
    setTimeout(() => {
      const to = target()?.getBoundingClientRect();
      const from = stage.getBoundingClientRect();
      const dx = to ? to.left + to.width / 2 - (from.left + from.width / 2) : 0;
      const dy = to ? to.top + to.height / 2 - (from.top + from.height / 2) : 0;
      const out = { duration: quiet ? 300 : 650, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' as const };
      dim.animate([{ opacity: 1 }, { opacity: 0 }], out);
      // into the backpack: shrink and fly to the key (or just fade when motion is off)
      const fly = quiet ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(0.1) rotate(14deg)`, opacity: 0.3 }];
      stage.animate(fly, out).finished.then(() => {
        pop.hidden = true;
        pop.classList.remove('play', 'quiet');
        for (const a of [...stage.getAnimations(), ...dim.getAnimations()]) a.cancel();
        dot();
        document.dispatchEvent(new CustomEvent('shq:found', { detail: s.id }));
        setTimeout(next, 250);
      });
    }, quiet ? 2000 : HOLD[s.rarity]);
  };

  const unlock = (rule: string) => {
    for (const s of album) {
      if (s.unlock !== rule || owned[s.id]) continue;
      owned[s.id] = today;
      if (!writeJSON('stickers', owned)) {
        delete owned[s.id]; // storage blocked: never celebrate a sticker that will be gone on the next page
        continue;
      }
      queue.push(s);
    }
    if (queue.length && !busy) next();
  };

  document.addEventListener('shq:unlock', (e) => unlock((e as CustomEvent<string>).detail));
  for (const rule of visitRules(visits)) unlock(rule);
  for (const el of document.querySelectorAll<HTMLElement>('[data-unlock]')) {
    if (!el.dataset.unlockSlot || el.dataset.unlockSlot === root.dataset.slot) unlock(el.dataset.unlock!);
  }
  dot();
}
