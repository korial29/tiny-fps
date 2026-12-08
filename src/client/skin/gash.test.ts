import { describe, expect, it } from 'vitest';
import { LIMB } from '../../shared/types';
import { gash } from './gash';
import { beast } from './pose';

const tris = (lod: number, limb: number) => gash(lod, limb).map(s => s.t.length / 3);

describe('the xenomorph less a burst limb', () => {
  it.each([0, 1, 3])('cuts each limb off its skin at level of detail %i', lod => {
    const all = beast(lod).t.length / 3;
    for (const limb of [LIMB.HEAD, LIMB.ARM_L, LIMB.ARM_R, LIMB.LEG_L, LIMB.LEG_R]) {
      const [rest, off] = tris(lod, limb);
      // Its head is the trunk's loft run up the neck: it has a piece to lose too. The dome is a
      // rigid piece (xeno/dome.ts, 2026-12-08), so far the skin keeps nothing past the neck.
      expect(off, `limb ${limb}`).toBeGreaterThan(0);
      expect(rest).toBeLessThanOrEqual(limb == LIMB.HEAD && !lod ? all : all - 1);
      // The two sides of the cut each closed by their own fan.
      expect(rest + off).toBeGreaterThan(all);
    }
  });

  it('takes as much off either side', () => {
    expect(tris(1, LIMB.ARM_L)).toEqual(tris(1, LIMB.ARM_R));
    expect(tris(1, LIMB.LEG_L)).toEqual(tris(1, LIMB.LEG_R));
  });
});
