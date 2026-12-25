import { expect, it } from 'vitest';
import { IDENTITY, JOINT as J, solve } from '../rig';
import type { Pose } from '../rig';
import { clutch } from './clutch';
import { CLUTCH } from './data/clutch';

// He sees his own hands on the arm that chokes him, not at his sides nor through it.
it('both own hands close on the Jarl’s wrist and stay on it', () => {
  const by = {
    grip: [0, 1.45, -0.25],
    wrist: [0, 1.45, -0.33],
    elbow: [0.12, 1.4, -0.62],
    yaw: Math.PI,
  } as const;
  const from: Pose = {
    at: [0, 0, 0],
    yaw: 0,
    hips: [0, 0, 0],
    rot: Array.from({ length: 21 }, () => IDENTITY),
    rest: [],
  } as never;
  const at = (t: number, j: number) => {
    const q = { ...from, rot: from.rot.slice() };
    const curls = [0, 0];
    clutch(q, { ...by, t } as never, 0, curls);
    expect(curls.every(c => c <= CLUTCH.curl + CLUTCH.work + 1e-6)).toBe(true);
    return solve(q).pos[j];
  };
  for (const j of [J.HAND_R, J.HAND_L]) {
    let was = at(0, j);
    for (let t = 1 / 60; t < 2.5; t += 1 / 60) {
      const p = at(t, j);
      expect(Math.hypot(...p.map((v, i) => v - was[i]))).toBeLessThan(0.09);
      was = p;
      if (t > CLUTCH.takes) {
        // The wrist of a hand round a forearm 5 cm thick, at most 23 cm up it.
        expect(Math.hypot(...p.map((v, i) => v - by.wrist[i]))).toBeLessThan(0.36);
      }
    }
  }
});
