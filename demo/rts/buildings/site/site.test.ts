import { describe, expect, it } from 'vitest';
import { MAPS, mapOf } from '../../../../src/shared/maps';
import { navOf, path } from '../../../../src/shared/nav';
import { build } from '../../../../src/shared/world';
import type { WorldDef } from '../../../../src/shared/world';
import { problems as pickupProblems } from '../../../../test/pickups';
import { POINT_R } from '../../../../src/shared/tactics/data';
import { inside as inPoint, pointsOf } from '../../../../src/shared/tactics/points';
import { landingOf } from '../../../../src/shared/tactics/reinforce';
import { boxesOf, tacticsOf } from '../../../../src/shared/tactics/buildings/brushes';
import { fixedParts } from '../mesh';
import { pad } from '../pad';
import { plant } from '../plant';
import { relay } from '../relay';
import { siteIn, tacticsFor } from '../../../../src/shared/tactics/buildings/site/brushes';
import { FORMS, PIVOTS } from '../../../../src/shared/tactics/buildings/site/data';
import { level } from '../../../../src/shared/tactics/buildings/site/ground';
import { boxAt } from '../../../../src/shared/tactics/buildings/site/place';
import { timeOf } from '../../../../src/shared/tactics/buildings/site/search';

/** The seeds whose variants must carry the buildings (variant.test.ts plays 1 to 3; site.wide.test.ts weighs more). */
const SEEDS = Array.from({ length: 12 }, (_, k) => k + 1);
/**
 * The most a side's nav time to a point may differ from the other side's to its twin (A against
 * C, B against B): a share of the longer, or SLACK seconds (5 m of running, under a tenth of the
 * 8 s capture), whichever is more.
 */
const [FAIR, SLACK] = [0.12, 0.75];

/** Each seed's variant drawn once: tacticsFor() builds a variant's site once, by its definition. */
const drawn = new Map<number, WorldDef>();
const variant = (seed: number) => {
  let d = drawn.get(seed);
  if (!d) {
    drawn.set(seed, (d = mapOf('highline', 'ctf', seed)));
  }
  return d;
};

