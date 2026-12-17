// The fan card (14-spec-return-loop, idea 7): the visitor's CD case in their era skin, with every sticker they found
// slapped on the plastic, the days they came and one song of hers. Drawn in the browser (1080×1350), never uploaded.
import { INK, PAPER, chip, fit, grain, image, plain } from './aura-card';

export type FanCard = {
  era: string; // the era skin: it picks the drawn backdrop
  accent: string; // the era skin's --era-accent, its second colour (if any) and the text colour on it
  accent2: string;
  onAccent: string;
  serial: string; // the card's own catalogue number, SHQ-0000
  stickers: { id: string; src: string }[];
  total: number;
  days: number;
  since: string | null; // first visit, already formatted
  song: string | null;
  s: { chip: string; mySong: string; since: string; fanLine: string };
};

export const W = 1080;
export const H = 1350;

/** A steady 0–1 number per sticker, so a card looks the same each time it is made. */
const seeded = (id: string, salt: number) => {
  let h = 2166136261 ^ salt;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) / 2 ** 32;
};

/** The card's catalogue number: the same visitor with the same stickers always gets the same one. */
export const serialFor = (stickers: readonly string[], firstDay: string | null) =>
  `SHQ-${String(Math.floor(seeded(`${firstDay ?? ''}|${[...stickers].sort().join(',')}`, 7) * 10000)).padStart(4, '0')}`;

/** Where each sticker lands: a loose grid that fills the case, each one nudged and tilted a little. */
export function scatter(ids: readonly string[], box: { x: number; y: number; w: number; h: number }) {
  const n = ids.length;
  if (!n) return [];
  const cols = Math.max(1, Math.ceil(Math.sqrt((n * box.w) / box.h)));
  const rows = Math.ceil(n / cols);
  const cell = Math.min(box.w / cols, box.h / rows);
  const size = Math.min(cell * 1.12, 300); // a little overlap, like real stickers
  const left = box.x + (box.w - cols * cell) / 2;
  const top = box.y + (box.h - rows * cell) / 2;
  return ids.map((id, i) => {
    const inRow = i >= (rows - 1) * cols ? n - (rows - 1) * cols : cols; // centre a short last row
    const rowLeft = left + ((cols - inRow) * cell) / 2;
    return {
      id,
      size,
      x: rowLeft + (i % cols) * cell + cell / 2 + (seeded(id, 1) - 0.5) * cell * 0.16,
      y: top + Math.floor(i / cols) * cell + cell / 2 + (seeded(id, 2) - 0.5) * cell * 0.16,
      tilt: (seeded(id, 3) - 0.5) * 24,
    };
  });
}

/** A 4-point sparkle, the sticker sheets' twinkle. */
function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const d = i % 2 ? r * 0.28 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
}

