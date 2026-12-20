// The buildings on Landfall's generated variants (relief.ts, lot 5, 2026-12-20): each on a concrete
// plinth on dry sand, stepped down to it on its low sides, none in the water nor at its edge, the
// three reached alike from both landing zones; the hand-made beach, the Hunter's capital, keeps
// its bare points (it plays the assault). Which seeds have them: site.beach.test.ts.
import { describe, expect, it } from 'vitest';
import { mapOf } from '../../../../src/shared/maps';
import { navOf, path } from '../../../../src/shared/nav';
import { ground } from '../../../../src/shared/relief';
import { build } from '../../../../src/shared/world';
import type { WorldDef } from '../../../../src/shared/world';
import { problems as pickupProblems } from '../../../../test/pickups';
import { inside as inPoint, pointsOf } from '../../points';
import { landingOf } from '../../reinforce';
import { boxesOf } from '../brushes';
import { siteIn, tacticsFor } from './brushes';
import { BARE_R, DRY, OFF_LINE, SHORE, SLAB_LIFT, SLAB_STEP, STEPS, TREAD } from './data';
import { boxAt, grown, pointOf } from './place';
import { offRect } from './ground';
import { timeOf } from './search';

/** The seeds weighed, and those search.ts finds no fair room on (2026-12-20), which play the bare points. */
const SEEDS = Array.from({ length: 12 }, (_, k) => k + 1);
// The main session, 2026-12-20, fairness on nav times: B off the line, A and C not mirrors, the
// field's debris cleared with its twin, three steps took it from 8 bare seeds to 4 (the helipad
// finds no dry room between the lanes, the trees and the boulders on blue's half within its band);
// then the two that fit stand and the third is a bare point (PART). Bare: seed 5 (no fair room for
// B nor C) and seed 9 (its only room for A took the container the armour stands on).
const BARE = [5, 9];
// (Which keep a bare point among their buildings: site.beach.test.ts.)
/** As site.test.ts: a share of the longer time, or SLACK seconds, whichever is more. */
const [FAIR, SLACK] = [0.12, 0.75];

const drawn = new Map<number, WorldDef>();
const variant = (seed: number) => {
  let d = drawn.get(seed);
  if (!d) {
    drawn.set(seed, (d = mapOf('landfall', 'ctf', seed)));
  }
  return d;
};
const SITED: [string, () => WorldDef][] = SEEDS.filter(s => !BARE.includes(s)).map(
  (s): [string, () => WorldDef] => [`seed ${s}`, () => variant(s)],
);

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

