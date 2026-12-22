// The wall page: loads the board when it comes on screen, filters by country, reactions and reports, and the form
// with every state of 13-spec-wall. Client checks mirror the server's; the server stays the authority.
import { localDateKey } from '../lib/dates';
import { readJSON, writeJSON } from '../lib/storage';
import { MAX_MESSAGE, findContacts, length, mask, normalise, type ContactKind } from '../lib/wall/text';
import { countryName, deviceId, fill, myReactions, noteEl, pack, saveReaction, showCounts, type Emoji, type Note, type Page, type Strings } from './wall-notes';

const API = '/api/wall/';
const DAILY = 3; // notes a day per device; the server keeps its own count per IP
const DRAFT = 'shq:wall-draft'; // sessionStorage: the draft lives only as long as the tab

const post = (path: string, body: unknown) =>
  fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

const root = document.querySelector<HTMLElement>('[data-wall]');
if (root) {
  const s = JSON.parse(root.dataset.strings!) as Strings;
  const lang = root.dataset.lang!;
  const q = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;

  // ---------- the board ----------
  const board = q<HTMLElement>('[data-board]');
  const cork = q<HTMLElement>('[data-cork]');
  const featured = q<HTMLOListElement>('[data-featured]');
  const notes = q<HTMLOListElement>('[data-notes]');
  const empty = q<HTMLElement>('[data-empty]');
  const emptyLabel = q<HTMLElement>('[data-empty-label]');
  const error = q<HTMLElement>('[data-error]');
  const more = q<HTMLButtonElement>('[data-more]');
  const status = q<HTMLElement>('[data-status]');
  const filter = q<HTMLSelectElement>('[data-filter]');

  const fromUrl = new URLSearchParams(location.search).get('country');
  if (fromUrl && [...filter.options].some((o) => o.value === fromUrl)) filter.value = fromUrl;

  let next: string | null = null;
  let busy = false;
  let turn = 0; // the latest load; an older answer that arrives after it is dropped

  // every note is placed by hand (absolute spots from pack), the note of the week first; again when the width changes
  // or the handwriting font arrives (it changes the heights)
  // EDGE keeps every note on the cork: a 3.5° tilt pushes a corner out by up to 3% of the paper's height, the pins and
  // tape stick up above the top edge, and the shadow falls below
  const EDGE = { side: 12, top: 14, bottom: 16 };
  let laidWidth = 0;
  const layout = () => {
    const items = [...cork.querySelectorAll<HTMLElement>('.wall-note')];
    // "Read it all" only where the clamp hides words (it depends on the width and the font, so it is checked here)
    for (const li of items) {
      const msg = li.querySelector<HTMLElement>('.msg');
      const btn = li.querySelector<HTMLButtonElement>('.read-all');
      if (msg && btn) btn.hidden = msg.scrollHeight <= msg.clientHeight + 1;
    }
    laidWidth = cork.clientWidth;
    const width = laidWidth - 2 * EDGE.side;
    const narrow = width < 480;
    const roomy = width >= 900; // five papers across: random spots still leave room for whole notes between them
    const { spots, height } = pack(
      items.map((li) => ({ id: li.dataset.id!, w: li.offsetWidth, h: li.offsetHeight })),
      width,
      { x: narrow ? 10 : 20, y: narrow ? 18 : 28, jitter: roomy ? 80 : 48, wander: roomy ? 6 : 0 },
    );
    items.forEach((li, i) => {
      li.style.left = `${EDGE.side + spots[i]!.x}px`;
      li.style.top = `${EDGE.top + spots[i]!.y}px`;
    });
    cork.style.height = items.length ? `${Math.ceil(EDGE.top + height + EDGE.bottom)}px` : '';
  };
  new ResizeObserver(() => Math.abs(cork.clientWidth - laidWidth) > 1 && layout()).observe(cork);
  document.fonts?.addEventListener('loadingdone', layout);

  // the note at reading size in a dialog (no reactions there: they stay on the cork)
  const viewer = q<HTMLDialogElement>('[data-viewer]');
  const viewerNote = q<HTMLElement>('[data-viewer-note]');
  let opener: HTMLElement | null = null;
  function withReadAll(li: HTMLLIElement, n: Note, isFeatured = false) {
    const msg = li.querySelector('.msg');
    if (!msg) return li; // a sealed capsule has no words yet
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'read-all';
    btn.textContent = `${s.readAll} →`;
    btn.hidden = true;
    btn.addEventListener('click', () => {
      opener = btn;
      viewerNote.replaceChildren(noteEl(n, s, lang, { featured: isFeatured }));
      viewer.showModal();
    });
    msg.after(btn);
    return li;
  }
  viewer.addEventListener('close', () => opener?.focus());
  // a tap or drag that starts outside the paper closes it
  viewer.addEventListener('pointerdown', (e) => e.target === viewer && viewer.close());

  const show = (state: 'loading' | 'ready' | 'empty' | 'error') => {
    empty.hidden = state !== 'empty';
    error.hidden = state !== 'error';
    board.setAttribute('aria-busy', String(state === 'loading'));
    status.textContent = state === 'loading' ? s.loading! : '';
  };

  async function load(reset: boolean) {
    if (busy && !reset) return; // a new filter never waits for the load before it
    busy = true;
    const mine = ++turn;
    if (reset) {
      featured.replaceChildren();
      featured.hidden = true;
      notes.replaceChildren();
      cork.style.height = '';
      next = null;
      more.hidden = true;
      show('loading');
    }
    const params = new URLSearchParams();
    if (filter.value) params.set('country', filter.value);
    if (!reset && next) params.set('cursor', next);
    try {
      const res = await fetch(`${API}notes/?${params}`, { headers: { accept: 'application/json' } });
      if (!res.ok) throw new Error(String(res.status));
      const page = (await res.json()) as Page;
      if (mine !== turn) return;
      if (page.featured) {
        featured.append(withReadAll(noteEl(page.featured, s, lang, { featured: true, interactive: true }), page.featured, true));
        featured.hidden = false;
        document.dispatchEvent(new CustomEvent('shq:unlock', { detail: 'wall-week-note' })); // Nail salon rave
      }
      const fresh = page.notes.map((n) => withReadAll(noteEl(n, s, lang, { interactive: true }), n));
      fresh.forEach((li, i) => li.style.setProperty('--i', String(i)));
      notes.append(...fresh);
      layout();
      next = page.next;
      more.hidden = !next;
      if (featured.children.length + notes.children.length) show('ready');
      else {
        emptyLabel.textContent = filter.value ? fill(s.emptyFrom!, { country: countryName(filter.value, lang) }) : s.empty!;
        show('empty');
      }
    } catch {
      if (mine !== turn) return;
      show('error');
      more.hidden = true;
    } finally {
      if (mine === turn) busy = false;
    }
  }

  // load once the board is on screen (the form above it on phones may come first)
  new IntersectionObserver((entries, io) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    load(true);
  }).observe(board);

  filter.addEventListener('change', () => {
    const url = new URL(location.href);
    if (filter.value) url.searchParams.set('country', filter.value);
    else url.searchParams.delete('country');
    history.replaceState(null, '', url);
    load(true);
  });
  // ---------- notes or map ----------
  const map = q<HTMLElement>('[data-map]');
  const views = [...root.querySelectorAll<HTMLButtonElement>('[data-view]')];
  let mapState: 'idle' | 'loading' | 'ready' = 'idle';
  const showView = (mode: 'notes' | 'map') => {
    board.dataset.mode = mode;
    map.hidden = mode !== 'map';
    for (const b of views) b.setAttribute('aria-pressed', String(b.dataset.view === mode));
    if (mode === 'map') loadMap();
    else layout(); // the cork may have changed width while it was out of sight
  };
  async function loadMap() {
    if (mapState !== 'idle') return;
    mapState = 'loading';
    const sum = q('[data-map-sum]');
    const retry = q<HTMLElement>('[data-map-retry]');
    sum.textContent = s.mapLoading!;
    retry.hidden = true;
    try {
      const [{ drawMap }, res] = await Promise.all([import('./wall-map'), fetch(`${API}countries/`, { headers: { accept: 'application/json' } })]);
      if (!res.ok) throw new Error(String(res.status));
      const counts = await res.json();
      q<HTMLElement>('[data-map-cols]').hidden = false;
      // a country leads back to its notes, through the same filter
      drawMap(map, counts, s, lang, (code) => {
        filter.value = code;
        filter.dispatchEvent(new Event('change'));
        showView('notes');
        views[0]!.focus(); // the pressed country is gone from the screen
      });
      mapState = 'ready';
    } catch {
      sum.textContent = s.mapError!;
      retry.hidden = false;
      mapState = 'idle';
    }
  }
  for (const b of views) b.addEventListener('click', () => showView(b.dataset.view as 'notes' | 'map'));
  q('[data-map-retry]').addEventListener('click', loadMap);

  more.addEventListener('click', () => load(false));
  q('[data-retry]').addEventListener('click', () => load(true));

  // reactions and the ⋯ menu, for every note present and future
  const closeMenus = (except?: Element) => {
    for (const m of board.querySelectorAll<HTMLElement>('.menu:not([hidden])')) {
      if (m === except) continue;
      m.hidden = true;
      m.previousElementSibling?.setAttribute('aria-expanded', 'false');
    }
  };
  const countsOf = (note: Element) =>
    Object.fromEntries([...note.querySelectorAll<HTMLElement>('[data-react]')].map((b) => [b.dataset.react, Number(b.dataset.n)])) as Record<Emoji, number>;

  board.addEventListener('click', async (e) => {
    const target = e.target as Element;
    const note = target.closest<HTMLElement>('.wall-note');
    const react = target.closest<HTMLButtonElement>('[data-react]');
    if (note && react) {
      const id = note.dataset.id!;
      const emoji = react.dataset.react as Emoji;
      const before = myReactions()[id];
      if (before === emoji) return; // one reaction per note; picking another one changes it
      const old = countsOf(note);
      const now = { ...old, [emoji]: old[emoji] + 1, ...(before ? { [before]: Math.max(0, old[before] - 1) } : {}) };
      showCounts(note, now, emoji, s);
      saveReaction(id, emoji);
      try {
        const res = await post('react/', { noteId: id, emoji, device: deviceId() });
        if (!res.ok) throw new Error(String(res.status));
        showCounts(note, ((await res.json()) as { counts: Record<Emoji, number> }).counts, emoji, s);
      } catch {
        showCounts(note, old, before, s);
        if (before) saveReaction(id, before);
        else writeJSON('wall-reacted', Object.fromEntries(Object.entries(myReactions()).filter(([k]) => k !== id)));
      }
      return;
    }
    const toggle = target.closest<HTMLButtonElement>('.more');
    if (toggle) {
      const menu = toggle.nextElementSibling as HTMLElement;
      closeMenus(menu);
      menu.hidden = !menu.hidden;
      toggle.setAttribute('aria-expanded', String(!menu.hidden));
      if (!menu.hidden) menu.querySelector('button')?.focus();
      return;
    }
    const report = target.closest<HTMLButtonElement>('.report');
    if (note && report) {
      report.disabled = true;
      try {
        await post('report/', { noteId: note.dataset.id, device: deviceId() });
      } catch {} // a failed report changes nothing for the visitor
      const thanks = document.createElement('p');
      thanks.className = 'thanks';
      thanks.setAttribute('role', 'status');
      thanks.textContent = s.reported!;
      note.querySelector('.reacts')?.replaceWith(thanks);
      note.querySelector('.more')?.remove();
      note.querySelector('.menu')?.remove();
      return;
    }
    closeMenus();
  });
  document.addEventListener('click', (e) => !board.contains(e.target as Node) && closeMenus());
  board.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = board.querySelector<HTMLElement>('.menu:not([hidden])');
    if (!open) return;
    closeMenus();
    (open.previousElementSibling as HTMLElement).focus();
  });

  // ---------- the form ----------
  const form = q<HTMLFormElement>('[data-form]');
  const message = form.elements.namedItem('message') as HTMLTextAreaElement;
  const count = q<HTMLElement>('[data-count]');
  const problem = q<HTMLElement>('[data-problem]');
  const submit = q<HTMLButtonElement>('[data-submit]');
  const pinned = q<HTMLElement>('[data-pinned]');
  const shownAt = Date.now();
  const fields = ['message', 'nickname', 'country', 'openOn'] as const;

  const value = (name: string) => (form.elements.namedItem(name) as HTMLInputElement | null)?.value ?? '';
  const styleInput = () => form.querySelector<HTMLInputElement>('input[name="style"]:checked');

  const saveDraft = () => {
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify({ ...Object.fromEntries(fields.map((f) => [f, value(f)])), style: styleInput()?.value }));
    } catch {}
  };
  const updateCount = () => {
    const n = length(normalise(message.value));
    count.textContent = `${n} / ${MAX_MESSAGE}`;
    count.toggleAttribute('data-over', n > MAX_MESSAGE);
  };
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null') as Record<string, string> | null;
    if (draft) {
      for (const f of fields) {
        const input = form.elements.namedItem(f) as HTMLInputElement | null;
        if (input && typeof draft[f] === 'string') input.value = draft[f];
      }
      form.querySelector<HTMLInputElement>(`input[name="style"][value="${CSS.escape(draft.style ?? '')}"]`)?.click();
    }
  } catch {}
  updateCount();
  form.addEventListener('input', () => {
    updateCount();
    saveDraft();
  });

  const tell = (title: string | null, text: string, masked?: string) => {
    problem.replaceChildren();
    if (title) problem.append(Object.assign(document.createElement('b'), { textContent: title }));
    problem.append(text);
    if (masked) problem.append(Object.assign(document.createElement('span'), { className: 'masked', textContent: masked }));
    problem.hidden = false;
    message.focus();
  };
  const contact = (kinds: ContactKind[], text: string) => {
    const list = new Intl.ListFormat(lang, { type: 'disjunction' }).format([...new Set(kinds)].map((k) => s[`k.${k}`]!));
    tell(s.blockedTitle!, fill(s.contact!, { kinds: list }), mask(text, findContacts(text)));
  };
  const sentToday = () => {
    const sent = readJSON<{ day: string; n: number }>('wall-sent', { day: '', n: 0 });
    return sent.day === localDateKey() ? sent.n : 0;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submit.getAttribute('aria-disabled') === 'true') return;
    problem.hidden = true;
    const text = normalise(message.value);
    const nick = normalise(value('nickname'));
    if (!length(text)) return tell(null, s.required!);
    if (length(text) > MAX_MESSAGE) return tell(null, s.tooLong!);
    const spans = [...findContacts(text), ...findContacts(nick)];
    if (spans.length) return contact(spans.map((x) => x.kind), text + (nick ? ` · ${nick}` : ''));
    if (sentToday() >= DAILY) return tell(null, s.limit!);

    submit.setAttribute('aria-disabled', 'true');
    const label = submit.textContent;
    submit.textContent = s.sending!;
    try {
      const res = await post('notes/', {
        message: message.value,
        nickname: value('nickname'),
        country: value('country'),
        style: styleInput()?.value ?? 'postit',
        openOn: value('openOn'),
        lang,
        website: value('website'),
        t: Date.now() - shownAt,
      });
      const body = (await res.json().catch(() => ({}))) as { deleteCode?: string; reason?: string; kinds?: ContactKind[] };
      if (res.status === 201 && body.deleteCode) {
        writeJSON('wall-sent', { day: localDateKey(), n: sentToday() + 1 });
        document.dispatchEvent(new CustomEvent('shq:unlock', { detail: 'first-wall-note' })); // Gratitude
        try {
          sessionStorage.removeItem(DRAFT);
        } catch {}
        form.reset();
        updateCount();
        q('[data-code]').textContent = body.deleteCode;
        form.hidden = true;
        pinned.hidden = false;
        pinned.focus();
      } else if (body.reason === 'contact') contact(body.kinds ?? [], text);
      else if (body.reason === 'blocked') tell(s.blockedTitle!, s.blocked!);
      else if (body.reason === 'length') tell(null, s.tooLong!);
      else if (res.status === 429) tell(null, s.limit!);
      else tell(null, s.sendError!);
    } catch {
      tell(null, s.sendError!);
    } finally {
      submit.removeAttribute('aria-disabled');
      submit.textContent = label;
    }
  });

  const copy = q<HTMLButtonElement>('[data-copy]');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(q('[data-code]').textContent ?? '');
      copy.textContent = s.copied!;
      setTimeout(() => (copy.textContent = s.copy!), 2000);
    } catch {} // the code stays on screen to copy by hand
  });
  q('[data-another]').addEventListener('click', () => {
    pinned.hidden = true;
    form.hidden = false;
    message.focus();
  });
}
