import { describe, expect, it } from 'vitest';
import { TRUNK_X } from '../skin/xeno';
import { hug } from './hug';

describe('the ribs’ carapace', () => {
  it('lies on the trunk’s skin, lifted out of it by the given height, wherever the rib was', () => {
    // A ring of the torso at the chest joint's height: its middle, half width and half depth.
    const [, , co, rx0, ro0] = TRUNK_X.rings.find(r => r[0] == 1.25)!;
    for (const q of [0.2, 1, 1.6, 2.4, 3]) {
      for (const far of [0.5, 1, 1.6]) {
        // A rib's point round from the front by q, inside the skin or standing off it.
        const p = hug([far * 0.15 * Math.sin(q), -0.05, -co - far * 0.15 * Math.cos(q)], 1.3, 0);
        const k = TRUNK_X.bulge!(1.25, Math.atan2(Math.abs(p[0]), -(p[2] + co)));
        expect(Math.hypot(p[0] / (rx0 * k), (p[2] + co) / (ro0 * k))).toBeCloseTo(1, 6);
        const lifted = hug([p[0], -0.05, p[2]], 1.3, 0.01);
        expect(Math.hypot(lifted[0] - p[0], lifted[2] - p[2])).toBeCloseTo(0.01, 4);
      }
    }
  });
});
