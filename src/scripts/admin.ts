// The owner's moderation desk: login, the three lists, the actions with A / R / F shortcuts and a 10-second undo.
// Every note text goes in with textContent (through noteEl and el below): nothing from the API is parsed as HTML.
import { countryName, noteEl } from './wall-notes';

type Row = {
  id: string;
  created_at: string;
  message: string;
  nickname: string | null;
  country: string | null;
  style: string;
  lang: string;
  open_on: string | null;
  flagged: boolean;
  filter_reason: string | null;
  report_count: number;
  featured_week: string | null;
  status: 'pending' | 'approved' | 'hidden' | 'rejected';
};
type View = 'queue' | 'hidden' | 'approved';
type Counts = { queue: number; flagged: number; hidden: number; approved: number };
type Action = 'approve' | 'reject' | 'feature' | 'clearNick' | 'unpublish' | 'restore' | 'delete';
type Undo = { id: string; action: 'back' | 'approve'; to?: 'pending' | 'hidden' };

const UNDO_MS = 10_000;
const DONE: Record<Action, string> = {
  approve: 'Aprobada.',
  reject: 'Rechazada.',
  feature: 'Aprobada y destacada esta semana.',
  clearNick: 'Apodo quitado.',
  unpublish: 'Despublicada: vuelve a la cola.',
  restore: 'Restaurada en el muro.',
  delete: 'Borrada para siempre.',
};
const EMPTY: Record<View, string> = {
  queue: 'La cola está vacía. Nada que leer por ahora.',
  hidden: 'Ninguna nota oculta por denuncias.',
  approved: 'No hay notas publicadas con esa búsqueda.',
};
const NOTE_STRINGS = { week: 'Nota de la semana', anon: 'Anónimo' };

