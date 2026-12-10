// Home: the three newest approved notes on the little corkboard (note of the week first), once it is on screen.
// If the wall is empty or unreachable the placeholder stays and simply says so.
import { noteEl, type Page, type Strings } from './wall-notes';

const box = document.querySelector<HTMLElement>('[data-wall-preview]');
if (box) {
  const list = box.querySelector<HTMLElement>('[data-preview-notes]')!;
  const s = JSON.parse(box.dataset.strings!) as Strings;
  const lang = box.dataset.lang!;
  new IntersectionObserver(async (entries, io) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    try {
      const res = await fetch('/api/wall/notes/', { headers: { accept: 'application/json' } });
      if (!res.ok) return;
      const page = (await res.json()) as Page;
      const shown = [...(page.featured ? [{ note: page.featured, featured: true }] : []), ...page.notes.map((note) => ({ note, featured: false }))].slice(0, 3);
      if (shown.length) list.replaceChildren(...shown.map(({ note, featured }) => noteEl(note, s, lang, { featured })));
      else box.querySelector('[data-preview-text]')!.textContent = box.dataset.empty!;
    } catch {} // the placeholder stays: the home page never shows an error for the wall
  }).observe(box);
}