describe('the buildings on generated Highlines', () => {
  it.each(SEEDS)('stand on variant %i, each over one floor, into nothing of the map', seed => {
    const plain = variant(seed);
    const def = tacticsFor('highline', plain);
    const site = siteIn(def)!;
    expect(site, `seed ${seed}`).toBeDefined();
    expect(def.of).toBe(plain);
    // The variant itself left as it is, and built once.
    expect(tacticsFor('highline', plain)).toBe(def);
    expect(plain.brushes.some(b => b.ghost)).toBe(false);
    const w = build(plain);
    const kept = def.brushes.filter(b => !b.ghost);
    site.placed.forEach((p, i) => {
      for (const box of boxesOf(i, p.form).map(b => boxAt(i, p, b))) {
        // On the floor: what stands on the pivot's height has the variant's floor under all of it.
        if (Math.abs(box[0][1] - p.at[1]) < 1e-6) {
          expect(level(w, box, p.at[1]), `seed ${seed}, building ${i}, ${box}`).toBe(true);
        }
        const into = kept.filter(b =>
          [0, 1, 2].every(k => b.min[k] < box[1][k] - 1e-6 && box[0][k] < b.max[k] - 1e-6),
        );
        expect(into, `seed ${seed}, building ${i} into the map`).toEqual([]);
      }
    });
  });

  it.each(SEEDS)(
    'keeps variant %i its own mirror, its pick-ups and racks right, B on the line',
    seed => {
      const plain = variant(seed);
      const def = tacticsFor('highline', plain);
      const site = siteIn(def)!;
      const [red, blue] = def.teams.map(t => t.base);
      const length = red[2] + blue[2];
      expect(site.placed[1].at[2]).toBe(length / 2);
      expect([0, 2]).toContain(site.placed[1].turn);
      expect(pickupProblems(def)).toEqual([]);
      // What goes, goes with its twin; what moves, moves with it.
      const gone = plain.brushes.filter((_, k) => site.cleared.includes(k));
      for (const b of gone) {
        expect(
          gone.some(o => o.min[0] === b.min[0] && Math.abs(o.min[2] - (length - b.max[2])) < 1e-6),
        ).toBe(true);
      }
      const all = (d: WorldDef) => [
        ...(d.packs ?? []),
        ...(d.ammo ?? []),
        ...(d.cells ?? []),
        ...(d.vests ?? []),
      ];
      for (const q of all(def)) {
        expect(
          all(def).some(o => o[0] === q[0] && Math.abs(o[2] - (length - q[2])) < 1e-6),
          `seed ${seed}: ${q} has no twin`,
        ).toBe(true);
      }
      const [r, b] = def.teams;
      for (const k of ['rail', 'rifle', 'flak', 'rocket'] as const) {
        expect(b[k]![0]).toBeCloseTo(r[k]![0]);
        expect(b[k]![2]).toBeCloseTo(length - r[k]![2]);
      }
    },
  );

  it.each(SEEDS)(
    'reaches each point of variant %i from both landing zones in comparable times',
    seed => {
      const def = tacticsFor('highline', variant(seed));
      const w = build(def);
      const points = pointsOf('highline', w);
      expect(points.map(p => p.at)).toEqual(siteIn(def)!.placed.map((_, i) => points[i].at));
      const t = [0, 1].map(team =>
        points.map(p => {
          const steps = path(navOf(w), w, landingOf(w, team), p.at);
          const [x, y, z] = steps.at(-1)!.to;
          expect(Math.hypot(x - p.at[0], z - p.at[2]), `seed ${seed}`).toBeLessThan(1);
          expect(inPoint(p, { team, x, y, z, down: 0 })).toBe(true);
          return timeOf(navOf(w), w, landingOf(w, team), p.at);
        }),
      );
      const fair = (a: number, b: number) => Math.abs(a - b) / Math.max(a, b, SLACK / FAIR);
      // Red to A against blue to C, red to C against blue to A, both to B.
      expect(fair(t[0][0], t[1][2]), `seed ${seed}: ${t}`).toBeLessThan(FAIR);
      expect(fair(t[0][2], t[1][0]), `seed ${seed}: ${t}`).toBeLessThan(FAIR);
      expect(fair(t[0][1], t[1][1]), `seed ${seed}: ${t}`).toBeLessThan(FAIR);
    },
  );

  it('draws each form inside its envelope, and Highline’s own as before', () => {
    const bounds = (build: (out: number[]) => void) => {
      const v: number[] = [];
      build(v);
      const lo = [Infinity, Infinity, Infinity];
      const hi = [-Infinity, -Infinity, -Infinity];
      for (let k = 0; k < v.length; k += 10) {
        for (const d of [0, 1, 2]) {
          lo[d] = Math.min(lo[d], v[k + d]);
          hi[d] = Math.max(hi[d], v[k + d]);
        }
      }
      return [lo, hi];
    };
    const meshes = [
      [(out: number[]) => relay(out)],
      [(out: number[]) => plant(out, false, true), (out: number[]) => plant(out, false, false)],
      [(out: number[]) => pad(out, true), (out: number[]) => pad(out, false)],
    ];
    FORMS.forEach((forms, i) =>
      forms.forEach(({ env }, f) => {
        const [lo, hi] = bounds(meshes[i][f]);
        for (const d of [0, 1, 2]) {
          expect(lo[d], `building ${i} form ${f}`).toBeGreaterThanOrEqual(env[0][d] - 1e-6);
          expect(hi[d], `building ${i} form ${f}`).toBeLessThanOrEqual(env[1][d] + 1e-6);
        }
        // Its point's ring reaches its building.
        const [px, , pz] = PIVOTS[i];
        const gap = Math.min(
          ...boxesOf(i, f).map(([lo, hi]) =>
            Math.hypot(Math.max(lo[0] - px, 0, px - hi[0]), Math.max(lo[2] - pz, 0, pz - hi[2])),
          ),
        );
        expect(gap, `building ${i} form ${f}`).toBeLessThan(POINT_R);
      }),
    );
    expect(tacticsFor('highline', MAPS.highline)).toBe(tacticsOf(MAPS.highline));
    expect(siteIn(tacticsOf(MAPS.highline))).toBeUndefined();
    expect(fixedParts().length).toBe(313_740);
  });
});
