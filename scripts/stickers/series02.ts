// Series 02 stickers (the sticker album, M7): 12 for launch plus two reserves (R1, R2) the owner swapped out. Same kit
// and rules as series 01: ink outline, flat colour with a darker shade and a white highlight per part, light from the
// top left, the die-cut border and laminate from frame(). Each one is tied to a real moment (05-art-direction.md).
import { c, p, circ, ell, rect, line, fill, hi, dot, spark, g, heartD, INK } from './kit.ts';

const bold = (x: number, y: number, size: number, text: string, colour: string, extra = '') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Anybody, 'Arial Black', Arial, sans-serif" font-weight="900" font-size="${size}" fill="${colour}"${extra}>${text}</text>`;
const marker = (x: number, y: number, size: number, text: string, colour: string, extra = '') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="'Permanent Marker', 'Comic Sans MS', cursive" font-size="${size}" fill="${colour}"${extra}>${text}</text>`;
const mono = (x: number, y: number, size: number, text: string, colour: string, extra = '') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="VT323, 'Courier New', monospace" font-size="${size}" fill="${colour}"${extra}>${text}</text>`;

/** The mascot, small: glossy red cap with white warts, cream gills, white stem, orange halo, no face. */
const shroom = (cx: number, cy: number, s: number) =>
  g(
    `translate(${cx} ${cy}) scale(${s})`,
    [
      ell(0, -30, 22, 5, 'none', ` stroke="${c.orange}" stroke-width="4"`),
      p('M-10 0 Q-12 18 -6 24 H6 Q12 18 10 0Z', c.white, ' stroke-width="3"'),
      p('M-30 2 Q-32 -24 0 -26 Q32 -24 30 2 Q0 10 -30 2Z', c.red, ' stroke-width="3"'),
      fill('M-24 0 Q0 7 24 0 Q0 4 -24 0Z', c.cream),
      dot(-14, -12, 5, c.white), dot(4, -18, 4.2, c.white), dot(18, -8, 3.6, c.white), dot(-2, -6, 3, c.white),
      hi('M-22 -10 q4 -10 14 -12 q-10 6 -12 14z', 0.6),
    ].join(''),
  );

/** A dandelion seed on its parachute, drifting at `angle` degrees. */
const seed = (x: number, y: number, angle: number, s = 1, stalk: string = INK) =>
  g(
    `translate(${x} ${y}) rotate(${angle}) scale(${s})`,
    line('M0 0 V-14', 1.4, stalk) + [-50, -25, 0, 25, 50].map((a) => line(`M0 -14 l${(Math.sin((a * Math.PI) / 180) * 8).toFixed(1)} ${(-Math.cos((a * Math.PI) / 180) * 8).toFixed(1)}`, 1.1, c.steel)).join('') + p('M-1.6 0 Q0 5 1.6 0Z', c.brown, ' stroke-width="1"'),
  );

