import { describe, expect, it } from 'vitest';
import { STRIDE } from '../../mesh';
import { frigate } from './index';

const v = frigate();
const points = Array.from({ length: v.length / STRIDE }, (_, i) =>
  v.slice(i * STRIDE, (i + 1) * STRIDE),
);

describe('the frigate at sea', () => {
  it('is under 6,000 vertices, all finite', () => {
    expect(points.length).toBeLessThanOrEqual(6000);
    expect(v.every(Number.isFinite)).toBe(true);
  });

  it('lies clear of the barges, inside the far clip, its hull under a swell', () => {
    const [x, y, z] = [0, 1, 2].map(d => points.map(p => p[d]));
    // The southern lane is at z 30, its way out 8.5 m beside it.
    expect(Math.max(...z)).toBeLessThan(-40);
    expect(Math.max(...x)).toBeLessThan(-300);
    // The far clip is 1,200 m; the crest's rear wall, at x 176, the furthest place to stand.
    expect(Math.hypot(176 - Math.min(...x), 120 - Math.min(...z))).toBeLessThan(700);
    expect(Math.min(...y)).toBeLessThan(-2);
  });

  it('faces outward: its volume is positive', () => {
    let volume = 0;
    for (let i = 0; i < points.length; i += 3) {
      const [a, b, c] = points.slice(i, i + 3);
      volume +=
        a[0] * (b[1] * c[2] - b[2] * c[1]) +
        a[1] * (b[2] * c[0] - b[0] * c[2]) +
        a[2] * (b[0] * c[1] - b[1] * c[0]);
    }
    expect(volume / 6).toBeGreaterThan(5000);
  });
});
