import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../../../shared/constants/core';
import { RISE_STEP } from '../../../shared/protocol/constants';
import { RISE } from '../../../shared/survival/crawler/data';
import { JOINT as J, axis, rest, solve } from '../../rig';
import type { Pose } from '../../rig';
import { riseFrom } from './phases';
import { laid, reframe, riseOn } from './rise';

const near = (a: number[], b: number[], d = 1e-6) =>
  a.forEach((v, i) => expect(Math.abs(v - b[i])).toBeLessThan(d));

/** A body lying on its side at (2, 0, 3) facing yaw 1. */
const corpse = (): Pose => {
  const p = rest([2, 0, 3], 1);
  p.rot[0] = axis([0, 0, 1], Math.PI / 2);
  p.hips = [0.3, -0.8, 0.1];
  return p;
};

describe('the zombie rise', () => {
  it('runs on between snapshots at the clock, within what the rounded rise allows', () => {
    const ticks = RISE * TICK_HZ;
    expect(riseOn(undefined, ticks, 1 / 60)).toBe(0);
    let k = 0;
    for (let i = 0; i < 30; i++) {
      k = riseOn(k, ticks, 1 / 60);
    }
    // The snapshot still says the start: no further than one step of its rounding.
    expect(k).toBeCloseTo(RISE_STEP / ticks, 6);
    // A snapshot further on pulls it up at once.
    expect(riseOn(k, ticks / 2, 1 / 60)).toBeGreaterThanOrEqual(0.5);
    expect(riseOn(0.9, 1, 1)).toBe(1);
  });

  it('tells the same body from another place and way: every joint stays where it was', () => {
    const c = corpse();
    const r = reframe(c, [2.4, 0, 2.5], -0.7);
    near(solve(r).pos.flat(), solve(c).pos.flat());
  });

  it('starts as the body lay and ends in the zombie standing', () => {
    const c = corpse();
    const up = rest([2.1, 0, 3.2], 0.4);
    near(solve(riseFrom(c, up, 0)).pos.flat(), solve(c).pos.flat());
    near(solve(riseFrom(c, up, 1)).pos.flat(), solve(up).pos.flat());
    // Getting up, the head is between the two.
    const y = solve(riseFrom(c, up, 0.88)).pos[J.HEAD][1];
    expect(y).toBeGreaterThan(solve(c).pos[J.HEAD][1]);
    expect(y).toBeLessThan(solve(up).pos[J.HEAD][1]);
  });

  it('lays the standing pose down when no body was drawn', () => {
    const up = rest([0, 0, 0], 0);
    expect(solve(laid(up)).pos[J.HEAD][1]).toBeLessThan(0.4);
    expect(solve(riseFrom(undefined, up, 0)).pos[J.HEAD][1]).toBeLessThan(0.4);
  });
});
