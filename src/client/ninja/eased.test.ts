import { describe, expect, it } from 'vitest';
import { CHARGE_TICKS } from '../../shared/constants/guns';
import { NOCK_TICKS } from '../../shared/ninja/constants';
import type { PlayerState } from '../../shared/types';
import { rest } from '../rig';
import { chargeOf, easeBow, reloadOf } from './eased';
import { SEEN, bowView } from './view';
import { DRAW_PULL } from './data/pose';
import { VIEW } from './data/view';

const end: [number, number, number] = [0, 0, VIEW.zero];
/** The frames drawn between each two ticks, as a 120 Hz display (or faster) draws them. */
const SUB = [0, 0.25, 0.5, 0.75];

describe('the bow eased between ticks', () => {
  it('draws the string further on every frame while charging, not a tick at a time', () => {
    let last = -1;
    for (let c = 0; c < CHARGE_TICKS; c++) {
      const [a, b] = [
        { charge: c, mag: 1 },
        { charge: c + 1, mag: 1 },
      ] as PlayerState[];
      for (const t of SUB) {
        const shown = { ...b, ...easeBow(a, b, t) };
        const { draw } = bowView(rest(), shown, [0, 0, 0], x => x, end, 1, 1, [0, 0]);
        // Past the anchor (DRAW_PULL.home) the hand settles a little past it and back.
        if (c + t < DRAW_PULL.home * CHARGE_TICKS) {
          expect(draw).toBeGreaterThan(last);
        } else {
          expect(draw).toBeGreaterThanOrEqual(SEEN - 1e-9);
          expect(draw).toBeLessThanOrEqual(SEEN * (1 + DRAW_PULL.over) + 1e-9);
        }
        last = draw!;
      }
    }
  });

  it('runs the nock down continuously and keeps the simulation values whole', () => {
    const shown = SUB.map(t => {
      const [a, b] = [{ reload: 9 }, { reload: 8 }] as PlayerState[];
      const p = { ...b, ...easeBow(a, b, t) };
      expect(p.reload).toBe(8);
      return reloadOf(p);
    });
    expect(shown).toEqual([9, 8.75, 8.5, 8.25]);
  });

  it("takes the later state's on a loose, a new arrow or a still charge", () => {
    const one = (a: Partial<PlayerState>, b: Partial<PlayerState>) =>
      easeBow(a as PlayerState, b as PlayerState, 0.5);
    // Loosed: the string is back at once.
    expect(chargeOf({ charge: 0, ...one({ charge: 40 }, { charge: 0 }) } as PlayerState)).toBe(0);
    // Held at full draw, or a new arrow taken: nothing to ease.
    expect(one({ charge: CHARGE_TICKS }, { charge: CHARGE_TICKS })).toEqual({});
    expect(one({ reload: 0 }, { reload: NOCK_TICKS })).toEqual({});
    expect(one({ reload: 1 }, { reload: 0 })).toEqual({});
    // At the later state itself.
    expect(easeBow({ charge: 3 } as PlayerState, { charge: 4 } as PlayerState, 1)).toEqual({});
  });
});
