import { describe, expect, it } from 'vitest';
import { sub } from '../mesh';
import { FINGER_R, finger, phalanges } from './fingers';
import type { Ring } from './fingers';
import { shape } from './hand-shape';

// The user, 2026-12-30: "améliorer les poings du marine en 1st person, on voit des boules quand il a le
// pistolet": his fingers' bones were swollen between pinched joints and tapered to a round tip.
describe("the marine's fitted gloves in his own eyes", () => {
  /** The index's rings round the plasma pistol's grip (PLASMA_FIST). */
  const index = (fit?: number): Ring[] =>
    finger([0, 0, 0], ...phalanges(0.8, 1), 0.043, FINGER_R, [0, 0, 1], 0, undefined, 0, fit);
  /** How wide the finger is at ring `r`, metres. */
  const wide = (rings: Ring[], r: number) => 2 * Math.hypot(...rings[r][1]);
  /** The first joint's width, the last joint's and the tip's pad's, against the middle bone's at its middle. */
  const profile = (rings: Ring[]) =>
    [[6, 7], [12, 13], [16]].map(
      r => r.reduce((t, k) => t + wide(rings, k), 0) / r.length / wide(rings, 9),
    );

  it('keep one width from bone to joint to tip', () => {
    const [was, now] = [profile(index()), profile(index(0.9))];
    // The balls: a joint a sixth wider than its bone, a tip a fifth thinner (recorded 2026-12-30).
    [1.165, 0.971, 0.8].forEach((k, i) => expect(was[i]).toBeCloseTo(k, 2));
    now.slice(0, 2).forEach(k => expect(Math.abs(k - 1)).toBeLessThan(0.03));
    expect(now[2]).toBeGreaterThan(0.85);
  });

  it('bend on the same joints', () => {
    const [was, now] = [index(), index(0.9)];
    // The same middle line, to the flesh a joint presses on its palm's side.
    was.forEach(([c], r) => expect(Math.hypot(...sub(c, now[r][0]))).toBeLessThan(0.0025));
    expect(now).toHaveLength(was.length);
  });

  it('have panels and seams paler than the glove, for few vertices, and leave every other hand as it was', () => {
    const tint = [0.02, 0.02, 0.02];
    const build = (fit: boolean) =>
      shape(
        0.8,
        tint,
        0,
        0,
        undefined,
        tint,
        0,
        false,
        true,
        false,
        1,
        0,
        0,
        undefined,
        undefined,
        fit,
      ).v;
    const [was, now] = [build(false), build(true)];
    expect(now.every(Number.isFinite)).toBe(true);
    expect(now.length - was.length).toBeLessThan(10 * 2000);
    const pale = (v: Float64Array) => {
      let n = 0;
      for (let i = 0; i < v.length; i += 10) {
        n += +(v[i + 6] > 0.13 && v[i + 6] < 0.25 && v[i + 9] === -1);
      }
      return n;
    };
    expect(pale(was)).toBe(0);
    expect(pale(now)).toBeGreaterThan(1000);
  });
});