export const stickers: { n: string; slug: string; title: string; defs?: string; art: string }[] = [
  {
    // reserve R1 (owner swapped it out for Real gold): debut single "Bubble", August 2018: one perfect bubble off the wand, a window in its skin, a date tag
    n: 'R1', slug: 'day-one', title: 'Day one',
    defs: `<radialGradient id="iri" cx="38%" cy="34%" r="70%"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".45" stop-color="#dff6ff"/><stop offset=".7" stop-color="#ffd6ef"/><stop offset=".88" stop-color="#c9f2e0"/><stop offset="1" stop-color="#b9b4ff"/></radialGradient>`,
    art: [
      // the bottle of bubble mix, the wand pulled out of it: a ridged loop with a film of soap still in it
      line('M42 150 L50 126', 7, INK), line('M42 150 L50 126', 3.5, c.orange),
      circ(52, 112, 14, 'url(#iri)', ' stroke-width="0" opacity=".75"'),
      circ(52, 112, 14, 'none', ' stroke-width="8"'), circ(52, 112, 14, 'none', ` stroke="${c.orange}" stroke-width="4" stroke-dasharray="3 2.2"`),
      p('M24 150 H62 V160 Q70 166 70 178 V184 Q70 190 64 190 H22 Q16 190 16 184 V178 Q16 166 24 160Z', c.sky),
      fill('M50 160 Q60 168 60 180 V190 H64 Q70 190 70 184 V178 Q70 166 62 160Z', '#4fa8d8', 0.6),
      rect(26, 140, 34, 12, 3, c.pink, ' stroke-width="2.6"'),
      rect(24, 168, 38, 14, 2, '#fff', ' stroke-width="1.8"'), bold(43, 179, 9, 'BUBBLES', c.blue, ' textLength="30" lengthAdjust="spacingAndGlyphs"'),
      hi('M22 172 q0 -8 6 -10 v20 q-6 -2 -6 -10z', 0.6),
      // the bubble
      g('translate(126 72) scale(.94) translate(-120 -76)', [
      circ(120, 76, 62, 'url(#iri)'),
      line('M74 112 A60 60 0 0 0 154 128', 3, '#ff9fd0', ' opacity=".8"'), line('M70 102 A62 62 0 0 0 86 124', 2.4, '#7fd8cf', ' opacity=".8"'),
      // a bedroom window reflected in it (four panes, light from the top left)
      g('rotate(-10 92 50)', [
        hi('M78 34 h12 v14 h-12z', 0.85), hi('M93 34 h12 v14 h-12z', 0.85), hi('M78 51 h12 v14 h-12z', 0.7), hi('M93 51 h12 v14 h-12z', 0.6),
      ].join('')),
      hi('M150 112 q10 -10 12 -26 q2 18 -12 26z', 0.6),
      ].join('')),
      // the date tag tied round the neck of the bottle
      line('M62 150 Q76 160 88 170', 1.6, INK),
      g('rotate(-8 112 174)', rect(86, 162, 54, 24, 4, c.cream, ' stroke-width="2.6"') + circ(93, 174, 2.6, '#fff', ' stroke-width="1.4"') + bold(118, 180, 13, '08·18', c.blue)),
      // two little ones drifting off
      circ(176, 150, 9, 'url(#iri)', ' stroke-width="2.4"'), hi('M171 146 q2 -3 5 -3 q-3 2 -3 5z', 0.9),
      circ(158, 180, 5.5, 'url(#iri)', ' stroke-width="2"'),
      spark(30, 30, 9, c.lemon), spark(186, 20, 6, '#fff'),
    ].join(''),
  },
  {
    // reserve R2 (owner swapped it out for Gym rave): Overdramatic (2020), produced in her bedroom: a stage whose curtains are a striped duvet, one spotlight, one mic
    n: 'R2', slug: 'bedsheet-stage', title: 'Bedsheet stage',
    defs: `<pattern id="sheet" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#f6f4ee"/><rect width="5" height="12" fill="#8fa2ff"/></pattern><linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff36b" stop-opacity=".85"/><stop offset="1" stop-color="#fff36b" stop-opacity=".15"/></linearGradient>`,
    art: [
      rect(24, 30, 152, 128, 2, c.navy),
      fill('M88 34 H112 L144 152 H56Z', 'url(#beam)'),
      // the floorboards and the pool of light
      p('M14 150 H186 L178 184 H22Z', c.tan), fill('M14 150 H186 L184 158 H16Z', '#c98f55', 0.6),
      ...[44, 72, 100, 128, 156].map((x) => line(`M${x} 158 L${x + (x - 100) * 0.12} 184`, 1.6, '#a0612e')),
      ell(100, 160, 40, 7, c.lemon, ' stroke-width="0" opacity=".75"'),
      // the mic on its stand
      line('M100 160 V112', 3.5), ell(100, 161, 12, 3, c.dark, ' stroke-width="2.4"'),
      rect(94, 96, 12, 18, 6, c.dark, ' stroke-width="2.8"'), line('M97 102 h6 M97 107 h6', 1.2, c.grey),
      // the duvet curtains, pulled back and tied
      p('M18 30 H76 Q64 66 72 98 Q54 108 58 152 H18Z', 'url(#sheet)'),
      p('M182 30 H124 Q136 66 128 98 Q146 108 142 152 H182Z', 'url(#sheet)'),
      fill('M18 30 H40 Q34 90 40 152 H18Z', INK, 0.16), fill('M182 30 H164 Q170 90 164 152 H182Z', INK, 0.22),
      line('M50 36 Q44 92 50 148 M160 36 Q166 92 158 148', 1.8, '#5866c9', ' opacity=".6"'),
      p('M60 94 q8 -4 14 2 q-4 8 -14 4z', c.red, ' stroke-width="2.2"'), p('M140 94 q-8 -4 -14 2 q4 8 14 4z', c.red, ' stroke-width="2.2"'),
      // the valance: the same sheet, scalloped
      p(`M12 16 H188 V32 ${Array.from({ length: 8 }, (_, i) => `Q${188 - i * 22 - 11} 46 ${188 - (i + 1) * 22} 32`).join(' ')} Z`, 'url(#sheet)'),
      hi('M20 20 h40 v4 h-40z', 0.5),
      bold(100, 178, 10, 'OVERDRAMATIC · 2020', INK, ' textLength="104" lengthAdjust="spacingAndGlyphs"'),
      spark(100, 62, 8, '#fff'),
    ].join(''),
  },
  {
    // The Recovery Project (2021, first year): a floppy with the first project saved, the bar full
    n: '15', slug: 'recovery', title: 'Recovery',
    art: [
      p('M38 22 H156 L172 38 V170 Q172 180 162 180 H38 Q28 180 28 170 V32 Q28 22 38 22Z', c.purple),
      fill('M150 22 H156 L172 38 V170 Q172 180 162 180 H150Z', '#5a32a8', 0.6),
      hi('M36 32 q0 -4 6 -4 h30 q-30 4 -36 30z', 0.35),
      // the metal shutter and its slot
      rect(62, 22, 76, 52, 3, c.grey), fill('M62 22 H138 V30 H62Z', '#fff', 0.45), rect(108, 30, 18, 36, 2, c.dark, ' stroke-width="2.4"'),
      // write-protect notch
      rect(34, 160, 10, 12, 1.5, c.dark, ' stroke-width="2"'),
      // the label, written by hand
      rect(44, 90, 112, 80, 4, '#fff'),
      ...[118, 132].map((y) => line(`M52 ${y} H148`, 1.2, '#9aa6ff')),
      bold(100, 104, 9, 'PROJECT 01 · 2021', c.red, ' textLength="92" lengthAdjust="spacingAndGlyphs"'),
      marker(98, 128, 17, 'recovery.wav', c.blue, ' textLength="90" lengthAdjust="spacingAndGlyphs"'),
      // saved: the progress bar full
      rect(54, 144, 64, 12, 3, '#fff', ' stroke-width="2.4"'), fill('M56 146 H116 V154 H56Z', c.lcd),
      ...[66, 78, 90, 102].map((x) => line(`M${x} 146 v8`, 1, '#3f9a3a', ' opacity=".5"')),
      bold(134, 154, 9, '100%', INK, ' textLength="22" lengthAdjust="spacingAndGlyphs"'),
      spark(176, 22, 9, c.lemon), spark(18, 112, 6, '#fff'),
    ].join(''),
  },
  {
    // The Dependency Project (2021): two tin cans on one taut string, a heart bead threaded halfway
    n: '16', slug: 'dependency', title: 'Dependency',
    art: [
      g('rotate(-24 100 100)', [
        line('M73 100 H127', 2.2, INK),
        // left can: open end out, closed end where the string is knotted
        p('M14 80 H64 A9 20 0 0 1 64 120 H14Z', c.grey), fill('M14 108 H66 A9 20 0 0 1 64 120 H14Z', c.steel, 0.55),
        fill('M28 80 H52 V120 H28Z', c.red), line('M28 80 V120 M52 80 V120', 2), line('M36 80 V120 M44 80 V120', 1.2, '#fff', ' opacity=".5"'),
        p('M14 80 H64 A9 20 0 0 1 64 120 H14Z', 'none'),
        ell(14, 100, 9, 20, c.grey), ell(14, 100, 5.5, 15, c.dark, ' stroke-width="2"'), dot(72, 100, 2.6, INK),
        hi('M18 84 h40 v4 h-40z', 0.6),
        // right can, the mirror
        p('M186 80 H136 A9 20 0 0 0 136 120 H186Z', c.grey), fill('M186 108 H134 A9 20 0 0 0 136 120 H186Z', c.steel, 0.55),
        fill('M148 80 H172 V120 H148Z', c.blue), line('M148 80 V120 M172 80 V120', 2), line('M156 80 V120 M164 80 V120', 1.2, '#fff', ' opacity=".5"'),
        p('M186 80 H136 A9 20 0 0 0 136 120 H186Z', 'none'),
        ell(186, 100, 9, 20, c.grey), ell(186, 100, 5.5, 15, c.dark, ' stroke-width="2"'), dot(128, 100, 2.6, INK),
        hi('M140 84 h40 v4 h-40z', 0.6),
        // the heart bead
        p(heartD(100, 100, 10), c.pink, ' stroke-width="2.6"'), hi('M94 95 q2 -4 6 -3 q-4 1 -4 5z', 0.8),
        marker(100, 146, 15, 'u still there?', INK),
        bold(100, 64, 9, 'PROJECT 02 · 2021', c.red),
      ].join('')),
      spark(170, 162, 9, c.lemon), spark(28, 36, 6, '#fff'),
    ].join(''),
  },
  {
    // The Renewal Project (2022): a college library card, stamped RENEWED in the red-orange of its cover's aura
    n: '17', slug: 'renewal', title: 'Renewal',
    defs: `<radialGradient id="aura" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffb347" stop-opacity=".95"/><stop offset=".55" stop-color="#ff4a1c" stop-opacity=".75"/><stop offset="1" stop-color="#ff4a1c" stop-opacity="0"/></radialGradient>`,
    art: [
      g('rotate(-6 100 100)', [
        p('M32 18 H168 V186 H32Z', '#f6ecd4'), fill('M154 18 H168 V186 H154Z', '#e6d6b4', 0.8),
        fill('M32 18 H168 V40 H32Z', '#e9dcbd'), line('M32 40 H168', 2),
        bold(100, 34, 11, 'DATE DUE', INK, ' letter-spacing="2"'),
        line('M80 40 V186', 1.4, c.red, ' opacity=".55"'),
        ...[62, 84, 106, 128, 150, 172].map((y) => line(`M32 ${y} H168`, 1, '#c9b48a')),
        ...[['SEP 21', 58], ['JAN 22', 80], ['MAY 22', 102]].map(([d, y]) => mono(56, +y!, 15, String(d), c.purple, ' textLength="38" lengthAdjust="spacingAndGlyphs"')),
        circ(100, 12, 5, '#fff', ' stroke-width="2"'),
        hi('M38 46 h4 v130 h-4z', 0.4),
      ].join('')),
      // the aura and the stamp over it
      circ(122, 140, 48, 'url(#aura)', ' stroke-width="0"'),
      g('rotate(-14 122 140)', [
        circ(122, 140, 34, 'none', ` stroke="${c.orange}" stroke-width="4"`), circ(122, 140, 27, 'none', ` stroke="${c.orange}" stroke-width="1.6"`),
        bold(122, 145, 14, 'RENEWED', c.orange, ' textLength="46" lengthAdjust="spacingAndGlyphs"'),
        bold(122, 159, 7, '2022', c.orange),
        bold(122, 129, 6.5, 'PROJECT 03', c.orange, ' textLength="34" lengthAdjust="spacingAndGlyphs"'),
      ].join('')),
      spark(176, 36, 9, c.lemon), spark(24, 170, 6, '#fff'),
    ].join(''),
  },
  {
    // The Gratitude Project (2023, last year): a graduation cap decorated by hand, "thank u" on top
    n: '18', slug: 'gratitude', title: 'Gratitude',
    art: [
      // the skull of the cap under the board
      p('M44 82 V122 Q100 150 156 122 V82 L100 110Z', '#24252e'), fill('M132 96 L156 82 V122 Q144 130 132 134Z', INK, 0.4),
      // the board, painted: lilac, gold glitter, "thank u" across the front
      p('M100 22 L190 66 L100 110 L10 66Z', '#24252e'),
      p('M100 30 L172 66 L100 102 L28 66Z', c.lilac, ' stroke-width="2.4"'),
      fill('M100 30 L172 66 L144 80 Q114 52 100 30Z', '#fff', 0.25),
      ...[[50, 64], [70, 52], [132, 50], [156, 68], [64, 80], [136, 84], [100, 94]].map(([x, y]) => dot(x!, y!, 2, c.gold)),
      `<g transform="translate(100 70) scale(1 .62)">${marker(0, 8, 26, 'thank u', '#fff', ` stroke="${INK}" stroke-width="3" paint-order="stroke"`)}</g>`,
      bold(100, 86, 7, "CLASS OF '23", INK, ' textLength="40" lengthAdjust="spacingAndGlyphs"'),
      // the button at the back corner, the cord over the edge, the tassel and a little halo shroom charm
      circ(100, 38, 4.5, c.gold, ' stroke-width="2"'),
      line('M100 38 Q150 40 180 66', 3, INK), line('M100 38 Q150 40 180 66', 1.6, c.gold),
      line('M180 66 V122', 4, INK), line('M180 66 V122', 2, c.gold),
      p('M174 122 H186 L190 158 H170Z', c.gold, ' stroke-width="2.6"'), line('M175 130 L173 154 M180 130 V156 M185 130 L187 154', 1.2, '#b8860b'),
      shroom(162, 172, 0.36),
      hi('M18 66 L56 48 L60 52 L24 70Z', 0.35),
      spark(30, 30, 9, c.lemon), spark(40, 150, 6, c.pink),
    ].join(''),
  },
  {
    // LOVER TOFU FRUIT (2024): a dandelion clock on a green meadow, half its seeds already blown away
    n: '19', slug: 'the-meadow', title: 'The meadow',
    art: [
      // the stem and the meadow
      line('M96 168 Q90 120 86 74', 8, INK), line('M96 168 Q90 120 86 74', 4, c.green),
      p('M12 166 Q100 126 188 166 Q190 188 170 188 H30 Q10 188 12 166Z', c.green),
      fill('M120 140 Q160 146 188 166 Q190 188 170 188 H150 Q170 160 120 140Z', '#2c7a2a', 0.6),
      ...[[34, 160], [52, 150], [140, 148], [162, 156], [70, 146], [120, 142]].map(([x, y]) => line(`M${x} ${y + 8} q2 -10 -2 -16 M${x + 6} ${y + 8} q0 -8 4 -12`, 2.4, '#2c7a2a')),
      // a daisy and a clover (three leaves, never four)
      ...[0, 72, 144, 216, 288].map((a) => { const x = 150 + Math.cos((a * Math.PI) / 180) * 7, y = 168 + Math.sin((a * Math.PI) / 180) * 7; return ell(x, y, 5, 3.4, '#fff', ` stroke-width="1.6" transform="rotate(${a} ${x} ${y})"`); }),
      circ(150, 168, 3.4, c.gold, ' stroke-width="1.4"'),
      ...[0, 120, 240].map((a) => { const x = 48 + Math.cos(((a - 90) * Math.PI) / 180) * 6, y = 172 + Math.sin(((a - 90) * Math.PI) / 180) * 6; return p(heartD(x, y, 5), c.mint, ` stroke-width="1.4" transform="rotate(${a + 180} ${x} ${y})"`); }),
      // the clock: a soft white puff of seeds, the right side already blown away
      ...(() => {
        const gone = (r: number) => Math.cos(r) > 0.3 && Math.sin(r) < 0.75; // blown away
        const at = Array.from({ length: 32 }, (_, i) => ((i / 32) * 360 * Math.PI) / 180);
        return [
          // the fluff first (soft white tufts), then each seed's stalk over it; where seeds have gone, a bare dot
          ...at.map((r) => (gone(r) ? '' : circ(86 + Math.cos(r) * 36, 66 + Math.sin(r) * 36, 8.5, '#fff', ' stroke-width="0" opacity=".95"'))),
          ...at.map((r) => (gone(r) ? '' : circ(86 + Math.cos(r) * 36, 66 + Math.sin(r) * 36, 8.5, 'none', ' stroke="#c9cbd6" stroke-width="1"'))),
          ...at.map((r) => (gone(r) ? dot(86 + Math.cos(r) * 10, 66 + Math.sin(r) * 10, 1.4, '#a0612e') : seed(86 + Math.cos(r) * 10, 66 + Math.sin(r) * 10, (r * 180) / Math.PI + 90, 1.5, '#a9abb8'))),
        ];
      })(),
      circ(86, 66, 8, c.tan, ' stroke-width="2.4"'), ...[[83, 63], [89, 64], [86, 69]].map(([x, y]) => dot(x!, y!, 1.3, '#a0612e')),
      // the ones flying off to the right
      seed(140, 56, 40, 1.2), seed(160, 30, 60, 1.1), seed(170, 84, 75, 1), seed(124, 24, 25, 0.95), seed(184, 54, 65, 0.85),
      spark(30, 34, 8, c.lemon), spark(184, 120, 6, '#fff'),
    ].join(''),
  },
  {
    // the San Francisco beach (2025), where she decided HALO: a scallop shell with a halo over it, "SF '25" in the sand
    n: '20', slug: 'ocean-decides', title: 'Ocean decides',
    defs: `<linearGradient id="scallop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1e4"/><stop offset=".55" stop-color="#ffc9a8"/><stop offset="1" stop-color="#ff9a78"/></linearGradient>`,
    art: (() => {
      const cx = 100, cy = 148, R = 92, ribs = 9, from = 198, to = 342;
      const pt = (deg: number, r: number) => [cx + Math.cos((deg * Math.PI) / 180) * r, cy + Math.sin((deg * Math.PI) / 180) * r].map((v) => +v.toFixed(1));
      const step = (to - from) / ribs;
      // the fan: one rounded bump per rib along the top edge
      const edge = Array.from({ length: ribs }, (_, k) => {
        const [mx, my] = pt(from + step * (k + 0.5), R + 12);
        const [ex, ey] = pt(from + step * (k + 1), R);
        return `Q${mx} ${my} ${ex} ${ey}`;
      }).join(' ');
      const [sx, sy] = pt(from, R);
      const fan = `M${cx - 12} ${cy} L${sx} ${sy} ${edge} L${cx + 12} ${cy}Z`;
      return [
        // sand, a wave coming in, SF '25 written with a finger
        p('M10 160 Q100 146 190 158 L186 190 H14Z', '#f2d7a6'),
        ...[[30, 182], [58, 176], [144, 180], [170, 174], [118, 186]].map(([x, y]) => dot(x!, y!, 1.6, '#c9a46a')),
        marker(126, 182, 13, "SF '25", '#b98a4a', ' transform="rotate(-4 126 178)"'),
        p('M8 166 Q24 150 44 158 Q34 146 50 140 Q68 150 60 166 Q34 174 8 172Z', c.sky, ' stroke-width="2.6"'),
        hi('M16 160 q14 -6 26 -2 q-12 -2 -26 6z', 0.8),
        // the shell: fan, ribs shaded every other one, the two ears at the hinge
        p(fan, 'url(#scallop)'),
        ...Array.from({ length: ribs }, (_, k) => (k % 2 ? fill(`M${cx} ${cy} L${pt(from + step * k, R).join(' ')} L${pt(from + step * (k + 1), R).join(' ')}Z`, '#e9805e', 0.22) : '')),
        ...Array.from({ length: ribs - 1 }, (_, k) => line(`M${pt(from + step * (k + 1), 18).join(' ')} L${pt(from + step * (k + 1), R - 2).join(' ')}`, 2, '#d77a56')),
        ...[30, 52, 70].map((r) => line(`M${pt(from + 4, r).join(' ')} A${r} ${r} 0 0 1 ${pt(to - 4, r).join(' ')}`, 1.2, '#e9a07e', ' opacity=".7"')),
        p(fan, 'none'),
        p(`M${cx - 12} ${cy} L${cx - 30} ${cy - 4} L${cx - 34} ${cy + 10} L${cx - 12} ${cy + 12}Z`, '#ffc9a8', ' stroke-width="3"'),
        p(`M${cx + 12} ${cy} L${cx + 30} ${cy - 4} L${cx + 34} ${cy + 10} L${cx + 12} ${cy + 12}Z`, '#ffc9a8', ' stroke-width="3"'),
        p(`M${cx - 12} ${cy} L${cx + 12} ${cy} L${cx + 12} ${cy + 12} L${cx - 12} ${cy + 12}Z`, '#ff9a78', ' stroke-width="3"'),
        hi('M40 104 q16 -30 50 -38 q-30 14 -42 42z', 0.7),
        // the halo over it
        ell(100, 24, 34, 8, 'none', ' stroke-width="8"'), ell(100, 24, 34, 8, 'none', ` stroke="${c.orange}" stroke-width="4"`),
        spark(26, 40, 9, c.lemon), spark(172, 18, 6, '#fff'), spark(182, 70, 7, '#fff'),
      ].join('');
    })(),
  },
  {
    // Boiler Room London (2025, as Bassfluff): a deck's jog wheel, the set name on its screen, tape saying LDN, live
    n: '21', slug: 'london-set', title: 'London set',
    defs: `<radialGradient id="platter" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#5a5c68"/><stop offset=".7" stop-color="#2a2b33"/><stop offset="1" stop-color="#15161b"/></radialGradient>`,
    art: [
      rect(20, 20, 160, 162, 12, '#2a2b33'), fill('M158 20 H168 Q180 20 180 32 V170 Q180 182 168 182 H158Z', INK, 0.4),
      hi('M28 30 q0 -4 6 -4 h40 q-38 4 -46 30z', 0.25),
      // the screen with the set on it
      rect(52, 28, 84, 18, 3, c.lcd, ' stroke-width="2.4"'), mono(94, 42, 16, 'BASSFLUFF', '#1f2a0a', ' textLength="72" lengthAdjust="spacingAndGlyphs"'),
      // live: a red light
      circ(156, 37, 6, c.red, ' stroke-width="2.4"'), dot(154, 35, 1.8, '#fff', 0.8), bold(156, 56, 7, 'LIVE', c.red),
      // the jog wheel
      circ(100, 110, 58, '#c9cbd6'), circ(100, 110, 50, 'url(#platter)', ' stroke-width="2.4"'),
      ...Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2;
        return line(`M${(100 + Math.cos(a) * 53).toFixed(1)} ${(110 + Math.sin(a) * 53).toFixed(1)} L${(100 + Math.cos(a) * 57).toFixed(1)} ${(110 + Math.sin(a) * 57).toFixed(1)}`, 1.2, c.steel);
      }),
      circ(100, 110, 36, 'none', ' stroke="#4a4c58" stroke-width="1.4"'), circ(100, 110, 24, 'none', ' stroke="#4a4c58" stroke-width="1.4"'),
      circ(100, 110, 14, c.dark, ' stroke-width="2.4"'), line('M100 110 L100 98', 2.4, c.orange),
      hi('M62 92 q10 -24 36 -30 q-26 12 -30 34z', 0.35),
      // cue and play
      circ(34, 132, 8, c.orange, ' stroke-width="2.4"'), circ(34, 156, 8, '#2a2b33', ` stroke="${c.lcd}" stroke-width="2.6"`), p('M31 151 L38 156 L31 161Z', c.lcd, ' stroke-width="0"'),
      // the pitch fader
      rect(166, 68, 6, 84, 3, INK, ' stroke-width="0"'), rect(160, 98, 18, 10, 2, c.grey, ' stroke-width="2.2"'),
      // tape across the corner
      g('rotate(-28 50 170)', rect(22, 160, 58, 18, 1, 'rgba(255,246,214,.92)', ' stroke-width="1.4"') + marker(51, 175, 14, 'LDN', c.blue)),
      spark(186, 186, 8, c.lemon), spark(14, 20, 6, '#fff'),
    ].join(''),
  },
  {
    // the covers years in Wichita: an acoustic guitar with a capo on, a pick under the strings and stickers on the body
    n: '22', slug: 'covers-years', title: 'Covers years',
    defs: `<radialGradient id="burst" cx="45%" cy="55%" r="60%"><stop offset="0" stop-color="#ffd48a"/><stop offset=".65" stop-color="#ffb347"/><stop offset="1" stop-color="#b8661e"/></radialGradient>`,
    art: g('translate(100 102) rotate(38) scale(.84) translate(-100 -58)', [
      // headstock and neck
      p('M86 -70 Q100 -78 114 -70 L110 -32 H90Z', c.brown),
      ...[-62, -52, -42].map((y) => circ(82, y, 4.5, c.grey, ' stroke-width="2"') + circ(118, y, 4.5, c.grey, ' stroke-width="2"')),
      rect(92, -34, 16, 92, 2, '#7a4a20'),
      ...[-20, -6, 8, 22, 36].map((y) => line(`M92 ${y} H108`, 1.4, c.grey)),
      ...[24, 50].map((y) => dot(100, y - 7, 1.8, '#fff', 0.8)),
      // the capo on the second fret
      rect(86, -16, 28, 8, 3, c.dark, ' stroke-width="2.4"'), rect(112, -18, 8, 12, 2, c.blue, ' stroke-width="2"'),
      // the body
      p('M100 52 C126 52 136 70 132 88 C130 100 144 106 146 132 C148 166 124 186 100 186 C76 186 52 166 54 132 C56 106 70 100 68 88 C64 70 74 52 100 52Z', 'url(#burst)'),
      fill('M118 58 C132 64 136 78 132 90 C130 102 146 108 146 134 C148 164 128 182 108 186 C134 160 138 120 118 58Z', '#8a4a12', 0.35),
      circ(100, 112, 15, '#2a2b33', ' stroke-width="2.6"'), circ(100, 112, 19, 'none', ' stroke-width="1.6"'),
      rect(84, 150, 32, 7, 2, '#5a3214', ' stroke-width="2.2"'),
      ...[95, 98, 101, 104].map((x) => line(`M${x} -34 V152`, 0.9, '#f2f2f2')),
      // a pick tucked under the strings
      p('M108 128 Q118 124 124 130 Q122 140 114 146 Q106 138 108 128Z', c.orange, ' stroke-width="2.2"'),
      // stickers on the body: a little lightning bolt and a KS badge
      p('M70 146 l8 -14 h-6 l6 -12 h8 l-6 10 h6 l-12 16z', c.lemon, ' stroke-width="1.8"'),
      circ(130, 156, 8, c.blue, ' stroke-width="2"'), bold(130, 159.5, 8, 'KS', '#fff'),
      hi('M64 120 q2 -24 18 -34 q-12 14 -14 36z', 0.5),
    ].join('')) + spark(34, 40, 9, c.lemon) + spark(178, 168, 6, '#fff'),
  },
  {
    // the Dorm '21 bunny plush: well loved, one ear sewn back on in a different fabric, the dorm key on a ribbon
    n: '23', slug: 'night-shift-bunny', title: 'Night-shift bunny',
    art: [
      // ears: one up, one patched and flopped
      p('M70 64 Q56 14 70 8 Q86 6 88 58Z', '#d9cfe8'), fill('M72 56 Q64 22 72 16 Q80 18 82 54Z', c.rose, 0.8),
      p('M116 56 Q140 30 170 40 Q176 52 126 70Z', c.pink), line('M124 52 l4 6 M132 46 l4 6 M142 42 l3 6 M152 40 l2 6', 1.6, INK),
      line('M118 58 l-6 -4 M120 62 l-6 -2', 1.6, INK),
      // body, feet and arms
      ell(100, 150, 46, 36, '#d9cfe8'), fill('M120 122 Q146 132 146 152 Q144 178 118 186 Q138 160 120 122Z', '#b8aacd', 0.6),
      ell(70, 180, 16, 9, '#d9cfe8'), ell(130, 180, 16, 9, '#d9cfe8'), ell(70, 181, 8, 4.5, c.rose, ' stroke-width="0"'), ell(130, 181, 8, 4.5, c.rose, ' stroke-width="0"'),
      p('M58 136 Q44 150 54 164 Q62 162 66 148Z', '#d9cfe8'), p('M142 136 Q156 150 146 164 Q138 162 134 148Z', '#d9cfe8'),
      // head and face: one stitched eye, one button eye
      circ(100, 88, 40, '#d9cfe8'), fill('M118 56 Q140 72 138 96 Q134 120 108 128 Q130 100 118 56Z', '#b8aacd', 0.55),
      line('M75 88 q7 6 14 0', 2.8, INK), line('M76 87 l-3 3 M82 91 l0 3.5 M88 87 l3 3', 1.6, INK), // asleep, lashes down
      circ(118, 86, 6.5, c.dark, ' stroke-width="2.2"'), dot(116, 84, 1.2, '#fff'), dot(120, 84, 1.2, '#fff'), dot(116, 88, 1.2, '#fff'), dot(120, 88, 1.2, '#fff'),
      p('M96 98 Q100 95 104 98 Q100 104 96 98Z', c.pink, ' stroke-width="2"'), line('M100 102 q-6 6 -10 2 M100 102 q6 6 10 2', 2),
      ell(74, 104, 6, 3.5, c.rose, ' stroke-width="0" opacity=".8"'), ell(126, 104, 6, 3.5, c.rose, ' stroke-width="0" opacity=".8"'),
      line('M100 128 V178', 1.6, '#8f80a8', ' stroke-dasharray="3 4"'),
      hi('M70 70 q6 -16 22 -20 q-14 8 -18 22z', 0.6),
      // the ribbon and the dorm key
      p('M70 122 Q100 134 130 122 L128 130 Q100 142 72 130Z', c.red, ' stroke-width="2.4"'),
      p('M96 130 l-10 10 l8 2z M104 130 l10 10 l-8 2z', c.red, ' stroke-width="2"'),
      line('M100 134 V146', 1.6), circ(100, 151, 5.5, c.gold, ' stroke-width="2.2"'), circ(100, 151, 2, '#fff', ' stroke-width="1.2"'),
      p('M98 156 V170 h3 v-3 h3 v-3 h-3 v-2 h3 v-3 h-3 v-3z', c.gold, ' stroke-width="1.6"'),
      g('rotate(14 124 160)', rect(112, 152, 24, 14, 2, '#fff', ' stroke-width="1.8"') + bold(124, 163, 9, '2A', c.blue)),
      spark(172, 92, 8, c.lemon), spark(30, 30, 6, '#fff'),
    ].join(''),
  },
  {
    // the secret on the Backstage road cases: the all-access laminate of the HALO tour, holographic, on its lanyard
    n: '24', slug: 'all-access', title: 'All access',
    defs: `<linearGradient id="holo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8f6ff"/><stop offset=".25" stop-color="#ffd6ea"/><stop offset=".5" stop-color="#fff6c2"/><stop offset=".75" stop-color="#c9f2e0"/><stop offset="1" stop-color="#d8ccff"/></linearGradient><pattern id="strap" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#2335f0"/><rect width="6" height="14" fill="#3a4bff"/></pattern>`,
    art: [
      // the lanyard and its clip
      p('M50 -4 L64 -4 L98 44 L88 50Z', 'url(#strap)', ' stroke-width="3"'), p('M150 -4 L136 -4 L102 44 L112 50Z', 'url(#strap)', ' stroke-width="3"'),
      rect(90, 40, 20, 14, 3, c.grey, ' stroke-width="2.4"'), circ(100, 58, 5, 'none', ' stroke-width="3"'),
      // the card, holographic edge, laminated
      rect(44, 58, 112, 130, 9, 'url(#holo)'),
      rect(52, 66, 96, 114, 5, '#fff', ' stroke-width="2"'),
      rect(86, 62, 28, 6, 3, c.dark, ' stroke-width="1.6"'),
      fill('M52 72 Q52 66 58 66 H142 Q148 66 148 72 V88 H52Z', INK),
      bold(100, 83, 13, 'ALL ACCESS', '#fff', ' textLength="80" lengthAdjust="spacingAndGlyphs"'),
      shroom(100, 128, 0.78),
      bold(100, 160, 9, 'SHROOMIES HQ', INK, ' letter-spacing="1"'),
      bold(100, 172, 7, 'HALO TOUR · CREW', c.blue, ' letter-spacing="1"'),
      // the hologram seal
      circ(136, 104, 9, 'url(#holo)', ' stroke-width="1.8"'), spark(136, 104, 5, '#fff', false),
      hi('M50 70 q0 -6 8 -8 h20 q-22 6 -28 30z', 0.7),
      spark(176, 80, 9, c.lemon), spark(24, 150, 7, c.pink),
    ].join(''),
  },
  {
    // her mother's saying, "real gold always shines": a gold nugget throwing light, on a red ribbon
    n: '13', slug: 'real-gold', title: 'Real gold',
    art: [
      // light from the nugget
      ...[-60, -30, 0, 30, 60].map((a) => line(`M${(100 + Math.sin((a * Math.PI) / 180) * 74).toFixed(1)} ${(92 - Math.cos((a * Math.PI) / 180) * 74).toFixed(1)} L${(100 + Math.sin((a * Math.PI) / 180) * 90).toFixed(1)} ${(92 - Math.cos((a * Math.PI) / 180) * 90).toFixed(1)}`, 4, c.gold)),
      // the nugget: faceted, lit from the top left
      p('M40 100 L58 54 L96 36 L140 46 L166 84 L156 128 L118 150 L70 146 L44 128Z', '#f0b43a'),
      fill('M58 54 L96 36 L104 74 L66 88Z', '#ffe08a'), fill('M96 36 L140 46 L126 78 L104 74Z', '#ffd25e'),
      fill('M140 46 L166 84 L136 102 L126 78Z', '#e09a26'), fill('M166 84 L156 128 L132 120 L136 102Z', '#c27c16'),
      fill('M156 128 L118 150 L112 124 L132 120Z', '#a8660e'), fill('M118 150 L70 146 L84 122 L112 124Z', '#c98416'),
      fill('M70 146 L44 128 L60 108 L84 122Z', '#e09a26'), fill('M44 128 L40 100 L66 88 L60 108Z', '#f5c04a'),
      line('M66 88 L104 74 L126 78 L136 102 L132 120 L112 124 L84 122 L60 108Z', 1.6, '#a8660e'),
      p('M40 100 L58 54 L96 36 L140 46 L166 84 L156 128 L118 150 L70 146 L44 128Z', 'none'),
      hi('M64 64 L92 48 L98 66 L72 76Z', 0.75), hi('M108 56 l12 2 l-4 8z', 0.7),
      spark(150, 40, 11, '#fff'), spark(58, 136, 7, '#fff'), spark(110, 98, 6, '#fff', false),
      // the ribbon with the saying
      p('M14 160 L36 154 L36 178 L14 184 L22 170Z', '#b8141c'), p('M186 160 L164 154 L164 178 L186 184 L178 170Z', '#b8141c'),
      p('M30 150 Q100 166 170 150 L170 174 Q100 190 30 174Z', c.red),
      bold(100, 172, 9.5, 'REAL GOLD ALWAYS SHINES', '#fff', ' textLength="120" lengthAdjust="spacingAndGlyphs"'),
    ].join(''),
  },
  {
    // Bassfluff's raves in gyms: a dumbbell with two glow sticks crossed behind it
    n: '14', slug: 'gym-rave', title: 'Gym rave',
    defs: `<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>`,
    art: [
      // glow sticks, their light first
      `<g filter="url(#glow)" opacity=".7">${line('M44 40 L156 160', 16, c.lcd)}${line('M156 40 L44 160', 16, c.pink)}</g>`,
      line('M44 40 L156 160', 12, INK), line('M44 40 L156 160', 7, c.lcd), line('M156 40 L44 160', 12, INK), line('M156 40 L44 160', 7, '#ff6fb5'),
      line('M48 46 L80 80', 2, '#fff', ' opacity=".7"'), line('M152 46 L120 80', 2, '#fff', ' opacity=".7"'),
      // the dumbbell
      rect(56, 92, 88, 16, 4, c.steel), fill('M56 102 H144 V108 H56Z', INK, 0.25),
      ...[66, 74, 82, 118, 126, 134].map((x) => line(`M${x} 93 v14`, 1.2, c.dark)),
      g('rotate(-4 100 100)', rect(84, 90, 32, 20, 3, 'rgba(255,246,214,.95)', ' stroke-width="1.6"') + marker(100, 105, 11, 'rave', c.blue)),
      rect(22, 66, 22, 68, 6, c.dark), rect(40, 76, 16, 48, 4, c.red), rect(144, 76, 16, 48, 4, c.red), rect(156, 66, 22, 68, 6, c.dark),
      hi('M26 72 h4 v56 h-4z', 0.4), hi('M44 80 h3 v40 h-3z', 0.5), hi('M160 72 h4 v56 h-4z', 0.4), hi('M148 80 h3 v40 h-3z', 0.5),
      bold(33, 104, 9, '20', '#fff', ' transform="rotate(-90 33 101)"'), bold(167, 104, 9, '20', '#fff', ' transform="rotate(90 167 101)"'),
      // a drop of sweat and the beat
      p('M100 140 Q92 152 100 158 Q108 152 100 140Z', c.sky, ' stroke-width="2.2"'),
      spark(100, 30, 9, c.lemon), spark(28, 176, 6, '#fff'), spark(174, 178, 6, c.lcd),
    ].join(''),
  },
];
