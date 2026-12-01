import { describe, expect, it } from 'vitest';
import { CHARGE_TICKS } from '../../shared/constants';
import type { PlayerState } from '../../shared/types';
import { rest } from '../rig';
import { STRIDE } from '../mesh';
import { bowSight } from './arms';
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
});
