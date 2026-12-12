// Writes the album stickers, series 01 and 02 (scripts/stickers/series0n.ts): the found and locked versions in
// docs/design/stickers/ (the album's source) and, for the 24 in the album, public/stickers/<slug>.svg (found) and
// public/stickers/locked/<slug>.svg (the dashed silhouette the album shows before it is found). Reserves stay in docs.
// Run: node scripts/series01-stickers.ts
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { frame, lockedFrame } from './stickers/kit.ts';
import { stickers as series01 } from './stickers/series01.ts';
import { stickers as series02 } from './stickers/series02.ts';

const stickers = [...series01, ...series02];

const docs = new URL('../docs/design/stickers/', import.meta.url);
const pub = new URL('../public/stickers/', import.meta.url);
mkdirSync(new URL('locked/', pub), { recursive: true });
for (const s of stickers) {
  if (existsSync(docs)) {
    writeFileSync(new URL(`${s.n}-${s.slug}-found.svg`, docs), frame(s.title, s.art, s.defs));
    writeFileSync(new URL(`${s.n}-${s.slug}-locked.svg`, docs), lockedFrame(s.title, s.art, s.defs));
  }
  if (s.n.startsWith('R')) continue;
  writeFileSync(new URL(`${s.slug}.svg`, pub), frame(s.title, s.art, s.defs));
  writeFileSync(new URL(`locked/${s.slug}.svg`, pub), lockedFrame(s.title, s.art, s.defs));
}
console.log(`[stickers] series 01 and 02: ${stickers.length} drawn`);
