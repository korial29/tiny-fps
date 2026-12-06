import { describe, expect, it } from 'vitest';
import { hand } from '../body/glove';
import { FORGED, STRIDE } from '../mesh';
import { JOINT as J, axis, rest, solve, turn } from '../rig';
import type { Quat } from '../rig';
import { palette } from '../skin/head';
import { body, skin } from '../skin/pose';
import { KOTE, bracer, faceAt, kote } from './kote';

/**
 * The right forearm's skin, the arm raised out to the side clear of his trunk: each vertex near the
 * forearm, by its height up it, angle round it and radius, in the forearm's frame at rest.
 */
const sleeve = (build: number) => {
  const pose = rest([0, 0, 0], 0, build);
  pose.rot[J.ARM_R] = axis([0, 0, 1], 1.4);
  const s = solve(pose);
  const out: number[] = [];
  skin(out, body(2, build), s, palette([0.1, 0.1, 0.1]));
  const [w, q] = [s.pos[J.HAND_R], s.rot[J.FOREARM_R]];
  const back: Quat = [-q[0], -q[1], -q[2], q[3]];
  const ps: [number, number, number][] = [];
  for (let i = 0; i < out.length; i += STRIDE) {
    const [x, y, z] = turn(back, [out[i] - w[0], out[i + 1] - w[1], out[i + 2] - w[2]]);
    const r = Math.hypot(x, z);
    if (y > KOTE.lames[0][0] && y < KOTE.lames[2][1] && r < 0.07) {
      ps.push([y, Math.atan2(z, x), r]);
    }
  }
  return ps;
};

describe('the forearm guards', () => {
  it("keep the old bracer's size and taper, clear of the sleeve all round", () => {
    // Its lames' faces within 2.5 mm of the old bracer's, rolled edges and all (its rims stand out further).
    for (let y = 0.075; y < 0.212; y += 0.001) {
      expect(Math.abs(faceAt(y))).toBeLessThan(0.0025);
    }
    for (const build of [0, 1]) {
      const k = build ? KOTE.fem : 1;
      const ps = sleeve(build);
      expect(ps.length).toBeGreaterThan(100);
      // The sleeve moves under it as the elbow bends, by up to 4 mm at its end.
      const gaps = ps.map(([y, a, r]) => k * (bracer(y, a) + faceAt(y)) - r);
      expect(Math.min(...gaps)).toBeGreaterThan(0.004);
    }
  });

  it('are mirrored left to right, forged steel, finer by level', () => {
    const counts = [0, 1, 2].map(lod => {
      const [r, l] = kote(lod as 0 | 1 | 2, 0, [0.8, 0.1, 0.1]);
      expect(l.length).toBe(r.length);
      // Each triangle's corners mirrored across x, its last two swapped to keep it facing out.
      for (let i = 0; i < r.length; i += STRIDE) {
        const c = (i / STRIDE) % 3;
        const j = i + (c == 1 ? STRIDE : c == 2 ? -STRIDE : 0);
        expect(l[j]).toBeCloseTo(-r[i], 9);
        expect(l[j + 2]).toBeCloseTo(r[i + 2], 9);
      }
      const steel = r.filter((_, i) => i % STRIDE == 8).filter(v => v == FORGED).length;
      expect(steel).toBeGreaterThan(r.length / STRIDE / 2);
      return r.length / STRIDE;
    });
    expect(counts[0]).toBeLessThan(counts[1]);
    expect(counts[1]).toBeLessThan(counts[2]);
  });
});

describe('the ninja glove', () => {
  const tint = [0.07, 0.07, 0.08];
  const build = (kote?: number, lite = false) => {
    const o: number[] = [];
    hand(
      o,
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 0],
      [1, 0, 0],
      0.9,
      tint,
      0,
      0,
      undefined,
      tint,
      0,
      lite,
      false,
      false,
      1,
      1,
      0,
      0,
      kote,
    );
    return o;
  };
  it('has a steel plate on the back, close only', () => {
    expect(build().some((v, i) => i % STRIDE == 9 - 1 && v == FORGED)).toBe(false);
    expect(build(FORGED).some((v, i) => i % STRIDE == 9 - 1 && v == FORGED)).toBe(true);
    // A near runner's hand keeps none of it.
    expect(build(FORGED, true)).toEqual(build(undefined, true));
  });
});
