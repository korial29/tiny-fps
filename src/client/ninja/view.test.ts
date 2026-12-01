import { describe, expect, it } from 'vitest';
import { CHARGE_TICKS } from '../../shared/constants';
import type { PlayerState } from '../../shared/types';
import { rest } from '../rig';
import { STRIDE } from '../mesh';
import { bowSight, YUMI } from './arms';
import { bowView, SIGHT, VIEW } from './view';

describe('the yumi in the own view', () => {
  it('puts the sight bead on the look at full draw', () => {
    const me = { charge: CHARGE_TICKS, mag: 1 } as PlayerState;
    const end: [number, number, number] = [0, 0, VIEW.zero];
    const v = bowView(rest(), me, [0, 0, 0], x => x, end, 1, 1, [0, 0]);
    expect(v.sight).toBe(SIGHT);
    const [r, u, f] = v.axes;
    // Camera space (right, up, forward) with the eye at the origin: the bead is on the axis.
    const bead = [0, 1, 2].map(i => v.at[i] + SIGHT[0] * r[i] + SIGHT[1] * u[i] + SIGHT[2] * f[i]);
    expect(bead[0]).toBeCloseTo(0, 2);
    expect(bead[1]).toBeCloseTo(0, 2);
    expect(bead[2]).toBeGreaterThan(0.3);
  });

  it('keeps the sight to a few hundred vertices at the nearest level of detail', () => {
    const n = bowSight(2, SIGHT).length / STRIDE;
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(1000);
  });

  const full = { charge: CHARGE_TICKS, mag: 1 } as PlayerState;
  const end: [number, number, number] = [0, 0, VIEW.zero];
  const view = (me: PlayerState, stride?: { phase: number; amp: number; clock: number }) =>
    bowView(rest(), me, [0, 0, 0], x => x, end, 1, 1, [0, 0], stride);

  it('rests the arrow on the bow hand at full draw, its nock on the anchor', () => {
    const v = view(full);
    const nock = v.arrow!.at;
    // Across and up it is on the anchor; along the arrow it is within the string's 6 cm of slack
    // (the bow's reach is a little shorter than the pull).
    expect(nock[0]).toBeCloseTo(VIEW.anchor[0], 2);
    expect(nock[1]).toBeCloseTo(VIEW.anchor[1], 2);
    expect(Math.abs(nock[2] - VIEW.anchor[2])).toBeLessThan(0.07);
    // The nock is YUMI.nock above the grip along the bow's up, so the arrow clears the fist.
    const up = v.axes[1];
    const d = [0, 1, 2].map(i => nock[i] - v.at[i]);
    expect(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]).toBeCloseTo(YUMI.nock, 3);
  });

  it('sways the bow with the stride, less when raised, and not at all without one', () => {
    const low = { charge: 0, mag: 1 } as PlayerState;
    const move = (me: PlayerState) => {
      const [a, b] = [0.25, 0.75].map(phase => view(me, { phase, amp: 1, clock: 0 }).at);
      return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    };
    expect(move(low)).toBeGreaterThan(0.01);
    expect(move(full)).toBeGreaterThan(0);
    expect(move(full)).toBeLessThan(move(low));
    const still = view(low, { phase: 0.3, amp: 0, clock: 0 });
    expect(still.at).toEqual(view(low).at);
  });
});
