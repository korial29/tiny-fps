import { describe, expect, it } from 'vitest';
import { LEATHER, POLISHED } from '../../armor/data/ninja';
import { COVER } from '../../armor/regions/types';
import { armor } from '../../armor/wear';
import { sew } from '../../fatigues/sew';
import { STRIDE } from '../../mesh';
import { rest, solve } from '../../rig';
import { palette } from '../../skin/head';
import { body, skin } from '../../skin/pose';
import { ROLE } from '../../../shared/kit';
import { LIMB } from '../../../shared/types';
import { hold } from '../../soldier/kit.setup';
import { soldier } from '../../soldier/draw';
import { GARB } from './data';
import { garb, garbCut, garbTrunk, garbUnder } from './garb';
import { whole } from '../../shape/slices';

/** The colours of the armour of `cover` cut out of the body under his clothes, a corner each: [y, r, g, b]. */
const worn = (build: number, lod: number, bare: boolean, cover: number = COVER.ALL) => {
  const s = garbUnder(garb(lod, build));
  const out: number[] = [];
  skin(out, s, solve(rest([0, 0, 0], 0, build)), palette([0.9, 0.2, 0.1]));
  const n = out.length;
  armor(out, 0, s, lod > 2, undefined, true, undefined, bare, undefined, false, false, cover);
  return Array.from({ length: (out.length - n) / STRIDE }, (_, i) => {
    const o = n + i * STRIDE;
    return [out[o + 1], out[o + 6], out[o + 7], out[o + 9]];
  });
};
const like = (rgb: number[]) => (p: number[]) =>
  Math.abs(p[2] / p[1] - rgb[1] / rgb[0]) < 1e-4 && Math.abs(p[3] / p[1] - rgb[2] / rgb[0]) < 1e-4;

describe("the ninja's trousers and sleeves (the user, 2026-12-25, on the archer of the Dictator's scene)", () => {
  for (const build of [0, 1]) {
    for (const lod of [0, 1, 3]) {
      const who = `${build ? 'on her' : 'on him'}, level ${lod}`;

      it(`straps light steel on the shins and the knees with the chest piece, none without armour, ${who}`, () => {
        const steel = worn(build, lod, false).filter(like(POLISHED));
        // Each knee's cap and each shin's guard, up to the ankle.
        expect(steel.some(p => p[0] > 0.48)).toBe(true);
        expect(steel.some(p => p[0] < 0.25)).toBe(true);
        expect(steel.every(p => p[0] < 0.6)).toBe(true);
        const straps = worn(build, lod, false).filter(p => like(LEATHER)(p) && p[0] < 0.5);
        expect(straps.length).toBeGreaterThan(0);
        for (const off of [
          worn(build, lod, true),
          worn(build, lod, false, COVER.ALL & ~COVER.LEGS),
        ]) {
          expect(off.some(p => p[0] < 0.6 && (like(POLISHED)(p) || like(LEATHER)(p)))).toBe(false);
        }
      });

      it(`sews cloth outside his skin, all finite, ${who}`, () => {
        const { v } = garb(lod, build);
        expect(v.every(Number.isFinite)).toBe(true);
        const { spots, under } = whole(sew(body(lod, build, true), lod, GARB, false));
        spots.forEach(({ p, n }, i) => {
          const d = p.reduce((m, x, j) => m + (x - under[i][j]) * n[j], 0);
          expect(d).toBeGreaterThan(-0.004);
        });
      });
    }

    it(`cuts a limb off in its cloth, a head with its whole face, ${build ? 'her' : 'him'}`, () => {
      const [rest1, leg] = garbCut(1, LIMB.LEG_L, build);
      expect(new Set(leg.l)).toEqual(new Set([LIMB.LEG_L]));
      expect(rest1.l!.includes(LIMB.LEG_L)).toBe(false);
      expect(garbTrunk(1, build).l!.every(l => l == LIMB.NONE || l == LIMB.HEAD)).toBe(true);
      expect(garbCut(1, LIMB.HEAD, build)[1].t.length).toBeGreaterThan(
        garb(1, build).l!.filter(l => l == LIMB.HEAD).length * 3,
      );
    });

    // What he took in his black suit and scales (2026-12-25, before the archer's outfit).
    it(`takes no more vertices than before, bare or armoured, ${build ? 'her' : 'him'}`, () => {
      const count = (lod: number, armored: boolean) => {
        const r = hold({}, 5);
        r.look = { role: ROLE.NINJA, body: build };
        r.build = build;
        const v: number[] = [];
        soldier(v, r, [0.9, 0.1, 0.1], lod, false, armored);
        return v.length / STRIDE;
      };
      for (const [lod, bare, clad] of [
        [0, 5784, 10650],
        [1, 43164, 61863],
        [3, 104736, 153936],
      ]) {
        expect(count(lod, false)).toBeLessThanOrEqual(bare);
        expect(count(lod, true)).toBeLessThanOrEqual(clad);
      }
    });
  }
});
