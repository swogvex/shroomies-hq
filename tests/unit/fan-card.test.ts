import { describe, expect, it } from 'vitest';
import { scatter, serialFor } from '../../src/scripts/fan-card';

describe('fan card', () => {
  const box = { x: 100, y: 300, w: 840, h: 630 };
  it('lands every sticker inside the case, for 1 to 24 stickers', () => {
    for (let n = 1; n <= 24; n++) {
      const ids = Array.from({ length: n }, (_, i) => `s${i}`);
      const placed = scatter(ids, box);
      expect(placed).toHaveLength(n);
      for (const p of placed) {
        expect(p.x).toBeGreaterThanOrEqual(box.x);
        expect(p.x).toBeLessThanOrEqual(box.x + box.w);
        expect(p.y).toBeGreaterThanOrEqual(box.y);
        expect(p.y).toBeLessThanOrEqual(box.y + box.h);
      }
    }
    expect(scatter([], box)).toEqual([]);
  });

  it('gives the same visitor the same catalogue number, whatever the order', () => {
    expect(serialFor(['flash', 'wub'], '2026-11-20')).toMatch(/^SHQ-\d{4}$/);
    expect(serialFor(['wub', 'flash'], '2026-11-20')).toBe(serialFor(['flash', 'wub'], '2026-11-20'));
    expect(serialFor(['flash'], '2026-11-20')).not.toBe(serialFor(['flash', 'wub'], '2026-11-20'));
  });
});