/** The era drawn behind the case, from the same world as its disc print and room (05-art-direction). */
function backdrop(ctx: CanvasRenderingContext2D, era: string, accent2: string, serial: string) {
  const r = (salt: number) => seeded(serial, salt);
  ctx.save();
  if (era === 'halo') {
    // strobe: rings and light rays out of a halo above the badge row
    const [cx, cy] = [W - 150, 150];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + r(1);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 1800, a, a + 0.07);
      ctx.fill();
    }
    ctx.lineWidth = 3;
    for (let rad = 60; rad < 1700; rad += 48) {
      ctx.strokeStyle = `rgba(255,255,255,${Math.max(0.04, 0.22 - rad / 9000)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 7; i++) sparkle(ctx, 560 + r(10 + i) * 440, 30 + r(20 + i) * 200, 8 + r(30 + i) * 16);
  } else if (era === 'projects') {
    // an aura: warm light behind the case and slow rays turning around it
    const [cx, cy] = [W / 2, 600];
    const glow = ctx.createRadialGradient(cx, cy, 60, cx, cy, 760);
    glow.addColorStop(0, 'rgba(255,214,120,0.55)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(18,18,22,0.07)';
    for (let i = 0; i < 36; i += 2) {
      const a = (i / 36) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 1800, a, a + (Math.PI * 2) / 36);
      ctx.fill();
    }
  } else if (era === 'ltf') {
    // the meadow: a sunny sky of dots, rolling hills with grass tufts, plush-pink flowers and daisies on them
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    for (let y = 18; y < 960; y += 34) for (let x = (y / 34) % 2 ? 17 : 0; x < W; x += 34) ctx.fillRect(x, y, 5, 5);
    const sun = ctx.createRadialGradient(W - 170, 120, 20, W - 170, 120, 210);
    sun.addColorStop(0, 'rgba(255,243,107,0.85)');
    sun.addColorStop(0.35, 'rgba(255,243,107,0.35)');
    sun.addColorStop(1, 'rgba(255,243,107,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, 400);
    const crest = (base: number, x: number) => base + Math.sin(x / 170 + base) * 26 + Math.sin(x / 61 + base / 3) * 8;
    for (const [base, colour] of [[900, 'rgba(255,255,255,0.1)'], [1010, 'rgba(18,18,22,0.1)'], [1150, 'rgba(18,18,22,0.08)']] as const) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 10) ctx.lineTo(x, crest(base, x));
      ctx.lineTo(W, H);
      ctx.fill();
      // grass tufts along the crest
      ctx.strokeStyle = 'rgba(18,18,22,0.22)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let x = 14 + r(base) * 40; x < W; x += 46 + r(x + base) * 40) {
        const y = crest(base, x);
        for (const lean of [-7, 0, 7]) {
          ctx.beginPath();
          ctx.moveTo(x, y + 2);
          ctx.quadraticCurveTo(x + lean * 0.3, y - 10, x + lean, y - 16 - Math.abs(lean) * 0.4);
          ctx.stroke();
        }
      }
    }
    const flower = (x: number, y: number, size: number, petals: string) => {
      ctx.fillStyle = petals;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 + size;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * size, y + Math.sin(a) * size, size * 0.72, size * 0.5, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff36b';
      ctx.beginPath();
      ctx.arc(x, y, size * 0.48, 0, Math.PI * 2);
      ctx.fill();
    };
    for (let i = 0; i < 7; i++) flower(640 + r(40 + i) * 360, 50 + r(50 + i) * 170, 10 + r(60 + i) * 9, i % 3 ? accent2 : '#ffffff');
    for (let i = 0; i < 6; i++) {
      const x = 40 + r(100 + i) * (W - 80);
      flower(x, crest(i % 2 ? 1010 : 900, x) - 6, 8 + r(110 + i) * 5, i % 2 ? '#ffffff' : accent2);
    }
  } else if (era === 'first-singles') {
    // her bedroom at night: faint ruled lines like a lyric notebook, fairy lights along the top, a window with the moon
    ctx.strokeStyle = 'rgba(18,18,22,0.09)';
    ctx.lineWidth = 2;
    for (let y = 232; y < H; y += 46) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    // the window: night sky, a crescent moon, stars, the frame and two curtains
    const win = { x: W - 330, y: 34, w: 250, h: 196 };
    ctx.fillStyle = '#2a2870';
    ctx.fillRect(win.x, win.y, win.w, win.h);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 10; i++) sparkle(ctx, win.x + 14 + r(70 + i) * (win.w - 28), win.y + 14 + r(80 + i) * (win.h - 28), 3 + r(90 + i) * 6);
    ctx.save();
    ctx.beginPath();
    ctx.arc(win.x + 186, win.y + 50, 32, 0, Math.PI * 2); // in the top-right pane, clear of the bars
    ctx.fillStyle = '#fff7c8';
    ctx.shadowColor = 'rgba(255,247,200,0.8)';
    ctx.shadowBlur = 24;
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#2a2870'; // the dark bite that makes it a crescent
    ctx.beginPath();
    ctx.arc(win.x + 202, win.y + 38, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeRect(win.x, win.y, win.w, win.h);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(win.x + win.w / 2, win.y);
    ctx.lineTo(win.x + win.w / 2, win.y + win.h);
    ctx.moveTo(win.x, win.y + win.h / 2);
    ctx.lineTo(win.x + win.w, win.y + win.h / 2);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.strokeRect(win.x - 6, win.y - 6, win.w + 12, win.h + 12);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const side of [-1, 1]) {
      const edge = side < 0 ? win.x - 18 : win.x + win.w + 18;
      ctx.beginPath();
      ctx.moveTo(edge, win.y - 16);
      ctx.lineTo(edge - side * 64, win.y - 16);
      ctx.quadraticCurveTo(edge - side * 10, win.y + 90, edge - side * 22, win.y + win.h + 14);
      ctx.lineTo(edge, win.y + win.h + 14);
      ctx.fill();
    }
    // fairy lights: a sagging wire across the top with glowing bulbs
    const sag = (x: number) => 22 + Math.sin((x / W) * Math.PI) * 26;
    ctx.strokeStyle = 'rgba(18,18,22,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 12) ctx.lineTo(x, sag(x));
    ctx.stroke();
    const bulbs = ['#fff36b', '#ff8fc7', '#ffffff', '#c7f26a'];
    for (let i = 0, x = 26; x < W; x += 54, i++) {
      if (x > win.x - 90 && x < win.x + win.w + 90) continue; // the curtains hang there
      const y = sag(x) + 10;
      ctx.save();
      ctx.shadowColor = bulbs[i % 4]!;
      ctx.shadowBlur = 18;
      ctx.fillStyle = bulbs[i % 4]!;
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = INK;
      ctx.fillRect(x - 4, y - 14, 8, 6);
    }
  } else {
    // covers: wheat-field stripes, and the echo of the well in rings of echo blue
    ctx.strokeStyle = 'rgba(18,18,22,0.07)';
    ctx.lineWidth = 10;
    for (let d = -H; d < W + H; d += 30) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + H, H);
      ctx.stroke();
    }
    const [cx, cy] = [W - 170, 135];
    ctx.lineWidth = 6;
    for (let i = 0; i < 7; i++) {
      ctx.strokeStyle = accent2;
      ctx.globalAlpha = 1 - i * 0.13;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 34 + i * 44, 12 + i * 16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** How rich the insert is: more stickers found, more layers of drawing (1: 1–4, 2: 5–11, 3: 12–19, 4: 20+). */
export const tierFor = (found: number) => (found >= 20 ? 4 : found >= 12 ? 3 : found >= 5 ? 2 : 1);

/**
 * The paper insert under the stickers, printed for the era. Every era starts from its own pattern and gains a layer
 * at each tier; tier 4 is a holographic finish with a gold edge, like a special pressing.
 */
function insert(ctx: CanvasRenderingContext2D, era: string, c: { x: number; y: number; w: number; h: number }, accent: string, accent2: string, tier: number, serial: string) {
  const r = (salt: number) => seeded(serial, 200 + salt);
  ctx.save();
  ctx.beginPath();
  ctx.rect(c.x, c.y, c.w, c.h);
  ctx.clip();
  ctx.translate(c.x, c.y);
  const { w, h } = c;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.16; // a wash of the era's colour over the paper
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
  const line = (colour: string, width: number, x1: number, y1: number, x2: number, y2: number) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const glow = (x: number, y: number, radius: number, colour: string, alpha: number) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, colour);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalAlpha = 1;
  };
  const star = (x: number, y: number, size: number, fill: string, edge?: string) => {
    ctx.fillStyle = fill;
    sparkle(ctx, x, y, size);
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  };
  const spots = (n: number, salt: number) => Array.from({ length: n }, (_, i) => [60 + r(salt + i) * (w - 100), 20 + r(salt + 50 + i) * (h - 40)] as const);

  if (era === 'halo') {
    // a disc's grooves, then the halo, then strobe light and flashes
    for (let rad = 40; rad < 520; rad += 8) {
      ctx.globalAlpha = (rad / 8) % 4 ? 0.1 : 0.22;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (tier >= 2) {
      // two stage lights from the top corners, crossing over the stickers
      for (const [x0, toward] of [[0, w * 0.72], [w, w * 0.28]] as const) {
        const beam = ctx.createLinearGradient(x0, 0, toward, h);
        beam.addColorStop(0, 'rgba(255,255,255,0.85)');
        beam.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(x0 + (x0 ? -20 : 20), 0);
        ctx.lineTo(toward - 170, h);
        ctx.lineTo(toward + 170, h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = INK; // the lamp itself
        ctx.beginPath();
        ctx.arc(x0, 0, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (tier >= 3) for (const [x, y] of spots(16, 1)) star(x, y, 10 + r(x) * 14, '#ffffff', accent); // camera flashes
  } else if (era === 'projects') {
    // a college project notebook: graph paper with a red margin and pencil doodles, then sticky notes over the aura,
    // then tape and coffee rings from long nights
    for (let x = 0; x <= w; x += 22) line(x % 110 ? 'rgba(194,56,21,0.16)' : 'rgba(194,56,21,0.34)', x % 110 ? 1 : 2, x, 0, x, h);
    for (let y = 0; y <= h; y += 22) line(y % 110 ? 'rgba(194,56,21,0.16)' : 'rgba(194,56,21,0.34)', y % 110 ? 1 : 2, 0, y, w, y);
    line('rgba(232,56,79,0.6)', 3, 96, 0, 96, h);
    ctx.strokeStyle = 'rgba(60,60,70,0.42)'; // pencil
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    spots(10, 2).forEach(([x, y], i) => {
      ctx.beginPath();
      if (i % 4 === 0) { // an arrow
        ctx.moveTo(x - 40, y + 14);
        ctx.quadraticCurveTo(x, y - 20, x + 40, y);
        ctx.moveTo(x + 26, y - 12);
        ctx.lineTo(x + 40, y);
        ctx.lineTo(x + 24, y + 10);
      } else if (i % 4 === 1) { // a loose circle
        ctx.ellipse(x, y, 34, 24, r(i) - 0.5, 0.2, Math.PI * 2.1);
      } else if (i % 4 === 2) { // a doodled star
        for (let k = 0; k <= 5; k++) {
          const a = (k * 4 * Math.PI) / 5 - Math.PI / 2;
          ctx.lineTo(x + Math.cos(a) * 20, y + Math.sin(a) * 20);
        }
      } else { // a double underline
        for (const dy of [0, 8]) {
          ctx.moveTo(x - 50, y + dy);
          ctx.quadraticCurveTo(x, y + dy + 6, x + 50, y + dy - 2);
        }
      }
      ctx.stroke();
    });
    if (tier >= 2) {
      glow(w * 0.3, h * 0.4, 340, accent, 0.35);
      glow(w * 0.75, h * 0.65, 300, '#ffd34d', 0.4);
      const notes = ['#fff36b', '#ff8fc7', '#9aa6ff', '#c7f26a'];
      for (const [i, [x, y]] of spots(4, 6).entries()) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((r(600 + i) - 0.5) * 0.5);
        ctx.fillStyle = 'rgba(18,18,22,0.18)';
        ctx.fillRect(-52, -46, 110, 104);
        ctx.fillStyle = notes[i]!;
        ctx.fillRect(-56, -52, 110, 104);
        ctx.fillStyle = 'rgba(18,18,22,0.08)';
        ctx.fillRect(-56, -52, 110, 18);
        ctx.strokeStyle = 'rgba(60,60,70,0.35)';
        ctx.lineWidth = 2;
        for (const ly of [0, 18, 36]) {
          ctx.beginPath();
          ctx.moveTo(-40, ly);
          ctx.lineTo(30 - r(ly + i) * 30, ly);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    if (tier >= 3) {
      for (const [x, y] of spots(3, 3)) {
        for (const [rad, width, alpha] of [[58, 7, 0.26], [52, 2, 0.18], [62, 2, 0.12]] as const) {
          ctx.strokeStyle = `rgba(122,72,30,${alpha})`;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0.4 + r(x) * 0.6, Math.PI * 2 - r(y) * 0.5);
          ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      for (const [x, y, a] of [[60, 20, -0.5], [w - 60, 20, 0.5], [60, h - 20, 0.5], [w - 60, h - 20, -0.5]] as const) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.fillRect(-70, -18, 140, 36);
        ctx.restore();
      }
    }
  } else if (era === 'ltf') {
    // a picnic cloth, then strawberries on it, then flowers and grass along the bottom
    ctx.globalAlpha = 0.22;
    for (let x = 0; x < w; x += 72) {
      ctx.fillStyle = accent;
      ctx.fillRect(x, 0, 36, h);
    }
    for (let y = 0; y < h; y += 72) {
      ctx.fillStyle = accent2;
      ctx.fillRect(0, y, w, 36);
    }
    ctx.globalAlpha = 1;
    if (tier >= 2) {
      for (const [x, y] of spots(12, 3)) {
        ctx.fillStyle = '#e8384f';
        ctx.beginPath();
        ctx.moveTo(x - 14, y - 6);
        ctx.quadraticCurveTo(x - 16, y + 14, x, y + 20);
        ctx.quadraticCurveTo(x + 16, y + 14, x + 14, y - 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff36b';
        for (const [dx, dy] of [[-6, 2], [5, 4], [0, 11], [-3, -2], [7, -2]]) ctx.fillRect(x + dx!, y + dy!, 2, 3);
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.ellipse(x - 6, y - 8, 8, 4, -0.4, 0, Math.PI * 2);
        ctx.ellipse(x + 6, y - 8, 8, 4, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (tier >= 3) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 12) ctx.lineTo(x, h - 46 - Math.abs(Math.sin(x / 9)) * 26);
      ctx.lineTo(w, h);
      ctx.fill();
      for (let i = 0; i < 12; i++) {
        const x = 50 + (i / 11) * (w - 100);
        const y = h - 60 - r(300 + i) * 30;
        ctx.fillStyle = i % 2 ? '#ffffff' : accent2;
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fff36b';
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (era === 'first-singles') {
    // bedroom wallpaper, then night falling over it with fairy lights, then glow-in-the-dark stars
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.45;
    for (let y = 30, row = 0; y < h; y += 64, row++) {
      for (let x = row % 2 ? 62 : 30, col = 0; x < w; x += 64, col++) {
        if ((col + row) % 2) sparkle(ctx, x, y, 9);
        else {
          ctx.beginPath();
          ctx.moveTo(x, y + 7);
          ctx.bezierCurveTo(x - 13, y - 2, x - 7, y - 13, x, y - 5);
          ctx.bezierCurveTo(x + 7, y - 13, x + 13, y - 2, x, y + 7);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
    if (tier >= 2) {
      const night = ctx.createLinearGradient(0, 0, 0, h * 0.6);
      night.addColorStop(0, 'rgba(42,40,112,0.4)');
      night.addColorStop(1, 'rgba(42,40,112,0)');
      ctx.fillStyle = night;
      ctx.fillRect(0, 0, w, h);
      const sag = (x: number) => 26 + Math.sin((x / w) * Math.PI) * 30;
      ctx.strokeStyle = 'rgba(18,18,22,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 10) ctx.lineTo(x, sag(x));
      ctx.stroke();
      const bulbs = ['#fff36b', '#ff8fc7', '#ffffff', '#c7f26a'];
      for (let i = 0, x = 30; x < w; x += 58, i++) {
        glow(x, sag(x) + 10, 26, bulbs[i % 4]!, 0.9);
        ctx.fillStyle = bulbs[i % 4]!;
        ctx.beginPath();
        ctx.ellipse(x, sag(x) + 10, 6, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (tier >= 3) for (const [x, y] of spots(12, 4)) star(x, y, 14 + r(y) * 10, '#fff36b', 'rgba(18,18,22,0.35)');
  } else {
    // covers: music paper, then her notes on it, then the echo of the well and wheat in the corners
    for (let top = 40; top + 48 < h; top += 92) for (let i = 0; i < 5; i++) line('rgba(18,18,22,0.2)', 1.5, 60, top + i * 12, w - 30, top + i * 12);
    ctx.globalAlpha = 0.7;
    line(accent2, 3, 60, 0, 60, h); // the margin, in echo blue
    ctx.globalAlpha = 1;
    if (tier >= 2) {
      ctx.fillStyle = 'rgba(18,18,22,0.45)';
      ctx.strokeStyle = 'rgba(18,18,22,0.45)';
      ctx.lineWidth = 2.5;
      for (let top = 40, s = 0; top + 48 < h; top += 92, s++) {
        for (let k = 0; k < 9; k++) {
          const x = 100 + k * ((w - 160) / 9) + r(s * 10 + k) * 30;
          const y = top + Math.round(r(s * 20 + k) * 8) * 6;
          ctx.beginPath();
          ctx.ellipse(x, y, 7, 5, -0.4, 0, Math.PI * 2);
          ctx.fill();
          line('rgba(18,18,22,0.45)', 2.5, x + 6, y, x + 6, y - 34);
        }
      }
    }
    if (tier >= 3) {
      ctx.lineWidth = 5;
      ctx.strokeStyle = accent2;
      for (let i = 0; i < 6; i++) {
        ctx.globalAlpha = 0.5 - i * 0.07;
        ctx.beginPath();
        ctx.ellipse(w / 2, h / 2, 90 + i * 60, 34 + i * 22, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const [x0, side] of [[30, 1], [w - 30, -1]] as const) {
        for (let k = 0; k < 3; k++) {
          const x = x0 + side * k * 22;
          line('#b8872a', 3, x, h, x + side * 30, h - 170 + k * 20);
          ctx.fillStyle = '#d9a83a';
          for (let g = 0; g < 6; g++) {
            const t = 0.55 + g * 0.07;
            ctx.beginPath();
            ctx.ellipse(x + side * 30 * t, h - (170 - k * 20) * t, 5, 10, side * 0.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  }
  if (tier >= 4) {
    // a special pressing: a holographic sheen across the insert and a gold edge
    const foil = ctx.createLinearGradient(0, 0, w, h);
    ['#c8d2ff', '#ffd3ec', '#f4f9d6', '#bfe7ff', '#ffd3ec', '#c8d2ff'].forEach((col, i, all) => foil.addColorStop(i / (all.length - 1), col));
    ctx.globalAlpha = 0.35;
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = foil;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    const holo = ['#c8d2ff', '#ffd3ec', '#bfe7ff', '#f4f9d6'];
    spots(22, 9).forEach(([x, y], i) => star(x, y, 8 + r(500 + i) * 12, holo[i % 4]!, 'rgba(255,255,255,0.9)'));
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#e3a015';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, w - 28, h - 28);
  }
  grain(ctx, w, h, 'rgba(18,18,22,0.07)', 5);
  // depth: the insert darkens a little towards the edges of the case
  const shade = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.65);
  shade.addColorStop(0, 'rgba(18,18,22,0)');
  shade.addColorStop(1, 'rgba(18,18,22,0.16)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
  // the tray ring under the plastic
  ctx.strokeStyle = 'rgba(18,18,22,0.14)';
  ctx.lineWidth = 4;
  for (const rad of [260, 52]) {
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, rad, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Printed-insert details: a frame line with crop marks, and the catalogue number up the edge. */
function printMarks(ctx: CanvasRenderingContext2D, colour: string, serial: string, era: string) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, W - 60, H - 60);
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 3;
  for (const [x, y, dx, dy] of [[14, 14, 1, 1], [W - 14, 14, -1, 1], [14, H - 14, 1, -1], [W - 14, H - 14, -1, -1]] as const) {
    ctx.beginPath();
    ctx.moveTo(x + dx * 26, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * 26);
    ctx.stroke();
  }
  ctx.fillStyle = colour;
  ctx.globalAlpha = 0.8;
  plain(ctx, '30px VT323, monospace');
  ctx.translate(W - 42, H - 100);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${serial} · ${era.toUpperCase()}`, 0, 0);
  ctx.restore();
}

