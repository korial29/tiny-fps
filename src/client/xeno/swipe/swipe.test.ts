import { beforeAll, describe, expect, it } from 'vitest';
import { BLOW, PUNCHES } from '../../../shared/constants/health';
import { TICK_HZ } from '../../../shared/constants/core';
import { load, replay } from '../../pose/report/run';
import { JOINT as J } from '../../rig';
import type { Vec3 } from '../../mesh';
import { rakeAt } from './view';
import { RAKE_BOW, RAKE_END, RAKE_RISE, RAKE_SLASH, RAKE_WIND } from './data';

/** The strike's moment, seconds into the swing (PUNCHES' CLAW): the host's, untouched. */
const STRIKE = PUNCHES[BLOW.CLAW_R].strike / TICK_HZ;

describe('the xenomorph swipes as a predator, not a boxer', () => {
  beforeAll(load);

  it('raises the striking hand over its head, then slashes it low across past the midline', () => {
    // The claw move: the left swipe, then the right; the right one read here (facing -z, its
    // right is +x).
    const seen: { t: number; hand: Vec3; head: Vec3; shoulder: Vec3; mid: number }[] = [];
    replay({ role: 'xeno', move: 'claw', frames: 80 }, ({ r, s }) => {
      if (r.swipe && r.swipe.side == 1 && r.swipe.t < 0.3) {
        seen.push({
          t: r.swipe.t,
          hand: s.pos[J.HAND_R],
          head: s.pos[J.HEAD],
          shoulder: s.pos[J.ARM_R],
          mid: s.pos[J.PELVIS][0],
        });
      }
    });
    const at = (t: number) =>
      seen.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));
    const up = at(0.055);
    expect(up.hand[1]).toBeGreaterThan(up.head[1]);
    expect(up.hand[0]).toBeGreaterThan(up.mid);
    const past = at(0.13);
    expect(past.hand[1]).toBeLessThan(past.shoulder[1]);
    expect(past.hand[0]).toBeLessThan(past.mid);
  });

  it('crosses the own view at its centre at the strike, along a curve', () => {
    const h: Vec3 = [0.24, -0.66, 0.1];
    const v = rakeAt(STRIKE, h, [0, 0, 0]);
    expect(Math.abs(v[0] / v[2])).toBeLessThan(0.05);
    expect(Math.abs(v[1] / v[2])).toBeLessThan(0.08);
    // Risen into the view's upper corner on its own side first.
    const w = rakeAt(RAKE_RISE, h, [0, 0, 0]);
    expect(w[0] / w[2]).toBeGreaterThan(0.6);
    expect(w[1] / w[2]).toBeGreaterThan(0.4);
    // In view (70° high, 16:9) for at least 9 frames at 60 fps, 0.15 s: not a two-frame blur.
    const [tanY, tanX] = [
      Math.tan((35 * Math.PI) / 180),
      Math.tan((35 * Math.PI) / 180) * (16 / 9),
    ];
    let seen = 0;
    for (let f = 0; f < 30; f++) {
      const p = rakeAt(f / 60, h, [0, 0, 0]);
      seen += +(
        p[2] > 0 &&
        Math.abs(p[0] / p[2]) < tanX * 0.9 &&
        Math.abs(p[1] / p[2]) < tanY * 0.9
      );
    }
    expect(seen).toBeGreaterThanOrEqual(9);
    // The slash's middle well off the straight chord from its start to its end.
    const m = rakeAt((RAKE_RISE + RAKE_SLASH) / 2, h, [0, 0, 0]);
    const chord = RAKE_WIND.map((a, i) => (a + RAKE_END[i]) / 2);
    expect(Math.hypot(...m.map((x, i) => x - chord[i]))).toBeGreaterThan(0.15);
    expect(RAKE_BOW[2]).toBeGreaterThan(RAKE_WIND[2]);
    // Back at the hang at the end, and the hang itself out of one.
    expect(rakeAt(1, h, [0, 0, 0])).toEqual(h);
  });
});
