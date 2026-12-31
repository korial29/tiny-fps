import { describe, expect, it } from 'vitest';
import { ASH, RAIN } from './data';
import { createMotion } from './motion';

/** A 20 x 10 picture: dark blue, a warm light at (5, 5), a blue light at (15, 5). */
const picture = () => {
  const w = 20;
  const d = new Uint8ClampedArray(w * 10 * 4);
  for (let i = 0; i < w * 10; i++) {
    d.set([10, 12, 40, 255], i * 4);
  }
  d.set([250, 200, 90, 255], (5 * w + 5) * 4);
  d.set([60, 140, 250, 255], (5 * w + 15) * 4);
  return { w, d };
};

describe('the pictures’ motion', () => {
  it('moves only the light of its kind, inside its region', () => {
    const { w, d } = picture();
    const m = createMotion(d, w, [
      { kind: 'glow', x: 0, y: 0, w: 20, h: 10 },
      { kind: 'scan', x: 10, y: 0, w: 10, h: 10 },
    ]);
    expect(m.count).toBe(2);
    const seen = new Set<number>();
    for (let t = 0; t < 4; t += 0.1) {
      const out = d.slice();
      m.step(t, out);
      for (let i = 0; i < out.length; i++) {
        if (out[i] != d[i]) {
          seen.add(Math.floor(i / 4));
        }
      }
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([5 * w + 5, 5 * w + 15]);
  });

  it('bobs a crowd by a pixel, its own colours only', () => {
    const w = 8;
    const d = new Uint8ClampedArray(w * 8 * 4);
    for (let i = 0; i < w * 8; i++) {
      // Stripes of two crowd colours; the last column a fighter in white.
      const c = i % w == 7 ? [255, 255, 255] : (i / w) & 1 ? [90, 60, 80] : [40, 30, 50];
      d.set([...c, 255], i * 4);
    }
    const m = createMotion(d, w, [
      { kind: 'crowd', x: 0, y: 0, w, h: 8, sample: { x: 0, y: 0, w: 4, h: 8 } },
    ]);
    let moved = false;
    for (let t = 0; t < 20; t += 0.5) {
      const out = d.slice();
      m.step(t, out);
      for (let i = 0; i < w * 8; i++) {
        const same = out.subarray(i * 4, i * 4 + 4).every((v, k) => v == d[i * 4 + k]);
        if (!same) {
          moved = true;
          // From the pixel above, never in the fighter's column.
          expect(i % w).not.toBe(7);
          expect([...out.subarray(i * 4, i * 4 + 3)]).toEqual([
            ...d.subarray((i - w) * 4, (i - w) * 4 + 3),
          ]);
        }
      }
    }
    expect(moved).toBe(true);
  });

  it('fades a round pulse out before its region’s edges, and never dims', () => {
    const w = 20;
    const d = new Uint8ClampedArray(w * w * 4);
    for (let i = 0; i < w * w; i++) {
      d.set([200, 160, 80, 255], i * 4);
    }
    const m = createMotion(d, w, [{ kind: 'pulse', x: 0, y: 0, w, h: w, round: true }]);
    let centre = 0;
    let edge = 0;
    for (let t = 0; t < 4; t += 0.1) {
      const out = d.slice();
      m.step(t, out);
      const off = (x: number, y: number) => Math.abs(out[(y * w + x) * 4] - d[(y * w + x) * 4]);
      centre = Math.max(centre, off(10, 10));
      expect(out[(10 * w + 10) * 4]).toBeGreaterThanOrEqual(200);
      for (let k = 0; k < w; k++) {
        edge = Math.max(edge, off(k, 0), off(k, w - 1), off(0, k), off(w - 1, k));
      }
    }
    expect(centre).toBeGreaterThan(20);
    expect(edge).toBeLessThanOrEqual(1);
  });

  it('pales a yellow sky without a green tint', () => {
    const w = 20;
    const d = new Uint8ClampedArray(w * w * 4);
    for (let i = 0; i < w * w; i++) {
      d.set([254, 246, 160, 255], i * 4);
    }
    const m = createMotion(d, w, [{ kind: 'pulse', x: 0, y: 0, w, h: w, round: true, pale: true }]);
    let most = 0;
    for (let t = 0; t < 4; t += 0.1) {
      const out = d.slice();
      m.step(t, out);
      for (let i = 0; i < w * w; i++) {
        expect(out[i * 4]).toBeGreaterThanOrEqual(out[i * 4 + 1]);
        most = Math.max(most, out[i * 4 + 2] - 160);
      }
    }
    expect(most).toBeGreaterThan(15);
  });

  it('only brightens with a lifted pulse, so a yellow fire never turns green', () => {
    const w = 12;
    const d = new Uint8ClampedArray(w * w * 4);
    for (let i = 0; i < w * w; i++) {
      d.set([200, 160, 80, 255], i * 4);
    }
    const reds = (lift?: boolean) => {
      const m = createMotion(d, w, [{ kind: 'pulse', x: 0, y: 0, w, h: w, lift }]);
      return Array.from({ length: 80 }, (_, n) => {
        const out = d.slice();
        m.step(n / 10, out);
        return out[(6 * w + 6) * 4];
      });
    };
    expect(Math.min(...reds(true))).toBeGreaterThanOrEqual(200);
    expect(Math.max(...reds(true))).toBeGreaterThan(210);
    expect(Math.min(...reds())).toBeLessThan(190);
  });

  it('reddens an ember flicker as it dims, never olive (the uprising, 2026-12-24)', () => {
    const w = 12;
    const d = new Uint8ClampedArray(w * w * 4);
    for (let i = 0; i < w * w; i++) {
      d.set([245, 190, 100, 255], i * 4);
    }
    // The least red against green in a minute, and how far the green swings.
    const seen = (ember?: boolean) => {
      const m = createMotion(d, w, [{ kind: 'flicker', x: 0, y: 0, w, h: w, ember }]);
      let red = Infinity;
      let dim = 255;
      for (let n = 0; n < 720; n++) {
        const out = d.slice();
        m.step(n / 12, out);
        for (let i = 0; i < w * w; i++) {
          if (out[i * 4 + 1] < 170) {
            red = Math.min(red, out[i * 4] - out[i * 4 + 1]);
          }
          dim = Math.min(dim, out[i * 4 + 1]);
        }
      }
      return { red, dim };
    };
    expect(seen(true).red).toBeGreaterThan(55);
    expect(seen().red).toBeLessThan(45);
    // It flickers as much.
    expect(seen(true).dim).toBe(seen().dim);
  });

  it('drops ash slowly, a pixel a fleck, and cleans up behind it', () => {
    const w = 60;
    const d = new Uint8ClampedArray(w * w * 4).fill(20);
    const m = createMotion(d, w, [{ kind: 'fall', x: 0, y: 0, w, h: w }]);
    const flecks = Math.round(w / ASH.apart);
    const out = d.slice();
    for (let n = 0; n < 120; n++) {
      m.step(n / 12, out);
      let lit = 0;
      for (let i = 0; i < w * w; i++) {
        lit += out[i * 4] != 20 ? 1 : 0;
      }
      expect(lit).toBeGreaterThan(0);
      expect(lit).toBeLessThanOrEqual(flecks);
    }
  });

  it('rains in streaks and leaves the picture dry behind them (the landing, 2026-12-31)', () => {
    const w = 96;
    const d = new Uint8ClampedArray(w * w * 4).fill(20);
    const m = createMotion(d, w, [{ kind: 'rain', x: 0, y: 0, w, h: w }]);
    const out = d.slice();
    const most = Math.round((w * w) / RAIN.each) * RAIN.long * 2;
    let wet = 0;
    for (let n = 0; n < 120; n++) {
      m.step(n / 12, out);
      let lit = 0;
      for (let i = 0; i < w * w; i++) {
        lit += out[i * 4] != 20 ? 1 : 0;
      }
      expect(lit).toBeLessThanOrEqual(most);
      wet += lit;
    }
    expect(wet).toBeGreaterThan(0);
  });

  it('flashes once in a while, only brighter, and comes back as painted', () => {
    const w = 40;
    const d = new Uint8ClampedArray(w * w * 4).fill(60);
    const m = createMotion(d, w, [{ kind: 'flash', x: 0, y: 0, w, h: w }]);
    const middle = (20 * w + 20) * 4;
    const seen = Array.from({ length: 12 * 26 }, (_, n) => {
      const out = d.slice();
      m.step(n / 12, out);
      expect(out[middle]).toBeGreaterThanOrEqual(60);
      return out[middle];
    });
    const lit = seen.filter(v => v > 60).length;
    expect(lit).toBeGreaterThan(8);
    expect(lit).toBeLessThan(seen.length / 4);
  });
});