export async function drawFanCard(canvas: HTMLCanvasElement, card: FanCard) {
  await Promise.all(['900 64px Anybody', '32px VT323', '32px "Permanent Marker"', '700 24px "Atkinson Hyperlegible Next"'].map((f) => document.fonts.load(f)));
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // the era's colour, with the site's grain
  ctx.fillStyle = card.accent;
  ctx.fillRect(0, 0, W, H);
  backdrop(ctx, card.era, card.accent2, card.serial);
  grain(ctx, W, H, 'rgba(18,18,22,0.1)');
  printMarks(ctx, card.onAccent, card.serial, card.era);

  // badge and the counter
  const badge = await image('/brand/badge.svg');
  ctx.drawImage(badge, 70, 56, 150, 150);
  chip(ctx, card.s.chip, 250, 100, 44);

  // the case: paper insert behind the plastic, a tray ring, the stickers on top
  const c = { x: 70, y: 260, w: W - 140, h: 690 };
  ctx.fillStyle = INK;
  ctx.fillRect(c.x + 16, c.y + 16, c.w, c.h);
  insert(ctx, card.era, c, card.accent, card.accent2, tierFor(card.stickers.length), card.serial);
  // the hinge of the jewel case down the left side
  ctx.fillStyle = 'rgba(18,18,22,0.07)';
  ctx.fillRect(c.x, c.y, 44, c.h);
  ctx.fillStyle = 'rgba(18,18,22,0.3)';
  ctx.fillRect(c.x + 44, c.y, 3, c.h);
  for (const y of [c.y + 70, c.y + c.h - 100]) ctx.fillRect(c.x + 14, y, 16, 30);
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.strokeRect(c.x + 3, c.y + 3, c.w - 6, c.h - 6);
  const placed = scatter(card.stickers.map((x) => x.id), { x: c.x + 70, y: c.y + 30, w: c.w - 100, h: c.h - 60 });
  const art = await Promise.all(card.stickers.map((x) => image(x.src).catch(() => null)));
  placed.forEach((p, i) => {
    const img = art[i];
    if (!img) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((p.tilt * Math.PI) / 180);
    ctx.shadowColor = 'rgba(18,18,22,0.35)';
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 6;
    ctx.shadowBlur = 6;
    ctx.drawImage(img, -p.size / 2, -p.size / 2, p.size, p.size);
    ctx.restore();
  });

  // their song in big letters (or how long they have been coming)
  ctx.fillStyle = card.onAccent;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  let y = 1040;
  if (card.song) {
    plain(ctx, '44px "Permanent Marker", cursive');
    ctx.fillText(card.s.mySong, 70, y);
    let song = fit(ctx, card.song, W - 140, 2, 110, 48);
    if (song.out.length > 1) song = fit(ctx, card.song, W - 140, 2, 88, 48); // two lines must stay above the fan line
    y += 14;
    for (const line of song.out) {
      y += song.px * 0.9;
      ctx.fillText(line, 70, y, W - 140);
    }
  } else if (card.since) {
    plain(ctx, '52px "Permanent Marker", cursive');
    ctx.fillText(card.s.since, 70, y + 30, W - 140);
  }

  plain(ctx, '22px "Atkinson Hyperlegible Next", sans-serif');
  ctx.fillText(card.s.fanLine, 70, H - 84, W - 140);
  plain(ctx, '700 30px "Atkinson Hyperlegible Next", sans-serif');
  ctx.fillText('shroomieshq.xyz/stickers', 70, H - 46);
}
