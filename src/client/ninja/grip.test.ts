import { describe, expect, it } from 'vitest';
import { BOMB_RELOAD, BOMB_WIND } from '../../shared/ninja/constants';
import { TICK_HZ } from '../../shared/constants/core';
import { JOINT as J, rest, solve, turn } from '../rig';
import { AT } from './motion';
import { OWN, gripArm, lifeOf, settleOf } from './grip';
import { GUARD, guardLeft } from './guard';
import { THROWN } from './wind';
import { LIFE } from './data/grip';

const eye: [number, number, number] = [0, 1.62, 0];
const same = ([x, y, z]: [number, number, number]): [number, number, number] => [x, y, -z];

/** The own view's two hands at `clock`, standing: the right gripping `kind`, the left resting on its wrist. */
const hands = (kind: number, clock: number) => {
  const q = rest();
  const stride = { phase: 0, amp: 0, clock };
  gripArm(q, kind, eye, same, 1, stride);
  const s = solve(q);
  guardLeft(q, eye, same, 1, stride, 0, [s.pos[J.HAND_R], s.rot[J.HAND_R]]);
  return solve(q);
};
const gap = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('the ninja in his own view', () => {
  it('rests the left palm on the right wrist through a few seconds of idle', () => {
    for (let c = 0; c < 6; c += 0.5) {
      const s = hands(THROWN.SHURIKEN, c);
      const [rb, rf] = [turn(s.rot[J.HAND_R], [1, 0, 0]), turn(s.rot[J.HAND_R], [0, -1, 0])];
      // The palm, as guard.ts places it: the left wrist, a palm's length along the fingers and a
      // hair toward the back of the hand (its local -x, its fingers local -y).
      const [lf, lb] = [turn(s.rot[J.HAND_L], [0, -1, 0]), turn(s.rot[J.HAND_L], [-1, 0, 0])];
      const palm = [0, 1, 2].map(
        i => s.pos[J.HAND_L][i] + GUARD.palm[0] * lf[i] + GUARD.palm[1] * lb[i],
      );
      // Where it should rest: across the right wrist's back, along it and to its right (x).
      const spot = [0, 1, 2].map(
        i =>
          s.pos[J.HAND_R][i] +
          GUARD.rest.out * rb[i] +
          GUARD.rest.along * rf[i] +
          (i === 0 ? GUARD.rest.right : 0),
      );
      // It sits on the spot to within the left float (its own, a few mm) ...
      expect(gap(palm, spot)).toBeLessThan(0.015);
      // ... which is itself within 6.4 cm of the wrist by design (GUARD.rest), 8 cm with margin.
      expect(gap(palm, s.pos[J.HAND_R])).toBeLessThan(0.08);
    }
  });

  it('keeps the left hand left of the right one', () => {
    for (let c = 0; c < 6; c += 0.5) {
      const s = hands(THROWN.SHURIKEN, c);
      expect(s.pos[J.HAND_L][0]).toBeLessThan(s.pos[J.HAND_R][0] + 0.12);
    }
  });

  it('lets go of each throw at the end of its wind-up, the arm back in its hold after', () => {
    for (const k of [THROWN.BOMB, THROWN.SHURIKEN, THROWN.SMOKE]) {
      const m = OWN[k];
      expect(m.release).toBeGreaterThan(0.15);
      expect(m.out[0]).toBeGreaterThan(m.release);
      expect(m.out[1]).toBeGreaterThan(m.out[0]);
    }
    expect(OWN[THROWN.BOMB].release).toBe(AT.BOMB);
    expect(OWN[THROWN.SHURIKEN].release).toBe(AT.SHURIKEN);
    // The next bomb is in the hand as the reload ends, not after.
    expect(OWN[THROWN.BOMB].out[1]).toBeCloseTo((BOMB_WIND + 1 + BOMB_RELOAD) / TICK_HZ, 6);
    expect(OWN[THROWN.BOMB].grab).toBeLessThan(OWN[THROWN.BOMB].out[1]);
  });

  it('floats by a hair, never still, and settles after a throw', () => {
    let [lo, hi] = [Infinity, -Infinity];
    let turn = 0;
    for (let c = 0; c < 60; c += 0.1) {
      const { off, spin } = lifeOf(c, 1);
      expect(Math.hypot(...off)).toBeLessThan(0.015);
      const d = spin([0, 0, 1]);
      turn = Math.max(turn, Math.acos(Math.min(1, d[2])));
      lo = Math.min(lo, off[0]);
      hi = Math.max(hi, off[0]);
    }
    expect(turn).toBeLessThan((4 * Math.PI) / 180);
    expect(hi - lo).toBeGreaterThan(LIFE.drift);
    expect(lifeOf(3, 0).off.map(Math.abs)).toEqual([0, 0, 0]);
    expect(settleOf(THROWN.BOMB, 10)).toEqual([0, 0, 0]);
  });
});
