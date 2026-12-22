// The wall map (13-spec-wall, docs/design/wall-map): loaded when "Map" is first pressed. The list is the real control;
// the pins repeat it for the mouse and are hidden from assistive tech.
import world from '../data/world-dots.json';
import { countryName, fill, type Strings } from './wall-notes';

type Counts = { countries: Record<string, number>; none: number };
type Pin = { x: number; y: number };
const places = world.at as unknown as Record<string, [number, number]>;
const SVG = 'http://www.w3.org/2000/svg';
const SHORT = 8; // countries listed on a phone before "See all"

/** Moves pins that would overlap apart, at least `min` px between centres. Same input, same result. */
export function spreadPins(pins: readonly Pin[], min: number): Pin[] {
  const out = pins.map((p) => ({ ...p }));
  for (let round = 0; round < 300; round++) {
    let moved = false;
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i]!, b = out[j]!;
        let dx = b.x - a.x;
        const dy = b.y - a.y;
        if (!dx && !dy) dx = 0.01;
        const d = Math.hypot(dx, dy);
        if (d >= min - 0.5) continue;
        const push = (min - d) / 2 / d;
        a.x -= dx * push; a.y -= dy * push;
        b.x += dx * push; b.y += dy * push;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return out;
}

export function drawMap(root: HTMLElement, { countries, none }: Counts, s: Strings, lang: string, pick: (code: string) => void) {
  const q = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const rows = Object.entries(countries).map(([code, n]) => ({ code, n, name: countryName(code, lang) })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, lang));
  const total = rows.reduce((sum, r) => sum + r.n, 0);
  const vars = { n: String(total), c: String(rows.length) };
  q('[data-map-sum]').textContent = rows.length ? `${fill(total === 1 ? s.mapOne! : rows.length === 1 ? s.mapOneCountry! : s.mapMany!, vars)} ${s.mapPick}` : s.mapEmpty!;
  const rest = q<HTMLElement>('[data-map-rest]');
  rest.hidden = !none;
  rest.textContent = fill(none === 1 ? s.mapRestOne! : s.mapRest!, { n: String(none) });

  const stage = q<HTMLElement>('[data-map-world]');
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', `0 0 ${world.w} ${world.h}`);
  svg.setAttribute('aria-hidden', 'true');
  for (const [code, d] of Object.entries(world.land)) {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', d);
    if (countries[code]) path.classList.add('on');
    svg.append(path);
  }
  const lines = svg.appendChild(document.createElementNS(SVG, 'g'));
  const pins = rows.filter((r) => places[r.code]).map((r) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'map-pin';
    el.tabIndex = -1;
    el.dataset.code = r.code;
    el.title = r.name;
    el.textContent = String(r.n);
    return { el, at: places[r.code]! };
  });
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.append(...pins.map((p) => p.el));
  stage.replaceChildren(svg, layer);

  const list = q<HTMLElement>('[data-map-list]');
  list.replaceChildren(...rows.map((r) => {
    const li = document.createElement('li');
    const btn = li.appendChild(document.createElement('button'));
    btn.type = 'button';
    btn.dataset.code = r.code;
    btn.append(Object.assign(document.createElement('span'), { textContent: r.name }), Object.assign(document.createElement('span'), { className: 'n', textContent: String(r.n) }));
    return li;
  }));
  const all = q<HTMLButtonElement>('[data-map-all]');
  all.hidden = rows.length <= SHORT;
  all.textContent = fill(s.mapAll!, vars);
  all.onclick = () => {
    list.dataset.open = '';
    all.hidden = true;
    list.children[SHORT]?.querySelector('button')?.focus();
  };

  // px, again whenever the map changes width: pins keep their size while the world scales
  const place = () => {
    const k = stage.clientWidth / world.w;
    if (!k) return;
    const small = stage.clientWidth < 450;
    const home = pins.map((p) => ({ x: p.at[0] * k, y: p.at[1] * k }));
    const spots = spreadPins(home, small ? 11 : 31);
    stage.toggleAttribute('data-small', small);
    lines.replaceChildren();
    pins.forEach(({ el }, i) => {
      const a = home[i]!, b = spots[i]!;
      el.style.left = `${b.x}px`;
      el.style.top = `${b.y}px`;
      if (small || Math.hypot(b.x - a.x, b.y - a.y) < 8) return;
      const line = lines.appendChild(document.createElementNS(SVG, 'line')); // ties a moved pin to its country
      for (const [name, v] of Object.entries({ x1: a.x / k, y1: a.y / k, x2: b.x / k, y2: b.y / k })) line.setAttribute(name, v.toFixed(1));
    });
  };
  new ResizeObserver(place).observe(stage);

  const code = (e: Event) => (e.target as Element).closest<HTMLElement>('[data-code]')?.dataset.code;
  root.addEventListener('click', (e) => {
    const c = code(e);
    if (c) pick(c);
  });
  const mark = (e: Event) => {
    const c = code(e);
    for (const x of root.querySelectorAll<HTMLElement>('[data-code]')) x.toggleAttribute('data-hi', x.dataset.code === c);
  };
  root.addEventListener('pointerover', mark);
  root.addEventListener('focusin', mark);
}
