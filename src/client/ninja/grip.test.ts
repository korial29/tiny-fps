import { describe, expect, it } from 'vitest';
import { JOINT as J, rest, solve } from '../rig';
import { AT } from './throw';
import { LIFE, OWN, gripArm, lifeOf, settleOf } from './grip';
import { guardLeft } from './guard';
import { THROWN } from './wind';

const eye: [number, number, number] = [0, 0, 0];
const same = (v: [number, number, number]) => v;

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
  it('rests the left hand on the right wrist through a few seconds of idle', () => {
    for (let c = 0; c < 6; c += 0.5) {
      const s = hands(THROWN.KUNAI, c);
      expect(gap(s.pos[J.HAND_L], s.pos[J.HAND_R])).toBeLessThan(0.2);
    }
  });

  it('keeps the left hand left of the right one', () => {
    for (let c = 0; c < 6; c += 0.5) {
      const s = hands(THROWN.KUNAI, c);
      expect(s.pos[J.HAND_L][0]).toBeLessThan(s.pos[J.HAND_R][0] + 0.12);
    }
  });

  it('lets go of each throw at the end of its wind-up, the arm back in its hold after', () => {
    for (const k of [THROWN.KUNAI, THROWN.SPIKES, THROWN.SHURIKEN, THROWN.SMOKE]) {
      const m = OWN[k];
      expect(m.release).toBeGreaterThan(0.15);
      expect(m.out[0]).toBeGreaterThan(m.release);
      expect(m.out[1]).toBeGreaterThan(m.out[0]);
    }
    expect(OWN[THROWN.KUNAI].release).toBe(AT.KUNAI);
    expect(OWN[THROWN.SHURIKEN].release).toBe(AT.SHURIKEN);
    expect(OWN[THROWN.KUNAI].out[1]).toBeGreaterThan(0.9);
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
    expect(settleOf(THROWN.KUNAI, 10)).toEqual([0, 0, 0]);
  });
});
