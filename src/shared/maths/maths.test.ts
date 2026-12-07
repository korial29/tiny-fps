import { describe, expect, it } from 'vitest';
import { clamp } from './clamp';
import { hash } from './hash';
import { fbm, noise } from './noise';
import { LEHMER, lcg, lehmer, rng } from './rng';

describe('hash', () => {
  it('maps integers to [0, 1), the same bits on every engine', () => {
    for (const [x, y, s] of [
      [0, 0, 0],
      [1, 2, 3],
      [-7, 40, 9],
      [123456, -654321, 77],
    ]) {
      expect(hash(x, y, s)).toBeGreaterThanOrEqual(0);
      expect(hash(x, y, s)).toBeLessThan(1);
    }
    // Pinned: any engine gives these bits.
    expect(hash(1, 2, 3)).toBe(0.4897682995069772);
  });
});

describe('noise', () => {
  it('is the hash on the lattice points, smooth between them and flat across a lattice line', () => {
    expect(noise(3, -2, 5)).toBe(hash(3, -2, 5));
    const [a, b] = [hash(3, 4, 1), hash(4, 4, 1)];
    expect(noise(3.5, 4, 1)).toBeCloseTo((a + b) / 2, 12);
    // No crease where a map is folded along a lattice line: the same just before and after it.
    expect(noise(3.3, 4 - 1e-4, 1)).toBeCloseTo(noise(3.3, 4 + 1e-4, 1), 6);
    expect(Math.abs(noise(3.3, 4.4, 1) - noise(3.3, 4.4002, 1))).toBeGreaterThan(1e-6);
  });

  it('wraps every p cells with a period, so a texture tiles', () => {
    expect(noise(0.25, 1.5, 9, 4)).toBe(noise(4.25, 1.5, 9, 4));
    expect(noise(3.9999, 2.5, 9, 4)).toBeCloseTo(noise(-0.0001 + 4, 2.5, 9, 4), 12);
    expect(noise(3.999999, 2.5, 9, 4)).toBeCloseTo(noise(0, 2.5, 9, 4), 4);
    expect(noise(2.3, 1.7, 9, 4)).toBe(noise(2.3, 1.7, 9));
  });
});

describe('fbm', () => {
  it('stays in [0, 1) and tiles as its first octave', () => {
    for (let k = 0; k < 50; k++) {
      const [x, y] = [(k * 0.37) % 4, (k * 0.61) % 4];
      const f = fbm(x, y, 3, 4, 4);
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThan(1);
    }
    expect(fbm(0.5, 0.5, 3, 3, 4)).toBe(fbm(0.5, 0.5, 3, 3, 4));
    expect(fbm(0.999999, 0.5, 3, 3, 1)).toBeCloseTo(fbm(0, 0.5, 3, 3, 1), 3);
    // One octave is the noise itself.
    expect(fbm(1.3, 2.7, 5, 1)).toBe(noise(1.3, 2.7, 5));
  });
});

describe('rng', () => {
  it('repeats its sequence for a seed and stays in [0, 1)', () => {
    const [a, b] = [rng(42), rng(42)];
    for (let k = 0; k < 100; k++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
    // Pinned: mulberry32's first draw from 1.
    expect(rng(1)()).toBe(0.6270739405881613);
  });

  it("lehmer walks the minimal standard generator's integers", () => {
    const next = lehmer(1);
    expect([next(), next()]).toEqual([16807, 282475249]);
    expect(next()).toBeLessThan(LEHMER);
  });

  it('lcg repeats its sequence from a seed, in [0, 1)', () => {
    const next = lcg(1);
    // Pinned: (1 × 1664525 + 1013904223) mod 2³² over 2³².
    expect(next()).toBe(1015568748 / 4294967296);
    const [a, b] = [lcg(7), lcg(7)];
    for (let k = 0; k < 100; k++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('clamp', () => {
  it('keeps a value within bounds, [0, 1] by default', () => {
    expect([clamp(-1), clamp(0.5), clamp(2)]).toEqual([0, 0.5, 1]);
    expect(clamp(5, -2, 3)).toBe(3);
  });
});
