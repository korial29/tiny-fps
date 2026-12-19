// The route escort's VIP walks (vip/route.ts) on the maps the conquest's uprisings play: the
// hand-made ones and each region's generated variants. Where a seed has none, the conquest draws
// deathmatch (conquest/escort.test.ts); here the maps that have one are counted.
import { describe, expect, it } from 'vitest';
import { MAPS } from '../maps';
import { generated, routed } from '.';

const REGIONS = Object.keys(MAPS);
const SEEDS = 24;

describe('the VIP’s route on the conquest’s maps', () => {
  for (const region of REGIONS) {
    it(`${region}: the hand-made map has one`, () => {
      expect(routed(MAPS[region])).toBe(true);
    });

    it(`${region}: the generated variants have one, over ${SEEDS} seeds`, () => {
      const without: number[] = [];
      for (let seed = 1; seed <= SEEDS; seed++) {
        const def = generated(region, seed * 7919);
        if (def && !routed(def)) {
          without.push(seed * 7919);
        }
      }
      expect(without).toEqual([]);
    });
  }
});
