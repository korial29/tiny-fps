import { describe, expect, it } from 'vitest';
import { spanOf } from './span';

/** Every pixel a line lands on a w × h canvas, walking steps k0..k1 as marks.ts does. */
const pixels = (a: [number, number], b: [number, number], w: number, h: number, all: boolean) => {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
  const [k0, k1] = all ? [0, n] : spanOf(a[0], a[1], b[0], b[1], n, w, h);
  const out = new Set<string>();
  let walked = 0;
  for (let k = k0; k <= k1; k++) {
    walked++;
    const x = Math.round(a[0] + ((b[0] - a[0]) * k) / n);
    const y = Math.round(a[1] + ((b[1] - a[1]) * k) / n);
    if (x >= 0 && x < w && y >= 0 && y < h) {
      out.add(`${x},${y}`);
    }
  }
  return { out, walked };
};

describe('spanOf (the marker lines kept to the canvas)', () => {
  it('lands on the same pixels as the whole line, on random lines in and far out of the canvas', () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    for (let i = 0; i < 3000; i++) {
      const far = i % 3 === 0 ? 5000 : 300;
      const a: [number, number] = [160 + rnd() * far, 90 + rnd() * far];
      const b: [number, number] = [160 + rnd() * far, 90 + rnd() * far];
      if (i % 7 === 0) {
        b[0] = a[0];
      }
      if (i % 11 === 0) {
        b[1] = a[1];
      }
      expect(pixels(a, b, 320, 180, false).out).toEqual(pixels(a, b, 320, 180, true).out);
    }
  });

  it('walks a ring corner projected near the eye in a few hundred steps, not millions (seed 7)', () => {
    const a: [number, number] = [150, 80];
    const b: [number, number] = [-4e6, 2.5e6];
    const { walked } = pixels(a, b, 320, 180, false);
    expect(walked).toBeLessThan(400);
    expect(pixels(a, b, 320, 180, false).out).toEqual(pixels(a, b, 320, 180, true).out);
  });

  it('walks nothing of a line wholly off the canvas', () => {
    expect(pixels([-5e5, -10], [5e5, -20], 320, 180, false).walked).toBe(0);
  });
});
