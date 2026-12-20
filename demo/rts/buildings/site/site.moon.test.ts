// The buildings on Tranquility (relief.ts, lot 4, 2026-12-20): on the hand-made crater, played as
// in survival, and on its generated variants, each on its slab, B on a deck across the rille, the
// three reached alike from both landing zones.
import { describe, expect, it } from 'vitest';
import { MAPS, mapOf } from '../../../../src/shared/maps';
import { MOON_SURVIVAL } from '../../../../src/shared/moon';
import { navOf, path } from '../../../../src/shared/nav';
import { ground } from '../../../../src/shared/relief';
import { build } from '../../../../src/shared/world';
import type { WorldDef } from '../../../../src/shared/world';
import { problems as pickupProblems } from '../../../../test/pickups';
import { inside as inPoint, pointsOf } from '../../points';
import { landingOf } from '../../reinforce';
import { boxesOf } from '../brushes';
import { siteIn, tacticsFor } from './brushes';
import { SLAB_LIFT, SLAB_STEP } from './data';
import { boxAt } from './place';
import { timeOf } from './search';

/** The seeds weighed, and those search.ts finds no fair room on (2026-12-20), which play the bare points. */
const SEEDS = Array.from({ length: 12 }, (_, k) => k + 1);
const BARE = [9, 10];
/** As site.test.ts: a share of the longer time, or SLACK seconds, whichever is more. */
const [FAIR, SLACK] = [0.12, 0.75];

const drawn = new Map<number, WorldDef>();
const variant = (seed: number) => {
  let d = drawn.get(seed);
  if (!d) {
    drawn.set(seed, (d = mapOf('tranquility', 'ctf', seed)));
  }
  return d;
};
const MAPS_WEIGHED: [string, () => WorldDef][] = [
  ['hand-made', () => MAPS.tranquility],
  ...SEEDS.filter(s => !BARE.includes(s)).map((s): [string, () => WorldDef] => [
    `seed ${s}`,
    () => variant(s),
  ]),
];

describe('the buildings on Tranquility', () => {
  it('stand on the hand-made crater, played without its ships and station, where the shots cameras look', () => {
    const def = tacticsFor('tranquility', MAPS.tranquility);
    expect(tacticsFor('tranquility', MAPS.tranquility)).toBe(def);
    expect(def.of).toBe(MOON_SURVIVAL);
    expect(def.ships).toBeUndefined();
    expect(def.station).toBeUndefined();
    const site = siteIn(def)!;
    // scripts/shots/cameras/rts-moon.mjs frames them there.
    const at = [
      [57, 0.21, 184],
      [14, 0.1, 140],
      [51, 0.31, 97],
    ];
    site.placed.forEach((p, i) => p.at.forEach((v, k) => expect(v).toBeCloseTo(at[i][k], 2)));
  });

  it('find room on every seed weighed but the bare ones, which play the points between the bases', () => {
    for (const s of SEEDS) {
      const plain = variant(s);
      const def = tacticsFor('tranquility', plain);
      expect(!siteIn(def), `seed ${s}`).toBe(BARE.includes(s));
      expect(def.of ?? def, `seed ${s}`).toBe(plain);
    }
  });

  it.each(MAPS_WEIGHED)(
    '%s: each on its slab, into nothing of the map, B on a deck across the rille',
    (_, plainOf) => {
      const plain = plainOf();
      const def = tacticsFor('tranquility', plain);
      const site = siteIn(def)!;
      const own = def.of!;
      const w = build(own);
      const { hole } = own.relief!;
      expect(site.slabs).toHaveLength(3);
      site.placed.forEach((p, i) => {
        const [lo, hi] = site.slabs![i];
        // Its top the building's floor, over the highest ground under it, a step over the lowest.
        expect(hi[1]).toBeCloseTo(p.at[1], 6);
        let [top, low] = [-Infinity, Infinity];
        for (let x = lo[0]; x <= hi[0]; x += 0.5) {
          for (let z = lo[2]; z <= hi[2]; z += 0.5) {
            const g = ground(w, x, z);
            if (Number.isFinite(g)) {
              [top, low] = [Math.max(top, g), Math.min(low, g)];
            }
          }
        }
        expect(hi[1] - top).toBeGreaterThanOrEqual(SLAB_LIFT - 0.011);
        expect(hi[1] - low).toBeLessThanOrEqual(SLAB_STEP + 1e-6);
        for (const box of boxesOf(i, p.form).map(b => boxAt(i, p, b))) {
          expect(box[0][0]).toBeGreaterThanOrEqual(lo[0] - 1e-6);
          expect(box[1][0]).toBeLessThanOrEqual(hi[0] + 1e-6);
          expect(box[0][2]).toBeGreaterThanOrEqual(lo[2] - 1e-6);
          expect(box[1][2]).toBeLessThanOrEqual(hi[2] + 1e-6);
          expect(box[0][1]).toBeGreaterThanOrEqual(p.at[1] - 1e-6);
        }
        // Nothing of the map stands up under the slab or over it (its buried floors aside).
        const into = own.brushes.filter(
          b =>
            [0, 2].every(k => b.min[k] < hi[k] - 1e-6 && lo[k] < b.max[k] - 1e-6) &&
            b.max[1] > low + 0.02 &&
            b.min[1] < hi[1] + 10,
        );
        expect(into, `building ${i}`).toEqual([]);
      });
      const b = site.placed[1];
      expect(b.at[2]).toBe(140);
      expect([0, 2]).toContain(b.turn);
      expect(site.slabs![1][0][2]).toBeLessThan(hole[1]);
      expect(site.slabs![1][1][2]).toBeGreaterThan(hole[3]);
      expect(pickupProblems(def)).toEqual([]);
    },
  );

  it.each(MAPS_WEIGHED)(
    '%s: reaches each point from both landing zones in comparable times',
    (_, plainOf) => {
      const def = tacticsFor('tranquility', plainOf());
      const w = build(def);
      const points = pointsOf('tranquility', w);
      const t = [0, 1].map(team =>
        points.map(p => {
          const steps = path(navOf(w), w, landingOf(w, team), p.at);
          const [x, y, z] = steps.at(-1)!.to;
          expect(Math.hypot(x - p.at[0], z - p.at[2])).toBeLessThan(1);
          expect(inPoint(p, { team, x, y, z, down: 0 })).toBe(true);
          return timeOf(navOf(w), w, landingOf(w, team), p.at);
        }),
      );
      const fair = (a: number, b: number) => Math.abs(a - b) / Math.max(a, b, SLACK / FAIR);
      expect(fair(t[0][0], t[1][2]), `${t}`).toBeLessThan(FAIR);
      expect(fair(t[0][2], t[1][0]), `${t}`).toBeLessThan(FAIR);
      expect(fair(t[0][1], t[1][1]), `${t}`).toBeLessThan(FAIR);
    },
  );
});
