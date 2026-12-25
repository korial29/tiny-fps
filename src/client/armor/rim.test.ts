import { describe, expect, it } from 'vitest';
import { armor } from './wear';
import { REGIONS } from './regions/table';
import { POLISHED } from './data/ninja';
import { FORGED, STRIDE } from '../mesh';
import { rest, solve } from '../rig';
import { body, skin } from '../skin/pose';
import { palette } from '../skin/head';

/** The heights of the forged steel in the armour cut out of the skin of level `lod` and build `build`. */
const steel = (lod: number, ninja: boolean, build = 0) => {
  const out: number[] = [];
  const s = body(lod, build);
  skin(out, s, solve(rest([0, 0, 0], 0, build)), palette([0.9, 0.2, 0.1]));
  const n = out.length;
  armor(out, 0, s, lod > 2, undefined, ninja);
  const at: number[] = [];
  for (let i = n; i < out.length; i += STRIDE) {
    if (out[i + 8] == FORGED) {
      expect(out[i + 7] / out[i + 6]).toBeCloseTo(POLISHED[1] / POLISHED[0], 4);
      at.push(out[i + 1]);
    }
  }
  return at;
};

describe("the rolled rims of the ninja's plates (the user, 2026-12-06: their edges read as a paint cut-out)", () => {
  it('rims his shin guards, foot and top, not the far skin nor the marine', () => {
    expect(REGIONS.filter(r => r.rim).every(r => r.alone)).toBe(true);
    for (const build of [0, 1]) {
      for (const lod of [1, 3]) {
        const at = steel(lod, true, build);
        expect(Math.min(...at)).toBeLessThan(0.2);
        expect(Math.max(...at)).toBeGreaterThan(0.38);
        expect(steel(lod, false, build)).toEqual([]);
      }
      expect(steel(0, true, build)).toEqual([]);
    }
  });
});
