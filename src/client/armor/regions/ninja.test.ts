import { describe, expect, it } from 'vitest';
import { BELLY_BANDS, BLUED, BORDER, LACQUERED, LEATHER, STRAP } from '../data/ninja';
import { STRIDE } from '../../mesh';
import { rest, solve } from '../../rig';
import { palette } from '../../skin/head';
import { body, skin } from '../../skin/pose';
import { armor } from '../wear';
import { BELT } from './legs';
import { COVER } from './types';

/** What the ninja wears cut out of the skin of level `lod`: [x, y, z, r, g, b] a corner. */
const worn = (build: number, lod: number, bare: boolean, cover: number = COVER.ALL) => {
  const out: number[] = [];
  const s = body(lod, build);
  skin(out, s, solve(rest([0, 0, 0], 0, build)), palette([0.9, 0.2, 0.1]));
  const n = out.length;
  armor(out, 0, s, lod > 2, undefined, true, undefined, bare, undefined, false, false, cover);
  return Array.from({ length: (out.length - n) / STRIDE }, (_, i) => {
    const o = n + i * STRIDE;
    return [out[o], out[o + 1], out[o + 2], out[o + 6], out[o + 7], out[o + 9]];
  });
};
/** Whether the corner is of the stuff `rgb`, whatever its shade. */
const of = (rgb: number[]) => (p: number[]) =>
  Math.abs(p[4] / p[3] - rgb[1] / rgb[0]) < 1e-4 && Math.abs(p[5] / p[3] - rgb[2] / rgb[0]) < 1e-4;

describe("the ninja's jacket, straps and belly plates (the user, 2026-12-25, on the archer of the Dictator's scene)", () => {
  for (const build of [0, 1]) {
    for (const lod of [0, 1, 3]) {
      const who = `${build ? 'on her' : 'on him'}, level ${lod}`;

      it(`wears the crossed borders and the belt without armour, and nothing else, ${who}`, () => {
        const all = worn(build, lod, true);
        expect(all.length).toBeGreaterThan(0);
        expect(all.every(p => p.every(Number.isFinite))).toBe(true);
        expect(all.every(p => of(BORDER)(p) || of(BLUED)(p))).toBe(true);
        const belt = all.filter(of(BLUED));
        // All round the waist.
        expect(belt.some(p => p[2] < -0.08) && belt.some(p => p[2] > 0.08)).toBe(true);
        expect(Math.min(...belt.map(p => p[1]))).toBeGreaterThan(BELT.y - 0.03);
        expect(all.some(of(BORDER))).toBe(true);
      });

      it(`adds the X of straps, front and back, and the belly plates with the chest piece, ${who}`, () => {
        const all = worn(build, lod, false);
        const straps = all.filter(p => of(LEATHER)(p) && p[1] > 0.8);
        for (const z of [1, -1]) {
          for (const x of [1, -1]) {
            // Up over each shoulder, and down each flank.
            const arm = straps.filter(p => p[2] * z > 0 && p[0] * x > 0.02);
            expect(arm.some(p => p[1] > STRAP.y + 0.05)).toBe(true);
            expect(arm.some(p => p[1] < STRAP.y - 0.05)).toBe(true);
          }
        }
        const belly = all.filter(of(LACQUERED));
        expect(belly.length).toBeGreaterThan(0);
        // On the belly alone, under where the straps cross.
        expect(belly.every(p => p[2] < 0.06 && p[1] < STRAP.y)).toBe(true);
        expect(Math.min(...belly.map(p => p[1]))).toBeLessThan(BELLY_BANDS.y + 0.02);
        const without = worn(build, lod, false, COVER.ALL & ~COVER.CHEST);
        expect(without.some(p => (of(LEATHER)(p) && p[1] > 0.8) || of(LACQUERED)(p))).toBe(false);
        expect(without.some(of(BORDER))).toBe(true);
      });
    }
  }
});
