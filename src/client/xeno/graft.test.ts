import { describe, expect, it } from 'vitest';
import { GRAFT } from './data/deltoid';
import { graft } from './graft';

/** A flat skin at y = 0 (normals up) and a ball of radius 0.06 crossing it, its middle 0.03 up. */
const scene = () => {
  const v: number[] = [];
  for (let i = -10; i <= 10; i++) {
    for (let k = -10; k <= 10; k++) {
      v.push(i * 0.01, 0, k * 0.01, 0, 1, 0);
    }
  }
  const skin = v.length / 6;
  for (let a = 1; a < 12; a++) {
    for (let q = 0; q < 16; q++) {
      const [t, p] = [(a / 12) * Math.PI, (q / 16) * 2 * Math.PI];
      const n = [Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p)];
      v.push(0.06 * n[0], 0.03 + 0.06 * n[1], 0.06 * n[2], ...n);
    }
  }
  return { v: Float32Array.from(v), skin, n: v.length / 6 };
};

describe('graft', () => {
  it('swells the skin into a fillet round the ball and leaves both alone away from it', () => {
    const { v, skin, n } = scene();
    const before = v.slice();
    // No joint is an arm's: all of the skin takes part.
    graft(v, new Uint8Array(n * 2), new Float32Array(n), { skin, balls: [[skin, n]] });
    const rise = (x: number, z: number) => {
      const i = (Math.round(x * 100) + 10) * 21 + Math.round(z * 100) + 10;
      return v[i * 6 + 1] - before[i * 6 + 1];
    };
    // The ball meets the plane on a circle of radius ~0.052: just outside it the skin rises.
    expect(rise(0.06, 0)).toBeGreaterThan(0.004);
    expect(rise(0.06, 0)).toBeLessThanOrEqual(GRAFT[0] / 4 + 1e-6);
    // Far off it, nothing.
    expect(rise(0.1, 0.1)).toBe(0);
    // The ball's top, 0.09 over the skin, stays where it was.
    const top = skin + 0 * 16;
    expect(v[top * 6 + 1]).toBeCloseTo(before[top * 6 + 1], 6);
  });
});