const root = document.querySelector<HTMLElement>('[data-admin]');
if (root) {
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const checking = $('[data-checking]');
  const login = $('[data-login]');
  const loginForm = $<HTMLFormElement>('[data-login-form]');
  const loginMsg = $('[data-login-msg]');
  const desk = $('[data-desk]');
  const logout = $<HTMLButtonElement>('[data-logout]');
  const rows = $<HTMLOListElement>('[data-rows]');
  const loading = $('[data-loading]');
  const empty = $('[data-empty]');
  const error = $('[data-error]');
  const search = $<HTMLFormElement>('[data-search]');
  const flaggedNote = $('[data-flagged]');
  const toast = $('[data-toast]');
  const toastText = $('[data-toast-text]');
  const undoBtn = $<HTMLButtonElement>('[data-undo]');

  let view: View = 'queue';
  let query = '';
  let undo: Undo | null = null;
  let toastTimer = 0;

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };

  const api = (path: string, body?: unknown) =>
    fetch(`/admin/api/${path}`, body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

  function show(state: 'checking' | 'login' | 'desk') {
    checking.hidden = state !== 'checking';
    login.hidden = state !== 'login';
    desk.hidden = logout.hidden = state !== 'desk';
  }

  function signedOut() {
    show('login');
    loginMsg.textContent = '';
    (loginForm.elements.namedItem('password') as HTMLInputElement).focus();
  }

  // ---- session ----
  async function start() {
    try {
      const res = await api('session/');
      const { admin } = (await res.json()) as { admin: boolean };
      if (admin) {
        show('desk');
        await load();
      } else signedOut();
    } catch {
      show('login');
      loginMsg.textContent = 'No se pudo comprobar la sesión. Prueba a entrar.';
    }
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = loginForm.elements.namedItem('password') as HTMLInputElement;
    loginMsg.textContent = '';
    if (!input.value) {
      loginMsg.textContent = 'Escribe la contraseña.';
      input.focus();
      return;
    }
    try {
      const res = await api('login/', { password: input.value });
      if (res.ok) {
        input.value = '';
        show('desk');
        await load();
        return;
      }
      loginMsg.textContent =
        res.status === 429 ? 'Demasiados intentos. Espera 15 minutos y vuelve a probar.'
        : res.status === 401 ? 'Contraseña incorrecta.'
        : 'Algo falló en el servidor. Prueba otra vez en un rato.';
    } catch {
      loginMsg.textContent = 'Sin conexión. Prueba otra vez.';
    }
    input.select();
  });

  logout.addEventListener('click', async () => {
    await api('logout/', {}).catch(() => undefined);
    rows.replaceChildren();
    hideToast();
    signedOut();
  });

  // ---- lists ----
  async function load() {
    loading.hidden = false;
    empty.hidden = error.hidden = true;
    rows.replaceChildren();
    try {
      const res = await api(`notes/?view=${view}${view === 'approved' && query ? `&q=${encodeURIComponent(query)}` : ''}`);
      if (res.status === 401) return signedOut();
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { notes: Row[]; counts: Counts };
      counts(data.counts);
      rows.append(...data.notes.map(rowEl));
      empty.textContent = EMPTY[view];
      empty.hidden = data.notes.length > 0;
      mark(rows.firstElementChild as HTMLElement | null);
    } catch {
      error.hidden = false;
    } finally {
      loading.hidden = true;
    }
  }

  function counts(c: Counts) {
    for (const k of ['queue', 'hidden', 'approved'] as const) $(`[data-count="${k}"]`).textContent = `(${c[k]})`;
    flaggedNote.replaceChildren();
    if (view === 'queue' && c.flagged) flaggedNote.append(el('b', '', c.flagged === 1 ? '1 nota dudosa va primero.' : `${c.flagged} notas dudosas van primero.`));
  }

  for (const tab of root.querySelectorAll<HTMLButtonElement>('[data-view]')) {
    tab.addEventListener('click', () => {
      view = tab.dataset.view as View;
      for (const t of root.querySelectorAll('[data-view]')) t.setAttribute('aria-pressed', String(t === tab));
      search.hidden = view !== 'approved';
      load();
    });
  }
  search.addEventListener('submit', (e) => {
    e.preventDefault();
    query = (search.elements.namedItem('q') as HTMLInputElement).value.trim();
    load();
  });
  $('[data-retry]').addEventListener('click', () => load());

  const date = (iso: string) => new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  const day = (iso: string) => new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));

  function button(label: string, action: Action, cls: string, key?: string) {
    const b = el('button', `btn btn-sm ${cls}`, label);
    b.type = 'button';
    b.dataset.action = action;
    if (key) {
      b.append(el('kbd', '', key));
      b.setAttribute('aria-keyshortcuts', key);
    }
    return b;
  }

  function rowEl(n: Row): HTMLLIElement {
    const li = el('li', 'row');
    li.dataset.id = n.id;
    li.dataset.status = n.status;
    li.tabIndex = 0;
    if (n.flagged) li.dataset.flagged = '';

    const preview = el('ul', 'preview');
    preview.setAttribute('aria-hidden', 'true'); // the same text is read out in .full
    preview.append(noteEl({ id: n.id, style: n.style, country: n.country, message: n.message, nickname: n.nickname }, NOTE_STRINGS, 'es', { featured: !!n.featured_week }));

    const info = el('div', 'info');
    const facts = el('dl', 'facts');
    const fact = (k: string, v: string) => {
      const d = el('div');
      d.append(el('dt', '', k), el('dd', '', v));
      facts.append(d);
    };
    fact('Enviada', date(n.created_at));
    fact('Apodo', n.nickname || '—');
    fact('País', countryName(n.country, 'es') || '—');
    fact('Idioma', n.lang === 'es' ? 'Español' : 'Inglés');
    if (n.open_on) fact('Cápsula: se abre el', day(n.open_on));
    if (n.report_count) fact('Denuncias', String(n.report_count));
    if (n.featured_week) fact('Destacada la semana del', day(n.featured_week));
    info.append(facts);
    if (n.flagged) info.append(el('p', 'reason', `Dudosa: ${n.filter_reason || 'el filtro la marcó'}`));
    const full = el('p', 'full', n.message);
    info.append(full);

    const actions = el('div', 'actions');
    if (n.status === 'pending') {
      actions.append(button('Aprobar', 'approve', 'btn-primary', 'A'), button('Rechazar', 'reject', 'btn-hot', 'R'), button('Aprobar y destacar', 'feature', 'btn-secondary', 'F'));
    } else if (n.status === 'hidden') {
      actions.append(button('Restaurar', 'restore', 'btn-primary'), button('Rechazar', 'reject', 'btn-hot', 'R'));
    } else {
      if (!n.featured_week) actions.append(button('Destacar esta semana', 'feature', 'btn-secondary', 'F'));
      actions.append(button('Despublicar', 'unpublish', 'btn-secondary'), button('Borrar', 'delete', 'btn-hot'));
    }
    if (n.nickname) actions.append(button('Quitar apodo', 'clearNick', 'btn-secondary'));
    info.append(actions);

    li.append(preview, info);
    li.setAttribute('aria-label', `${n.flagged ? 'Dudosa. ' : ''}${n.message.slice(0, 60)}`);
    return li;
  }

  // ---- the current row (keyboard) ----
  function mark(row: HTMLElement | null) {
    for (const r of rows.querySelectorAll('[data-current]')) delete (r as HTMLElement).dataset.current;
    if (row) row.dataset.current = '';
  }
  rows.addEventListener('focusin', (e) => mark((e.target as HTMLElement).closest('.row')));

  document.addEventListener('keydown', (e) => {
    if (desk.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return;
    const current = rows.querySelector<HTMLElement>('[data-current]');
    if (!current) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const next = (e.key === 'ArrowDown' ? current.nextElementSibling : current.previousElementSibling) as HTMLElement | null;
      if (next) {
        e.preventDefault();
        next.focus();
      }
      return;
    }
    const action = ({ a: 'approve', r: 'reject', f: 'feature' } as const)[e.key.toLowerCase() as 'a' | 'r' | 'f'];
    const b = action && current.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);
    if (b) {
      e.preventDefault();
      b.click();
    }
  });

  // ---- actions ----
  rows.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    const row = b?.closest<HTMLElement>('.row');
    if (!b || !row) return;
    if (b.dataset.cancel !== undefined) return closeConfirm(row);
    const action = (b.dataset.confirmed ?? b.dataset.action) as Action | undefined;
    if (!action) return;
    if (action === 'delete' && b.dataset.confirmed === undefined) return openConfirm(row);
    await act(row, action);
  });

  function openConfirm(row: HTMLElement) {
    const actions = row.querySelector<HTMLElement>('.actions')!;
    actions.hidden = true;
    const box = el('div', 'confirm');
    box.append(el('span', '', '¿Borrarla para siempre? No se puede deshacer.'));
    const yes = el('button', 'btn btn-sm btn-hot', 'Sí, borrar');
    yes.type = 'button';
    yes.dataset.confirmed = 'delete';
    const no = el('button', 'btn btn-sm btn-secondary', 'Cancelar');
    no.type = 'button';
    no.dataset.cancel = '';
    box.append(yes, no);
    actions.after(box);
    no.focus();
  }
  function closeConfirm(row: HTMLElement) {
    row.querySelector('.confirm')?.remove();
    const actions = row.querySelector<HTMLElement>('.actions')!;
    actions.hidden = false;
    actions.querySelector<HTMLButtonElement>('[data-action="delete"]')?.focus();
  }

  async function act(row: HTMLElement, action: Action) {
    const id = row.dataset.id!;
    const from = row.dataset.status as Row['status'];
    for (const b of row.querySelectorAll('button')) b.disabled = true;
    try {
      const res = await api('action/', { id, action });
      if (res.status === 401) return signedOut();
      if (!res.ok) throw new Error(String(res.status));
    } catch {
      for (const b of row.querySelectorAll('button')) b.disabled = false;
      return showToast('No se pudo guardar. Prueba otra vez.', null);
    }
    // what puts the note back where it was; nicknames and deletions are gone for good on purpose
    const back: Undo | null =
      action === 'clearNick' || action === 'delete' ? null
      : action === 'unpublish' ? { id, action: 'approve' }
      : from === 'pending' || from === 'hidden' ? { id, action: 'back', to: from }
      : null;
    showToast(DONE[action], back);
    if (action === 'clearNick' || (action === 'feature' && from === 'approved')) return load();
    const next = (row.nextElementSibling ?? row.previousElementSibling) as HTMLElement | null;
    row.remove();
    if (next) next.focus();
    else {
      empty.textContent = EMPTY[view];
      empty.hidden = false;
    }
    refreshCounts();
  }

  async function refreshCounts() {
    try {
      const res = await api(`notes/?view=${view}${view === 'approved' && query ? `&q=${encodeURIComponent(query)}` : ''}`);
      if (res.ok) counts(((await res.json()) as { counts: Counts }).counts);
    } catch {
      /* the numbers catch up on the next load */
    }
  }

  // ---- toast + undo ----
  function showToast(text: string, back: Undo | null) {
    clearTimeout(toastTimer);
    undo = back;
    toastText.textContent = text;
    undoBtn.hidden = !back;
    toast.hidden = false;
    toastTimer = window.setTimeout(hideToast, UNDO_MS);
  }
  function hideToast() {
    clearTimeout(toastTimer);
    toast.hidden = true;
    undo = null;
  }
  undoBtn.addEventListener('click', async () => {
    const u = undo;
    hideToast();
    if (!u) return;
    try {
      const res = await api('action/', u);
      if (res.status === 401) return signedOut();
      if (!res.ok) throw new Error(String(res.status));
      showToast('Deshecho.', null);
      await load();
    } catch {
      showToast('No se pudo deshacer.', null);
    }
  });

  start();
}
