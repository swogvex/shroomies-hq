// The sticker engine in the browser (see StickerFinder.astro): counts the visit, fires the rules, plays the find moment.
import { localDateKey } from '../lib/dates';
import { readJSON, writeJSON } from '../lib/storage';
import { cleanOwned, recordVisit, visitRules } from '../lib/stickers';

type Sticker = { id: string; n: number; name: string; unlock: string; rarity: 'common' | 'rare' | 'secret' };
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
  const owned = cleanOwned(readJSON('stickers', {}));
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

  const next = async () => {
    const s = queue.shift();
    if (!s) return void (busy = false);
    busy = true;
    const n = Object.keys(owned).length - queue.length;
    const text = fill(lcd, { n, total: album.length });
    const imgs = [...pop.querySelectorAll<HTMLImageElement>('[data-sticker-img]')]; // the gap it leaves, its face, its back
    for (const i of imgs) i.src = `/stickers/art/${s.id}${i.dataset.stickerImg}.webp`;
    await Promise.race([Promise.all(imgs.map((i) => i.decode())).catch(() => {}), new Promise((r) => setTimeout(r, 1500))]); // never show an empty sheet, never wait for long
    pop.querySelector('[data-sticker-n]')!.textContent = `#${String(s.n).padStart(2, '0')}`;
    pop.querySelector('[data-sticker-name]')!.textContent = s.name;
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
    const flyer = pop.querySelector<HTMLElement>('[data-sticker-fly]')!;
    const rest = [...pop.querySelectorAll<HTMLElement>('[data-sticker-sheet], [data-sticker-label]')];
    const dim = pop.querySelector<HTMLElement>('.sp-dim')!;
    setTimeout(() => {
      const key = target();
      const to = key?.getBoundingClientRect();
      const from = flyer.getBoundingClientRect();
      const dx = to ? to.left + to.width / 2 - (from.left + from.width / 2) : 0;
      const dy = to ? to.top + to.height / 2 - (from.top + from.height / 2) : 0;
      const out = { duration: quiet ? 300 : 750, fill: 'forwards' as const };
      // the empty sheet drops away and the sticker flies to the backpack in an arc (or all of it fades when motion is off)
      const fade = [{ opacity: 1 }, { opacity: 0 }];
      const drop = [{ transform: 'none', opacity: 1, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'translateY(40vh) rotate(-8deg)', opacity: 0 }];
      const arc = [
        { transform: 'none', easing: 'cubic-bezier(.3,0,.7,.6)' },
        { transform: `translate(${dx * 0.45}px, ${Math.min(dy * 0.15, 0) - 70}px) scale(0.75) rotate(-10deg)`, offset: 0.45, easing: 'cubic-bezier(.4,.2,.8,.7)' },
        { transform: `translate(${dx}px, ${dy}px) scale(0.14) rotate(24deg)` },
      ];
      const moving = [...rest.map((e) => e.animate(quiet ? fade : drop, out)), flyer.animate(quiet ? fade : arc, out), dim.animate(fade, out)];
      Promise.all(moving.map((a) => a.finished)).then(() => {
        pop.hidden = true;
        pop.classList.remove('play', 'quiet');
        for (const a of moving) a.cancel();
        // the key swallows it
        if (!quiet) key?.animate([{ scale: '1' }, { scale: '1.16 0.86' }, { scale: '0.95 1.08' }, { scale: '1' }], { duration: 420, easing: 'ease-out' });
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
