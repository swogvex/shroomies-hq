// Paints the echo well (src/components/EchoWell.astro) in the look of the rooms: flat colour × light, thin ink lines.
// Run: node scripts/well.mjs → src/assets/well/{well,well-lit,bucket}*.webp
// Every shape is painted on four layers at once: colour, ink, light and "glow" (how much the lit water reaches it).
// night = colour × light + what shines by itself; well-lit = the same with the water shining, see-through wherever nothing changes.
// Coordinates are the ones of the component's SVG: 400 × 440, from y = -120.
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const paint = () => {
  const K = 4, W = 400, H = 440;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const rr = (a, b) => a + (b - a) * rnd();
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const TAU = Math.PI * 2;
  const INK = '#15111f';

  let A, I, L, G, E, F, all; // colour, ink, light (128 = ×1), glow mask, emission, emission of the lit water
  const layer = () => {
    const c = new OffscreenCanvas(W * K, H * K).getContext('2d', { willReadFrequently: true });
    c.scale(K, K);
    c.translate(0, 120);
    c.lineJoin = c.lineCap = 'round';
    return c;
  };
  const fresh = () => { [A, I, L, G, E, F] = all = Array.from({ length: 6 }, layer); };
  const P = (d) => new Path2D(d);
  const ell = (x, y, rx, ry) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, 0, 0, TAU); return p; };
  const lin = (x0, y0, x1, y1, ...s) => { const g = A.createLinearGradient(x0, y0, x1, y1); s.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const rad = (x, y, r, ...s) => { const g = A.createRadialGradient(x, y, 0, x, y, r); s.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const NIGHT = 'rgb(66,62,122)'; // the light of the night: dim, violet blue
  const part = (p, col, { ink = 1.5, light = NIGHT, glow = 0, line = INK } = {}) => {
    A.fillStyle = col; A.fill(p);
    for (const c of [I, E, F]) { c.globalCompositeOperation = 'destination-out'; c.fill(p); c.globalCompositeOperation = 'source-over'; }
    L.fillStyle = light; L.fill(p);
    G.fillStyle = `rgb(${glow * 255},${glow * 255},${glow * 255})`; G.fill(p);
    if (ink) { I.strokeStyle = line; I.lineWidth = ink; I.stroke(p); }
  };
  const inside = (p, fn) => { for (const c of all) { c.save(); c.clip(p); } fn(); for (const c of all) c.restore(); };
  // light and shade painted on a shape: mode multiply darkens, lighter adds light
  const lit = (p, style, mode = 'lighter', blur = 0, to = L) => { to.save(); to.globalCompositeOperation = mode; if (blur) to.filter = `blur(${blur * K}px)`; to.fillStyle = style; to.fill(p); to.restore(); };
  const line = (c, p, style, w, blur = 0, mode = 'source-over') => { c.save(); c.globalCompositeOperation = mode; if (blur) c.filter = `blur(${blur * K}px)`; c.strokeStyle = style; c.lineWidth = w; c.stroke(p); c.restore(); };

  // ---- pieces used more than once ----
  const grass = (x, y, h, n, cols) => {
    for (let i = 0; i < n; i++) {
      const bx = x + rr(-h * 0.7, h * 0.7), lean = rr(-0.55, 0.55) * h, hh = h * rr(0.55, 1.1), w = rr(0.9, 1.6);
      part(P(`M${bx - w} ${y}Q${bx - w * 0.4 + lean * 0.3} ${y - hh * 0.6} ${bx + lean} ${y - hh}Q${bx + w + lean * 0.4} ${y - hh * 0.5} ${bx + w} ${y}Z`), pick(cols), { ink: 0.55, line: 'rgba(10,20,30,.75)' });
    }
  };
  const shroom = (x, y, s, tilt = 0) => {
    const t = (d) => { const q = new Path2D(); q.addPath(P(d), new DOMMatrix().translate(x, y).rotate(tilt).scale(s)); return q; };
    const stem = t('M-3.4 0Q-2.4 -6 -3 -11H3Q2.4 -6 3.8 0Q0 2 -3.4 0Z'), cap = t('M-10 -9.5C-10 -17 -5 -21 0 -21S10 -17 10 -9.5Q5 -7 0 -7T-10 -9.5Z');
    part(stem, '#fff1dc', { ink: 1.1, glow: 0.2 });
    lit(stem, lin(x - 3 * s, 0, x + 4 * s, 0, [0, 'rgb(150,150,150)'], [1, '#fff']), 'multiply');
    part(cap, '#f23a22', { ink: 1.2, glow: 0.2 });
    inside(cap, () => {
      for (const [dx, dy, r] of [[-4.6, -13.4, 2.1], [1.6, -17, 1.9], [5.6, -12, 1.8], [0, -11, 1.3]]) { A.fillStyle = '#fff6ea'; A.fill(t(`M${dx - r} ${dy}a${r} ${r * 0.85} 0 1 0 ${2 * r} 0a${r} ${r * 0.85} 0 1 0 ${-2 * r} 0Z`)); }
      lit(cap, rad(x + 4 * s, y - 18 * s, 15 * s, [0, 'rgb(110,110,140)'], [1, '#000']));
      lit(cap, lin(0, y - 14 * s, 0, y - 7 * s, [0, '#fff'], [1, 'rgb(130,110,150)']), 'multiply');
    });
  };
  const leaf = (x, y, s, a) => {
    const q = new Path2D(); q.addPath(P('M0 0C-5 -1 -6 -6 -3 -8C-2 -10 -1 -12 0 -13C1 -12 2 -10 3 -8C6 -6 5 -1 0 0Z'), new DOMMatrix().translate(x, y).rotate(a).scale(s));
    part(q, pick(['#2f8f4e', '#3aa257', '#257a45', '#46b065']), { ink: 0.8, glow: 0.35 });
    const v = new Path2D(); v.addPath(P('M0 -1V-10'), new DOMMatrix().translate(x, y).rotate(a).scale(s)); line(A, v, 'rgba(190,240,170,.5)', 0.5);
    lit(q, rad(x + 2, y - 8 * s, 9 * s, [0, 'rgb(46,50,70)'], [1, '#000']));
  };
  const wood = (p, box, col, glow, vertical = true) => {
    part(p, col, { glow });
    inside(p, () => {
      const [x, y, w, h] = box;
      for (let i = 0; i < (vertical ? w : h) * 0.9; i++) {
        const o = rr(0, vertical ? w : h), k = rr(-1, 1), a = rr(0, 0.6) * (vertical ? h : w), b = rr(0.65, 1) * (vertical ? h : w);
        line(A, vertical ? P(`M${x + o} ${y + a}q${k} ${(b - a) / 2} 0 ${b - a}`) : P(`M${x + a} ${y + o}q${(b - a) / 2} ${k} ${b - a} 0`), `rgba(${rnd() > 0.35 ? '70,28,14' : '255,205,150'},${rr(0.14, 0.4)})`, rr(0.4, 0.9));
      }
    });
  };

  // ================= the night =================
  const scene = () => {
    const sky = P(`M0 -120H400V320H0Z`);
    E.fillStyle = lin(0, -120, 0, 250, [0, '#080a2b'], [0.4, '#171852'], [0.72, '#33297c'], [0.9, '#5b3c96'], [1, '#8a559f']);
    E.fill(sky);
    // veils of cloud, soft and wide
    for (let i = 0; i < 26; i++) lit(ell(rr(-20, 420), rr(60, 205), rr(40, 95), rr(3, 9)), `rgba(${pick(['120,84,190', '80,80,190', '190,110,180'])},${rr(0.07, 0.17)})`, 'lighter', 6, E);
    for (let i = 0; i < 150; i++) { const y = rr(-120, 190); E.fillStyle = `rgba(${pick(['255,255,255', '200,215,255', '255,236,200'])},${rr(0.15, 0.75) * (1 - (y + 120) / 420)})`; E.fill(ell(rr(0, 400), y, ...Array(2).fill(rr(0.25, 0.75)))); }
    // the moon: a crescent with its dark side just visible
    for (const c of all) { c.save(); c.translate(-28, -5); } // close to the roof, so narrow crops keep it whole
    const moon = ell(350, 38, 24, 24);
    lit(ell(350, 38, 44, 44), 'rgba(150,140,255,.17)', 'lighter', 14, E);
    E.fillStyle = '#241f63'; E.fill(moon);
    E.save(); E.clip(moon);
    const cres = P('M350 14A24 24 0 0 1 350 62A31 31 0 0 0 350 14Z');
    E.fillStyle = lin(350, 0, 376, 0, [0, '#ffe9b8'], [1, '#fffbe9']); E.fill(cres);
    for (const [x, y, r] of [[368, 30, 2.6], [366, 46, 1.9], [370.5, 39, 1.3]]) { E.fillStyle = 'rgba(214,170,110,.45)'; E.fill(ell(x, y, r, r)); }
    E.restore();
    line(I, moon, 'rgba(12,10,40,.85)', 1.2);
    for (const c of all) c.restore();

    // far hills, and an old hill town with a few lights on
    const town = [[18, 199, 13, 15], [29, 195, 9, 25], [38, 196, 15, 14], [52, 194, 11, 21], [62, 195, 16, 13], [77, 196, 7, 33], [84, 198, 14, 14]];
    for (const [x, y, w, h] of town) {
      const tower = h > 24;
      const b = P(`M${x} ${y + 9}V${y - h}${tower ? `h${w}` : `l${w / 2} -5l${w / 2} 5`}V${y + 9}Z`);
      part(b, pick(['#9b8fc4', '#8b80bb', '#a797c2']), { ink: 0.8, light: lin(x, 0, x + w, 0, [0, 'rgb(60,56,120)'], [1, 'rgb(98,92,160)']), line: 'rgba(20,16,60,.85)' });
      if (tower) part(P(`M${x - 1.2} ${y - h}h${w + 2.4}l${-w / 2 - 1.2} -7Z`), '#a4507a', { ink: 0.8, line: 'rgba(20,16,60,.85)' });
      for (let j = 0; j < 2; j++) if (rnd() > 0.25) { const wx = x + rr(2, w - 4), wy = y - h + rr(4, 10); E.fillStyle = '#ffc861'; E.fillRect(wx, wy, 1.7, 2.6); lit(ell(wx + 0.8, wy + 1.3, 4, 4), 'rgba(255,170,60,.35)', 'lighter', 2, E); }
    }
    // cypresses
    const cyp = (x, y, h) => { const p = P(`M${x - h * 0.1} ${y}Q${x - h * 0.17} ${y - h * 0.45} ${x} ${y - h}Q${x + h * 0.17} ${y - h * 0.45} ${x + h * 0.1} ${y}Z`); part(p, '#2c6a5c', { ink: 0.9, light: lin(x - h * 0.13, 0, x + h * 0.13, 0, [0, 'rgb(50,48,104)'], [1, 'rgb(110,112,170)']), line: 'rgba(14,16,46,.9)' }); };
    for (const [x, y, h] of [[108, 204, 30], [118, 204, 22], [9, 212, 26], [300, 202, 24], [310, 200, 34], [322, 200, 27], [388, 206, 36]]) cyp(x, y, h);

    const far = P('M-6 210Q40 190 88 194Q120 180 160 196T250 204T330 188T406 200V326H-6Z');
    part(far, '#5a5fae', { ink: 1, light: 'rgb(74,70,140)', line: 'rgba(20,16,60,.8)' });

    // the meadow
    const mid = P('M-6 240Q70 216 150 230T290 222T406 230V326H-6Z');
    part(mid, '#3f8f5a', { ink: 1.2, light: lin(0, 215, 0, 262, [0, 'rgb(86,92,150)'], [1, 'rgb(52,52,104)']) });
    for (let i = 0; i < 420; i++) { const x = rr(0, 400), y = rr(232, 266); line(A, P(`M${x} ${y}l${rr(-1, 1)} ${-rr(1.5, 3.5)}`), `rgba(${pick(['120,200,110', '24,84,70'])},${rr(0.3, 0.7)})`, 0.6); }
    const front = P('M-6 264Q90 250 200 258T406 254V326H-6Z');
    part(front, '#4ba452', { ink: 1.2, light: lin(0, 252, 0, 320, [0, 'rgb(84,88,146)'], [1, 'rgb(48,46,96)']) });
    inside(front, () => {
      for (let i = 0; i < 1500; i++) { const x = rr(0, 400), y = rr(254, 322), s = (y - 240) / 40; line(A, P(`M${x} ${y}q${rr(-1, 1)} ${-1.6 * s} ${rr(-1.4, 1.4)} ${-rr(2, 4) * s}`), `rgba(${pick(['142,214,98', '30,104,66', '96,186,84'])},${rr(0.35, 0.8)})`, rr(0.5, 0.95)); }
    });
    // stepping stones towards the viewer
    for (const [x, y, w] of [[150, 303, 17], [116, 316, 21], [182, 317, 13]]) {
      const p = P(`M${x - w} ${y}C${x - w} ${y - w * 0.33} ${x - w * 0.3} ${y - w * 0.36} ${x + w * 0.2} ${y - w * 0.32}S${x + w} ${y - w * 0.1} ${x + w * 0.9} ${y + w * 0.1}S${x - w} ${y + w * 0.4} ${x - w} ${y}Z`);
      lit(ell(x + 2, y + 3, w * 1.05, w * 0.35), 'rgb(110,110,140)', 'multiply', 1.5);
      part(p, '#aea6cc', { ink: 1.1 }); lit(p, rad(x + w * 0.4, y - w * 0.3, w * 1.2, [0, 'rgb(44,42,70)'], [1, '#000']));
    }
    // the well's shadow, away from the moon, and where it meets the grass
    lit(ell(184, 288, 124, 22), 'rgb(168,162,196)', 'multiply', 7);
    lit(ell(199, 281, 97, 14), 'rgb(120,114,156)', 'multiply', 4);
  };

  // ================= the well =================
  const C = 200, TOP = 196, RX = 90, RY = 26, HH = 64; // the component's ripples and splash use the same mouth
  const at = (deg, d, rx = RX, ry = RY) => [C + rx * Math.sin((deg * Math.PI) / 180), TOP + d + ry * Math.cos((deg * Math.PI) / 180)];
  const stoneCols = ['#c3bcdb', '#b3abd0', '#d2cbe2', '#a79fc6', '#cbbdc9', '#b9b6d9', '#d8cfd9'];
  const well = () => {
    const barrel = P(`M${C - RX} ${TOP}V${TOP + HH}A${RX} ${RY} 0 0 0 ${C + RX} ${TOP + HH}V${TOP}A${RX} ${RY} 0 0 1 ${C - RX} ${TOP}Z`);
    part(barrel, '#5d557f', { ink: 0, glow: 0 });
    inside(barrel, () => {
      const rows = [[8, 21], [21, 36], [36, 50], [50, 65]];
      rows.forEach(([d0, d1], k) => {
        let a = -96 + (k % 2) * 9;
        while (a < 94) {
          const b = a + rr(15, 27), g = 0.9, j = () => rr(-0.7, 0.7);
          const pts = [];
          for (let i = 0; i <= 5; i++) { const [x, y] = at(a + g + ((b - a - 2 * g) * i) / 5, d0 + 0.8); pts.push([x, y + j() * 0.7]); }
          for (let i = 5; i >= 0; i--) { const [x, y] = at(a + g + ((b - a - 2 * g) * i) / 5, d1 - 0.8); pts.push([x, y + j() * 0.7]); }
          const p = new Path2D(), n = pts.length, mid = (u, v) => [(u[0] * 0.7 + v[0] * 0.3), (u[1] * 0.7 + v[1] * 0.3)];
          pts.forEach((q, i) => { const nx = pts[(i + 1) % n], m0 = mid(q, pts[(i + n - 1) % n]), m1 = mid(q, nx); if (!i) p.moveTo(...m0); else p.lineTo(...m0); p.quadraticCurveTo(...q, ...m1); });
          p.closePath();
          part(p, pick(stoneCols), { ink: 0.85, line: 'rgba(24,16,48,.9)' });
          inside(p, () => {
            for (let i = 0; i < 9; i++) { const q = pts[Math.floor(rnd() * n)]; A.fillStyle = `rgba(${pick(['70,60,110', '255,250,255'])},${rr(0.12, 0.3)})`; A.fill(ell(q[0] + rr(-6, 6), q[1] + rr(-7, 7), rr(0.4, 1.3), rr(0.3, 0.8))); }
            const [, y0] = pts[2], [, y1] = pts[9];
            lit(p, lin(0, y0 - 1, 0, y1 + 1, [0, '#fff'], [0.55, 'rgb(225,222,235)'], [1, 'rgb(150,140,185)']), 'multiply');
            line(L, P(`M${pts[0][0]} ${pts[0][1] + 1}L${pts[5][0]} ${pts[5][1] + 1}`), 'rgba(70,70,110,.55)', 1.3, 0.5, 'lighter');
          });
          if (rnd() > 0.86) { const q = pts[8]; line(I, P(`M${q[0]} ${q[1]}l${rr(-2, 2)} -4l${rr(-3, 3)} -3`), 'rgba(24,16,48,.6)', 0.6); }
          a = b;
        }
      });
      // round: dark in the middle-left, moonlight on the right shoulder; contact shade at the foot and under the rim
      lit(barrel, lin(C - RX, 0, C + RX, 0, [0, 'rgb(110,104,150)'], [0.22, 'rgb(205,200,225)'], [0.5, 'rgb(190,184,215)'], [0.78, '#fff'], [0.93, 'rgb(236,232,250)'], [1, 'rgb(140,134,180)']), 'multiply');
      lit(barrel, lin(C + 10, 0, C + RX, 0, [0, '#000'], [0.6, 'rgb(52,54,82)'], [1, 'rgb(10,10,24)']));
      line(L, P(`M${C - RX} ${TOP + 7}A${RX} ${RY} 0 0 0 ${C + RX} ${TOP + 7}`), 'rgba(18,14,50,.75)', 7, 2.4);
      line(L, P(`M${C - RX} ${TOP + HH}A${RX} ${RY} 0 0 0 ${C + RX} ${TOP + HH}`), 'rgba(16,14,44,.7)', 9, 3.5);
      // moss creeping up
      for (let i = 0; i < 260; i++) { const a = rr(-88, 88), up = rnd() ** 2.4 * 20 * (0.6 + 0.6 * Math.sin(a / 13)); const [x, y] = at(a, HH - Math.max(0, up)); A.fillStyle = pick(['#4b9a55', '#5fae5c', '#3b8450']); A.globalAlpha = 0.85; A.fill(ell(x, y, rr(0.7, 2), rr(0.6, 1.3))); A.globalAlpha = 1; }
    });
    line(I, P(`M${C - RX} ${TOP}V${TOP + HH}A${RX} ${RY} 0 0 0 ${C + RX} ${TOP + HH}V${TOP}`), INK, 1.9);

    // the rim: thick slabs, a mouth, the inner wall and the water
    const ox = 97, oy = 29, ix = 76, iy = 21, th = 9;
    const side = P(`M${C - ox} ${TOP}V${TOP + th}A${ox} ${oy} 0 0 0 ${C + ox} ${TOP + th}V${TOP}Z`);
    part(side, '#c4bcdc', { ink: 1.6 });
    const cuts = []; for (let a = -97; a < 260; a += rr(19, 25)) cuts.push(a);
    inside(side, () => {
      lit(side, lin(C - ox, 0, C + ox, 0, [0, 'rgb(120,114,160)'], [0.3, 'rgb(205,200,225)'], [0.8, '#fff'], [1, 'rgb(160,152,196)']), 'multiply');
      lit(side, lin(C + 10, 0, C + ox, 0, [0, '#000'], [0.7, 'rgb(48,50,80)'], [1, 'rgb(12,12,26)']));
      for (const a of cuts) { const [x, y] = at(a, 0, ox, oy); if (Math.cos((a * Math.PI) / 180) > -0.05) line(I, P(`M${x} ${y}v${th}`), 'rgba(24,16,48,.9)', 1); }
    });
    const top = ell(C, TOP, ox, oy);
    part(top, '#d9d2ea', { ink: 1.5, light: 'rgb(78,75,134)', glow: 0.5 });
    inside(top, () => {
      cuts.forEach((a, i) => {
        const b = cuts[i + 1] ?? cuts[0] + 360, slab = new Path2D();
        for (let k = 0; k <= 6; k++) slab.lineTo(...at(a + ((b - a) * k) / 6, 0, ox, oy));
        slab.lineTo(C, TOP); slab.closePath();
        A.fillStyle = pick(['rgba(255,250,255,.22)', 'rgba(120,108,170,.22)', 'rgba(230,200,205,.25)', 'rgba(255,255,255,0)']); A.fill(slab);
        line(I, P(`M${at(a, 0, ox, oy).join(' ')}L${at(a, 0, ix, iy).join(' ')}`), 'rgba(24,16,48,.85)', 1);
      });
      for (let i = 0; i < 240; i++) { A.fillStyle = `rgba(${pick(['80,70,120', '255,255,255'])},${rr(0.1, 0.3)})`; A.fill(ell(...at(rr(0, 360), 0, rr(76, 97), rr(21, 29)), rr(0.4, 1.2), rr(0.3, 0.7))); }
      lit(top, rad(268, 188, 80, [0, 'rgb(40,42,62)'], [1, '#000']));
    });
    const mouth = ell(C, TOP + 1.5, ix, iy);
    part(mouth, '#8d84b4', { ink: 1.5, glow: 1, light: lin(0, TOP - 20, 0, TOP + 12, [0, 'rgb(62,58,112)'], [1, 'rgb(22,20,52)']) });
    inside(mouth, () => {
      for (let k = 0; k < 3; k++) {
        line(I, P(`M${C - ix} ${TOP + 7 + k * 7}A${ix} ${iy} 0 0 1 ${C + ix} ${TOP + 7 + k * 7}`), 'rgba(16,10,40,.75)', 0.9);
        for (let a = 98 + (k % 2) * 11; a < 264; a += 22) { const [x, y] = at(a, 0 + k * 7, ix, iy); line(I, P(`M${x} ${y}v7`), 'rgba(16,10,40,.7)', 0.9); }
      }
      const water = ell(C, TOP + 13, 72, 16);
      part(water, '#2f62b8', { ink: 1.2, glow: 0.4, light: lin(0, TOP - 4, 0, TOP + 26, [0, 'rgb(52,58,120)'], [1, 'rgb(96,110,190)']) });
      inside(water, () => {
        for (let i = 0; i < 16; i++) { const x = rr(140, 260), y = rr(TOP + 1, TOP + 18), w = rr(5, 16); line(E, P(`M${x - w} ${y}q${w} ${rr(-1.4, 1.4)} ${2 * w} 0`), `rgba(150,190,255,${rr(0.12, 0.4)})`, rr(0.6, 1.1)); }
        lit(ell(228, TOP + 9, 6, 2.2), 'rgba(255,246,214,.75)', 'lighter', 0.7, E); // the moon, down there
        F.fillStyle = rad(C, TOP + 13, 76, [0, '#ffe46a'], [0.4, '#ffc02e'], [0.75, '#e8742a'], [1, '#8a4fd0']); F.save(); F.setTransform(K, 0, 0, K * 0.24, 0, (120 + (TOP + 13) * 0.76) * K); F.fill(ell(C, TOP + 13, 90, 90)); F.restore();
        for (let i = 0; i < 10; i++) { const x = rr(145, 255), y = rr(TOP + 2, TOP + 18), w = rr(5, 14); line(F, P(`M${x - w} ${y}q${w} ${rr(-1.4, 1.4)} ${2 * w} 0`), 'rgba(255,252,214,.85)', 0.9); }
      });
    });
  };

  // ================= posts, winch, lantern, roof =================
  const frame = () => {
    for (const x of [111, 274]) {
      const p = P(`M${x} 92h15v107q-7.5 3.5 -15 0Z`);
      wood(p, [x, 92, 15, 110], '#b9683a', 0.5);
      lit(p, lin(x, 0, x + 15, 0, [0, 'rgb(170,160,190)'], [0.6, '#fff'], [1, x > 200 ? '#fff' : 'rgb(170,160,190)']), 'multiply');
      lit(p, lin(x + 8, 0, x + 15, 0, [0, '#000'], [1, 'rgb(44,44,72)']));
      lit(p, lin(0, 100, 0, 128, [0, 'rgb(96,90,130)'], [1, '#fff']), 'multiply');
      const foot = P(`M${x - 4} 192h23v9q-11.5 5 -23 0Z`);
      wood(foot, [x - 4, 192, 23, 12], '#8f4c2c', 0.4, false);
      for (const dx of [0, 15]) part(ell(x + dx, 198, 1.2, 1.2), '#cfd2e4', { ink: 0.6 });
    }
    // axle, drum with its rope wound on, crank
    const metal = (p, y) => { part(p, '#8f96b6', { ink: 1.2, glow: 0.8 }); lit(p, lin(0, y - 2.5, 0, y + 2.5, [0, 'rgb(90,90,130)'], [1, '#000'])); };
    metal(P('M126 125.5h148v5h-148Z'), 128);
    metal(P('M289 125.5h16.5q2 0 2 2v15h-5v-12h-13.5Z'), 128);
    const grip = P('M301 141h15q2.5 0 2.5 3.2t-2.5 3.2h-15q-2.5 0 -2.5 -3.2t2.5 -3.2Z');
    wood(grip, [299, 141, 20, 7], '#c7743f', 0.1, false);
    const drum = P('M168 117q-3 11 0 22h64q3 -11 0 -22Z');
    wood(drum, [166, 117, 68, 22], '#c98149', 0.9, false);
    inside(drum, () => lit(drum, lin(0, 117, 0, 139, [0, 'rgb(140,130,165)'], [0.35, '#fff'], [1, 'rgb(110,100,150)']), 'multiply'));
    for (let x = 178; x <= 220; x += 3.5) { const p = P(`M${x} 115.5q-2.2 12.5 0 25q1.75 1.3 3.5 0q-2.2 -12.5 0 -25q-1.75 -1.3 -3.5 0Z`); part(p, pick(['#e9c98c', '#dfba79', '#f0d59e']), { ink: 0.7, glow: 0.9 }); lit(p, lin(0, 115, 0, 141, [0, 'rgb(150,140,170)'], [0.35, '#fff'], [1, 'rgb(110,100,150)']), 'multiply'); }

    // the hip roof: the underside, the slopes tile by tile from the eave up, the ridge
    const sx = (y, s) => { const k = (y - 38) / 62; return s < 0 ? 146 - 78 * k - 3 * Math.sin(k * 3.14) : 254 + 78 * k + 3 * Math.sin(k * 3.14); };
    const under = P('M74 98H326L306 111H94Z');
    part(under, '#6d3524', { ink: 1.5, glow: 1, light: 'rgb(30,26,62)' });
    for (let x = 104; x < 300; x += 14) line(I, P(`M${x} 99l${(200 - x) * 0.07} 12`), 'rgba(16,8,24,.8)', 1);
    const fascia = P('M70 97.5Q200 101 330 97.5V104Q200 107.5 70 104Z');
    const N = 14, ys = [38, 49, 60, 71, 82, 92, 101];
    for (let r = ys.length - 2; r >= 0; r--) {
      const y0 = ys[r] - 2, y1 = ys[r + 1];
      for (let i = -1; i <= N; i++) {
        const f = (i + (r % 2) / 2) / N, g = f + 1 / N;
        if (g <= 0.012 || f >= 0.988) continue;
        const X = (y, u) => sx(y, -1) + (sx(y, 1) - sx(y, -1)) * Math.min(1, Math.max(0, u));
        const [a, b, c, d] = [X(y0, f), X(y0, g), X(y1, g), X(y1, f)], h = rr(-0.5, 0.8), w = c - d;
        const p = P(`M${a} ${y0}L${b} ${y0}L${c} ${y1 - 2.5}C${c - w * 0.05} ${y1 + 2.2 + h} ${d + w * 0.05} ${y1 + 2.2 + h} ${d} ${y1 - 2.5}Z`);
        part(p, pick(['#ee4a2c', '#e23f27', '#f65c39', '#d2371f', '#ee4a2c', '#c9341f']), { ink: 0.95, light: 'rgb(84,76,132)', line: 'rgba(40,8,24,.95)' });
        lit(p, lin(0, y0, 0, y1 + 1, [0, 'rgb(120,108,150)'], [0.45, 'rgb(225,220,235)'], [1, '#fff']), 'multiply');
        lit(p, lin(d, 0, c, 0, [0, '#000'], [0.72, `rgb(${26 + f * 40},${26 + f * 36},${40 + f * 44})`], [1, '#000']));
        if (rnd() > 0.8) { A.fillStyle = 'rgba(255,190,150,.35)'; A.fill(ell((c + d) / 2 + rr(-3, 3), y1 - 3, rr(1, 2.2), 0.8)); }
      }
    }
    for (const s of [-1, 1]) { // the hips, a line of round tiles down each corner
      for (let k = 6; k >= 0; k--) { const y = 40 + k * 9.2, x = sx(y, s), p = new Path2D(); p.addPath(P('M-4.2 -6Q0 -8 4.2 -6L4.8 5Q0 8 -4.8 5Z'), new DOMMatrix().translate(x, y + 1).rotate(s * -50)); part(p, pick(['#d83a22', '#e8492d']), { ink: 1.1, light: s > 0 ? 'rgb(120,116,176)' : 'rgb(60,54,108)', line: 'rgba(40,8,24,.95)' }); }
    }
    for (let x = 142; x < 256; x += 12.6) { const p = P(`M${x} 41Q${x - 1} 31 ${x + 6} 31H${x + 11}Q${x + 14.5} 31 ${x + 13.6} 41Z`); part(p, pick(['#e8492d', '#f25936', '#d83a22']), { ink: 1.1, light: lin(0, 30, 0, 42, [0, 'rgb(150,148,206)'], [1, 'rgb(70,64,120)']), line: 'rgba(40,8,24,.95)' }); }
    wood(fascia, [70, 97, 260, 10], '#a8582f', 0.25, false);
    lit(fascia, lin(70, 0, 330, 0, [0, 'rgb(150,140,180)'], [1, '#fff']), 'multiply');
    // moss and a few fallen leaves on the tiles
    for (let i = 0; i < 46; i++) { const y = pick(ys.slice(2)), x = rr(sx(y, -1) + 4, sx(y, -1) + 70); A.fillStyle = pick(['#4d9a52', '#66ae58']); A.globalAlpha = 0.75; A.fill(ell(x, y + rr(-1, 2), rr(0.8, 2.6), rr(0.6, 1.2))); A.globalAlpha = 1; }

    // ivy round the right post, up to the eave
    const vine = (t) => [282 + Math.sin(t * 9) * 9, 200 - t * 92];
    for (let i = 0; i < 46; i++) { const t = i / 46, [x, y] = vine(t); if (Math.cos(t * 9) > -0.75 || rnd() > 0.5) leaf(x + rr(-3, 3), y + rr(-3, 3), rr(0.55, 0.95), rr(-150, 150)); }
    for (let i = 0; i < 22; i++) leaf(rr(262, 326), 106 + rnd() ** 2 * 16, rr(0.5, 0.85), rr(120, 240));

    // the lantern on the left post
    line(I, P('M111 122H93V127'), INK, 3.6); line(I, P('M111 122H93V127'), '#59608a', 1.5);
    const glass = P('M86 134h14l1.5 18h-17Z');
    part(glass, '#ffb84a', { ink: 1.4 });
    E.fillStyle = rad(93, 144, 13, [0, '#fffbe0'], [0.35, '#ffd873'], [1, '#e8862e']); E.fill(glass);
    line(I, P('M93 134v18'), INK, 0.9);
    part(P('M83 134.5q10 -10 20 0Z'), '#59608a', { ink: 1.3, light: 'rgb(110,100,130)' });
    part(P('M83 152h20v3.5h-20Z'), '#59608a', { ink: 1.3, light: 'rgb(110,100,130)' });
    part(ell(93, 127.5, 2, 2), '#59608a', { ink: 1.1 });
  };

  const lantern = () => { // its warm light on everything around: strongest near, falling off, never on the sky (black there)
    const all0 = P('M0 60H400V320H0Z');
    lit(all0, rad(93, 146, 62, [0, 'rgb(150,92,34)'], [0.35, 'rgb(98,56,18)'], [0.7, 'rgb(36,19,5)'], [1, '#000']));
    lit(all0, rad(98, 230, 120, [0, 'rgb(82,50,16)'], [0.5, 'rgb(38,22,6)'], [1, '#000']));
    lit(ell(92, 288, 72, 20), 'rgb(50,34,14)', 'lighter', 9);
  };
  const near = () => { // in front of the well
    const g = ['#58b356', '#3f9a50', '#74c75f', '#2f8347'];
    for (const [x, y, h, n] of [[104, 270, 9, 9], [118, 281, 9, 10], [140, 288, 8, 8], [172, 292, 7, 7], [214, 293, 7, 7], [246, 289, 8, 9], [276, 280, 10, 11], [298, 270, 9, 9], [30, 296, 11, 12], [60, 312, 12, 12], [352, 296, 11, 12], [388, 312, 14, 12], [240, 318, 10, 9], [320, 316, 11, 10]]) grass(x, y, h, n, g);
    shroom(300, 288, 1.25, 6); shroom(318, 293, 0.8, 12); shroom(287, 293, 0.62, -8);
    shroom(76, 291, 0.72, -6);
    for (let i = 0; i < 17; i++) { const x = pick([rr(6, 92), rr(306, 396)]), y = rr(276, 314), s = rr(1, 1.7), c = pick(['#ffd4ec', '#fff', '#ffe27a']); line(A, P(`M${x} ${y}v5`), '#2f8347', 0.8); for (let k = 0; k < 5; k++) part(ell(x + Math.cos(k * 1.257) * s, y + Math.sin(k * 1.257) * s * 0.8, s * 0.62, s * 0.55), c, { ink: 0.35, light: 'rgb(104,100,156)' }); part(ell(x, y, s * 0.45, s * 0.4), '#f0a020', { ink: 0 }); }
  };
  const bucket = () => {
    part(P('M199 139h2.4v13h-2.4Z'), '#e9c98c', { ink: 0.8, glow: 0.9 });
    line(I, P('M188 158Q200 143 212 158'), INK, 2.9); line(A, P('M188 158Q200 143 212 158'), '#a5abc8', 1.3);
    I.save(); I.globalCompositeOperation = 'destination-out'; I.strokeStyle = '#000'; I.lineWidth = 1.3; I.stroke(P('M188 158Q200 143 212 158')); I.restore(); line(L, P('M188 158Q200 143 212 158'), 'rgb(120,118,170)', 1.5); line(G, P('M188 158Q200 143 212 158'), '#ccc', 1.5);
    const b = P('M186.5 158L190 178Q200 182 210 178L213.5 158Z');
    wood(b, [186, 157, 28, 24], '#c07a45', 1);
    for (const x of [192.5, 197.5, 202.5, 207.5]) line(I, P(`M${x} 160L${200 + (x - 200) * 0.8} 180`), 'rgba(40,14,20,.8)', 0.7);
    lit(b, lin(186, 0, 214, 0, [0, 'rgb(150,140,180)'], [0.7, '#fff'], [1, 'rgb(190,185,215)']), 'multiply'); lit(b, lin(200, 0, 214, 0, [0, '#000'], [1, 'rgb(56,56,84)']));
    for (const [y, w] of [[163, 12.9], [173.5, 11]]) { const h = P(`M${200 - w} ${y}q${w} 4 ${2 * w} 0v2.6q${-w} 4 ${-2 * w} 0Z`); part(h, '#8f96b6', { ink: 0.8, glow: 0.9, light: lin(186, 0, 214, 0, [0, 'rgb(60,56,110)'], [0.75, 'rgb(140,140,190)'], [1, 'rgb(90,88,140)']) }); }
    part(ell(200, 158, 13.5, 3.6), '#d99a62', { ink: 1.2, glow: 0.5 }); part(ell(200, 158.3, 11, 2.5), '#4a2616', { ink: 0.8, light: 'rgb(40,36,80)' });
  };

  // ================= colour × light =================
  const tone = (v) => (v < 185 ? v : 185 + 70 * (1 - Math.exp((185 - v) / 70))); // soft shoulder: nothing burns out
  const develop = (warm, alphaFrom) => {
    const w = W * K, h = H * K, get = (c) => c.getImageData(0, 0, w, h).data;
    // the lit water: a warm pool of light around the mouth, only where the glow layer lets it through
    const R = layer(); R.fillStyle = rad(200, 204, 150, [0, 'rgb(255,214,112)'], [0.4, 'rgb(190,140,64)'], [0.75, 'rgb(70,58,60)'], [1, '#000']); R.fillRect(0, -120, 400, 440);
    const bloom = (src, px) => { const b = layer(); b.setTransform(1, 0, 0, 1, 0, 0); b.filter = `blur(${px}px)`; b.drawImage(src.canvas, 0, 0); return get(b); };
    const lamp = layer(); lamp.fillStyle = '#ffb24d'; lamp.fill(ell(93, 144, 8, 9)); const lb = bloom(lamp, 34), lb2 = bloom(lamp, 90);
    const fb = bloom(F, 30), fb2 = bloom(F, 80);
    const a = get(A), i = get(I), l = get(L), g = get(G), e = get(E), f = get(F), r = get(R);
    const night = new ImageData(w, h), add = new ImageData(w, h);
    for (let p = 0; p < a.length; p += 4) {
      const ia = i[p + 3] / 255, cov = a[p + 3] / 255, n = (Math.random() - 0.5) * 2.4;
      let far = 0; // how much the shining water changes this pixel
      for (let k = 0; k < 3; k++) {
        const col = a[p + k] * cov, ea = e[p + 3] / 255, fa = f[p + 3] / 255;
        const base = col * (l[p + k] / 128) * 1.2;
        let v = base * (1 - ea) + e[p + k] * ea;
        v = v * (1 - ia) + i[p + k] * ia;
        const gl = alphaFrom ? 0 : lb[p + k] * (lb[p + 3] / 255) * 0.42 + lb2[p + k] * (lb2[p + 3] / 255) * 0.5;
        const n0 = tone(v + gl);
        let v1 = v + col * (g[p] / 255) * (r[p + k] / 255) * 1.15 * (1 - ia);
        v1 = v1 * (1 - fa) + f[p + k] * fa;
        const gl1 = gl + fb[p + k] * (fb[p + 3] / 255) * 0.34 + fb2[p + k] * (fb2[p + 3] / 255) * 0.3;
        const n1 = tone(v1 + (alphaFrom ? 0 : gl1));
        night.data[p + k] = n0 + n;
        add.data[p + k] = n1;
        far = Math.max(far, Math.abs(n1 - n0));
      }
      const al = alphaFrom ? Math.max(a[p + 3], i[p + 3]) : 255;
      night.data[p + 3] = al;
      const m = Math.min(1, Math.max(0, (far - 1) / 16));
      add.data[p + 3] = 255 * m * m * (3 - 2 * m);
    }
    const out = new OffscreenCanvas(w, h).getContext('2d'); out.putImageData(warm ? add : night, 0, 0);
    return out.canvas.convertToBlob({ type: 'image/png' }).then((b) => b.arrayBuffer()).then((b) => { const u = new Uint8Array(b); let s = ''; for (let q = 0; q < u.length; q += 32768) s += String.fromCharCode(...u.subarray(q, q + 32768)); return btoa(s); });
  };
  return (async () => {
    fresh(); scene(); well(); frame(); near(); lantern();
    const res = { well: await develop(false, false), lit: await develop(true, false) };
    fresh(); bucket();
    res.bucket = await develop(false, true);
    return res;
  })();
};

const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e));
const out = await page.evaluate(paint);
await browser.close();
const dir = new URL('../src/assets/well/', import.meta.url);
mkdirSync(dir, { recursive: true });
const png = (k) => sharp(Buffer.from(out[k], 'base64'));
const save = (img, name, quality) => img.webp({ quality, effort: 6, smartSubsample: true }).toFile(decodeURIComponent(new URL(name, dir).pathname).replace(/^\/([A-Z]:)/, '$1'));
for (const w of [1200, 640]) {
  const s = w === 1200 ? '' : `-${w}`;
  console.log((await save(png('well').resize(w), `well${s}.webp`, 80)).size, (await save(png('lit').resize(w), `well-lit${s}.webp`, 72)).size);
}
// the bucket hangs on its own so it can sway: cut from the same drawing, 184–216 × 138–184
console.log((await save(png('bucket').extract({ left: 184 * 4, top: 258 * 4, width: 32 * 4, height: 46 * 4 }), 'bucket.webp', 88)).size);
