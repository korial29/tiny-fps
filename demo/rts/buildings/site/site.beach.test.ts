// The buildings on Landfall's generated variants (relief.ts, lot 5, 2026-12-20): each on a concrete
// plinth on dry sand, stepped down to it on its low sides, none in the water nor at its edge, the
// three reached alike from both landing zones; the hand-made beach, the Hunter's capital, keeps
// its bare points (it plays the assault). Their plinths and times: site.beach.times.test.ts.
import { describe, expect, it } from 'vitest';
import { MAPS, mapOf } from '../../../../src/shared/maps';
import { ground } from '../../../../src/shared/relief';
import { build } from '../../../../src/shared/world';
import type { WorldDef } from '../../../../src/shared/world';
import { pointsOf } from '../../points';
import { siteIn, tacticsFor } from './brushes';
import { DRY } from './data';

/** The seeds weighed, and those search.ts finds no fair room on (2026-12-20), which play the bare points. */
const SEEDS = Array.from({ length: 12 }, (_, k) => k + 1);
// The main session, 2026-12-20, fairness on nav times: B off the line, A and C not mirrors, the
// field's debris cleared with its twin, three steps took it from 8 bare seeds to 4 (the helipad
// finds no dry room between the lanes, the trees and the boulders on blue's half within its band);
// then the two that fit stand and the third is a bare point (PART). Bare: seed 5 (no fair room for
// B nor C) and seed 9 (its only room for A took the container the armour stands on).
const BARE = [5, 9];
/** The seeds whose C is a bare point, A and B standing. */
const PART = [4, 6];

const drawn = new Map<number, WorldDef>();
const variant = (seed: number) => {
  let d = drawn.get(seed);
  if (!d) {
    drawn.set(seed, (d = mapOf('landfall', 'ctf', seed)));
  }
  return d;
};

/** The lowest and highest ground over the box (x0, z0, x1, z1), every half metre. */
const spanOf = (w: ReturnType<typeof build>, x0: number, z0: number, x1: number, z1: number) => {
  let [top, low] = [-Infinity, Infinity];
  for (let x = x0; x <= x1 + 1e-6; x += 0.5) {
    for (let z = z0; z <= z1 + 1e-6; z += 0.5) {
      const g = ground(w, x, z);
      [top, low] = [Math.max(top, g), Math.min(low, g)];
    }
  }
  return { top, low };
};

describe('the buildings on Landfall', () => {
  it('leave the hand-made beach, the capital’s assault, as it is', () => {
    expect(tacticsFor('landfall', MAPS.landfall)).toBe(MAPS.landfall);
    expect(siteIn(MAPS.landfall)).toBeUndefined();
  });

  it.each(SEEDS.map(s => [s]))(
    'seed %s: finds room unless bare, which plays the points between the bases',
    s => {
      const plain = variant(s);
      const def = tacticsFor('landfall', plain);
      expect(!siteIn(def), `seed ${s}`).toBe(BARE.includes(s));
      expect(siteIn(def)?.bare, `seed ${s}`).toEqual(PART.includes(s) ? [2] : undefined);
      expect(def.of ?? def, `seed ${s}`).toBe(plain);
    },
  );

  it.each(SEEDS.map(s => [s]))('seed %s: every point on dry sand, out of the water’s edge', s => {
    const def = tacticsFor('landfall', variant(s));
    const w = build(def);
    for (const p of pointsOf('landfall', w)) {
      const { low } = spanOf(w, p.at[0] - 5, p.at[2] - 5, p.at[0] + 5, p.at[2] + 5);
      expect(low, `${p.at}`).toBeGreaterThanOrEqual(def.water! + DRY);
    }
  });
});