describe('the buildings on Landfall, where they stand', () => {
  it('stand on seed 1 where the shots cameras look', () => {
    const site = siteIn(tacticsFor('landfall', variant(1)))!;
    // Their points: scripts/shots/cameras/rts-beach.mjs frames them there.
    const at = [
      [69, 3.1, 173],
      [72, 2.9, 125],
      [72, 4, 73],
    ];
    site.placed.forEach((p, i) =>
      pointOf(i, p).forEach((v, k) => expect(v).toBeCloseTo(at[i][k], 0)),
    );
  });

  it.each(SITED)(
    '%s: each on a plinth on dry sand, its steps down to it, into nothing of the map',
    (_, plainOf) => {
      const plain = plainOf();
      const def = tacticsFor('landfall', plain);
      const site = siteIn(def)!;
      const own = def.of!;
      const w = build(own);
      const sea = own.water!;
      expect(site.plinths).toBe(true);
      expect(site.slabs).toHaveLength(3);
      // The buildings apart, a bare point clear of both (BARE_R of dry sand round it): one at most.
      expect((site.bare ?? []).length).toBeLessThanOrEqual(1);
      const bare = site.bare?.[0];
      const envs = site.placed.map((p, i) => (i === bare ? undefined : grown(i, p)));
      envs.forEach((u, i) =>
        envs.forEach((v, j) => {
          if (u && v && i < j) {
            const apart =
              u[1][0] <= v[0][0] || v[1][0] <= u[0][0] || u[1][2] <= v[0][2] || v[1][2] <= u[0][2];
            expect(apart, `buildings ${i} and ${j}`).toBe(true);
          }
        }),
      );
      if (bare !== undefined) {
        const [x, , z] = site.placed[bare].at;
        envs.forEach(e => e && expect(offRect(e, x, z)).toBeGreaterThan(BARE_R));
        expect(site.slabs![bare]).toEqual([site.placed[bare].at, site.placed[bare].at]);
      }
      site.placed.forEach((p, i) => {
        if (i === bare) {
          return;
        }
        const [lo, hi] = site.slabs![i];
        expect(hi[1]).toBeCloseTo(p.at[1], 6);
        const { top } = spanOf(w, lo[0], lo[2], hi[0], hi[2]);
        expect(hi[1] - top).toBeGreaterThanOrEqual(SLAB_LIFT - 0.011);
        for (const box of boxesOf(i, p.form).map(b => boxAt(i, p, b))) {
          expect(box[0][0]).toBeGreaterThanOrEqual(lo[0] - 1e-6);
          expect(box[1][0]).toBeLessThanOrEqual(hi[0] + 1e-6);
          expect(box[0][2]).toBeGreaterThanOrEqual(lo[2] - 1e-6);
          expect(box[1][2]).toBeLessThanOrEqual(hi[2] + 1e-6);
        }
        // Its steps: each under the slab, SLAB_STEP lower than the one above, out TREAD at most.
        const steps = site.steps!.filter(
          s =>
            s[0][0] <= lo[0] + 0.06 &&
            s[1][0] >= hi[0] - 0.06 &&
            s[0][2] <= lo[2] + 0.06 &&
            s[1][2] >= hi[2] - 0.06,
        );
        expect(steps.length).toBeLessThanOrEqual(STEPS);
        const outer = [lo[0], lo[2], hi[0], hi[2]];
        steps.forEach((s, k) => {
          expect(s[1][1]).toBeCloseTo(hi[1] - (k + 1) * SLAB_STEP, 6);
          expect(lo[0] - s[0][0]).toBeLessThanOrEqual((k + 1) * TREAD + 1e-6);
          outer[0] = Math.min(outer[0], s[0][0]);
          outer[1] = Math.min(outer[1], s[0][2]);
          outer[2] = Math.max(outer[2], s[1][0]);
          outer[3] = Math.max(outer[3], s[1][2]);
        });
        // The last edge a body steps up within SLAB_STEP of the sand by it, on every side.
        const last = steps.length ? steps[steps.length - 1][1][1] : hi[1];
        // (The sand along its outer edge, a tread wide: a hollow under the slab is covered.)
        const [o0, o1, o2, o3] = outer;
        const low = Math.min(
          spanOf(w, o0, o1, o0 + TREAD, o3).low,
          spanOf(w, o2 - TREAD, o1, o2, o3).low,
          spanOf(w, o0, o1, o2, o1 + TREAD).low,
          spanOf(w, o0, o3 - TREAD, o2, o3).low,
        );
        expect(last - low, `building ${i}`).toBeLessThanOrEqual(SLAB_STEP + 1e-6);
        // Dry sand under it all and SHORE round it.
        const wet = spanOf(
          w,
          outer[0] - SHORE,
          outer[1] - SHORE,
          outer[2] + SHORE,
          outer[3] + SHORE,
        );
        expect(wet.low, `building ${i} by the water`).toBeGreaterThanOrEqual(sea + DRY);
        // Nothing of the map stands up into the plinth or its steps, or over them, but the
        // debris it takes the place of (cleared, with its twin).
        const into = own.brushes.filter(
          (b, k) =>
            !site.cleared.includes(k) &&
            b.min[0] < outer[2] - 1e-6 &&
            outer[0] < b.max[0] - 1e-6 &&
            b.min[2] < outer[3] - 1e-6 &&
            outer[1] < b.max[2] - 1e-6 &&
            b.max[1] > low + 0.02 &&
            b.min[1] < hi[1] + 10,
        );
        expect(into, `building ${i}`).toEqual([]);
      });
      // B within OFF_LINE of the line, A on red's side of it, C on blue's (the main session,
      // 2026-12-20, fairness on nav times: their times weigh them, below).
      const [a, b, c] = site.placed;
      expect(Math.abs(b.at[2] - 125)).toBeLessThanOrEqual(OFF_LINE);
      expect(a.at[2]).toBeGreaterThan(b.at[2]);
      expect(c.at[2]).toBeLessThan(b.at[2]);
      expect(pickupProblems(def)).toEqual([]);
    },
  );

  it.each(SITED)(
    '%s: reaches each point from both landing zones in comparable times',
    (_, plainOf) => {
      const def = tacticsFor('landfall', plainOf());
      const w = build(def);
      const points = pointsOf('landfall', w);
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

describe("the field's debris a building takes the place of", () => {
  it.each(SITED)(
    '%s: goes with its twin, from the brushes and the drawn pieces alike',
    (_, plainOf) => {
      const plain = plainOf();
      const def = tacticsFor('landfall', plain);
      const site = siteIn(def)!;
      const same = (a: readonly number[], b: readonly number[]) =>
        a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
      const mid = (plain.teams[0].base[2] + plain.teams[1].base[2]) / 2;
      for (const k of site.cleared) {
        const b = plain.brushes[k];
        // Its twin across the line is cleared too.
        const twin = site.cleared.some(j => {
          const t = plain.brushes[j];
          return (
            same([t.min[0], t.min[1], 2 * mid - t.max[2]], b.min) &&
            same(t.max.slice(0, 2), b.max.slice(0, 2))
          );
        });
        expect(twin, `brush ${k}`).toBe(true);
        // A piece of the field, gone from what the scenery draws.
        expect(plain.cove!.pieces.some(p => same(p.min, b.min) && same(p.max, b.max))).toBe(true);
        expect(def.cove!.pieces.some(p => same(p.min, b.min) && same(p.max, b.max))).toBe(false);
      }
    },
  );
});
