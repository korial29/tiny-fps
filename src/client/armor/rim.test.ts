import { describe, expect, it } from 'vitest';
import { armor } from './wear';
import { REGIONS } from './regions/table';
import { VEST } from './regions/chest';
import { FORGED, STRIDE } from '../mesh';
import { rest, solve } from '../rig';
import { body, skin } from '../skin/pose';
import { palette } from '../skin/head';

/** The rest places of the forged steel in the armour cut out of the skin of level `lod` and build `build`. */
const steel = (lod: number, ninja: boolean, build = 0) => {
  const out: number[] = [];
  const s = body(lod, build);
  skin(
    out,
    s,
    solve(rest([0, 0, 0], 0, build)),
    palette([0.9, 0.2, 0.1], undefined, undefined, true),
  );
  const n = out.length;
  armor(out, 0, s, lod > 2, undefined, ninja);
  const at: number[][] = [];
  for (let i = n; i < out.length; i += STRIDE) {
    if (out[i + 8] == FORGED) {
      at.push([out[i], out[i + 1], out[i + 2]]);
    }
  }
  return at;
};

describe("the ninja's breastplate and back plate rims (the user, 2026-12-06: their edges read as a paint cut-out)", () => {
  it('rims the breastplate, the back plate and the lames in forged steel, not the far skin nor the marine', () => {
    expect(REGIONS.filter(r => r.rim).every(r => r.alone)).toBe(true);
    expect(REGIONS.filter(r => r.spine).length).toBe(1);
    for (const build of [0, 1]) {
      const close = steel(3, true, build);
      const front = close.filter(p => p[2] < 0 && p[1] > VEST.y);
      const back = close.filter(p => p[2] > 0 && p[1] > VEST.y);
      expect(front.length).toBeGreaterThan(1000);
      expect(back.length).toBeGreaterThan(1000);
      // The ridge down the spine, over the chevron's point.
      expect(
        back.filter(p => Math.abs(p[0]) < 0.004 && p[1] > VEST.y + 0.05).length,
      ).toBeGreaterThan(50);
      // Each lame's lower edge, front and back, under the chest piece.
      expect(close.filter(p => p[1] < VEST.y - VEST.dip - VEST.gap).length).toBeGreaterThan(500);
      expect(steel(1, true, build).length).toBeGreaterThan(0);
      expect(steel(0, true, build)).toEqual([]);
    }
    expect(steel(3, false)).toEqual([]);
  });

  it('lays rivets close up only', () => {
    // A rivet's head is six sides each way round: more corners close up than the rims' rows give.
    const [near, close] = [steel(1, true), steel(3, true)];
    const ring = (at: number[][]) => at.filter(p => p[1] > VEST.y && Math.abs(p[0]) > 0.03).length;
    expect(ring(close)).toBeGreaterThan(ring(near) * 2);
  });
});
