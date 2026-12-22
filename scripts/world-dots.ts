// Draws the wall map's dotted world into src/data/world-dots.json. Run by hand, only to redraw it:
//   node scripts/world-dots.ts <ne_50m_admin_0_countries.geojson>
// Source: Natural Earth 1:50m (public domain), https://www.naturalearthdata.com. Equal Earth projection, no Antarctica.
import { readFileSync, writeFileSync } from 'node:fs';
import { COUNTRIES } from '../src/lib/wall/countries.ts';

type P = [number, number];
type Feature = { properties: { ISO_A2_EH: string; LABEL_X: number; LABEL_Y: number }; geometry: { type: 'Polygon'; coordinates: P[][] } | { type: 'MultiPolygon'; coordinates: P[][][] } };
const file = process.argv[2];
if (!file) throw new Error('usage: node scripts/world-dots.ts <ne_50m_admin_0_countries.geojson>');

const STEP = 8; // units between dots
const [A1, A2, A3, A4] = [1.340264, -0.081106, 0.000893, 0.003796];
const M = Math.sqrt(3) / 2;
const earth = ([lon, lat]: P): P => {
  const t = Math.asin(M * Math.sin((lat * Math.PI) / 180));
  const t2 = t * t, t6 = t2 ** 3;
  return [(((lon * Math.PI) / 180) * Math.cos(t)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))), t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))];
};
const right = earth([180, 0])[0], top = earth([0, 83])[1], bottom = earth([0, -56])[1];
const scale = 1000 / (2 * right);
const project = (c: P): P => [(earth(c)[0] + right) * scale, (top - earth(c)[1]) * scale];

const inside = (ring: P[], x: number, y: number) => {
  let hit = false;
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
    const [x1, y1] = ring[a]!, [x2, y2] = ring[b]!;
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) hit = !hit;
  }
  return hit;
};
const countries = (JSON.parse(readFileSync(file, 'utf8')) as { features: Feature[] }).features
  .filter((f) => f.properties.ISO_A2_EH !== 'AQ')
  .map(({ properties: p, geometry: g }) => ({
    code: COUNTRIES.has(p.ISO_A2_EH) ? p.ISO_A2_EH : '', // land without an ISO code stays plain
    at: project([p.LABEL_X, p.LABEL_Y]),
    shapes: (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map((rings) => {
      const r = rings.map((ring) => ring.map(project));
      const xs = r[0]!.map((c) => c[0]), ys = r[0]!.map((c) => c[1]);
      return { rings: r, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const };
    }),
  }));

// Crimea counts as Ukraine, as the UN recognises (the source draws who controls it)
const [cx1, cy1] = project([32.4, 46.1]), [cx2, cy2] = project([36.7, 44.3]);
const dots = new Map<string, P[]>();
for (let row = 0, y = STEP / 2; y < (top - bottom) * scale; row++, y += STEP * M) {
  for (let x = STEP / 2 + ((row % 2) * STEP) / 2; x < 1000; x += STEP) {
    const found = countries.find((c) => c.shapes.some(({ rings: [outer, ...holes], box }) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] && inside(outer!, x, y) && !holes.some((h) => inside(h, x, y))));
    if (!found) continue;
    const code = found.code === 'RU' && x > cx1 && x < cx2 && y > cy1 && y < cy2 ? 'UA' : found.code;
    dots.set(code, [...(dots.get(code) ?? []), [Math.round(x), Math.round(y)]]);
  }
}

// crop to the land, 6 units around it; each country is one path of zero-length strokes (round caps draw the dots)
const all = [...dots.values()].flat();
const left = Math.min(...all.map((d) => d[0])) - 6;
const land = Object.fromEntries([...dots].map(([code, list]) => {
  let [px, py] = [left, 0];
  return [code, list.map(([x, y]) => { const s = `m${x - px} ${y - py}h0`; [px, py] = [x, y]; return s; }).join('')];
}));
const at: Record<string, P> = {};
for (const c of countries) if (c.code) at[c.code] ??= [Math.round(c.at[0] - left), Math.round(c.at[1])];
writeFileSync('src/data/world-dots.json', JSON.stringify({ w: Math.max(...all.map((d) => d[0])) - left + 6, h: Math.max(...all.map((d) => d[1])) + 6, land, at }));
console.log(`${all.length} dots, ${dots.size} countries with dots, ${Object.keys(at).length} with a place`);
