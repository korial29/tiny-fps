import { describe, expect, it } from 'vitest';
import { problems } from '../../../../test/pickups';
import { MAIN, TERRITORIES } from '../../../client/conquest/data';
import { begin, rulesOf } from '../../../client/conquest/state';
import type { Conquest } from '../../../client/conquest/types';
import { BEACH } from '../../beach';
import { at } from '../../beach/ground';
import { ROLE } from '../../kit';
import { TEAM_TINT } from '../../map';
import { mapOf } from '../../maps';
import type { Brush } from '../../world';
import { generated } from '..';
import { faults } from '../validate';
import { FEATURE_FLOOR, LEAST, PALETTES, START } from './data';
import { beachOf } from '.';

/** The seeds the tests draw: a hundred of them. */
const SEEDS = Array.from({ length: 100 }, (_, k) => 1 + k * 7919);
const maps = SEEDS.map(s => [s, generated('landfall', s)!] as const);
const ZED = 250;
const DEBRIS_KINDS = ['container', 'panel', 'gear', 'crate'];

const same = (a: Brush, b: Brush) =>
  [0, 1, 2].every(
    k => Math.abs(a.min[k] - b.min[k]) < 1e-9 && Math.abs(a.max[k] - b.max[k]) < 1e-9,
  ) &&
  a.top === b.top &&
  a.side === b.side &&
  !!a.ghost === !!b.ghost &&
  (a.tint === b.tint ||
    (a.tint === TEAM_TINT[0] && b.tint === TEAM_TINT[1]) ||
    (a.tint === TEAM_TINT[1] && b.tint === TEAM_TINT[0]));

describe('a generated Landfall', () => {
  it('draws a map for every seed, the same one from the same seed, and a different one from another', () => {
    for (const [s, def] of maps) {
      expect(def, `seed ${s}`).toBeDefined();
    }
    expect(generated('landfall', 99)).toBe(generated('landfall', 99));
    // Drawn again from scratch, a seed gives an equal map: the host's and the clients' agree.
    expect(JSON.stringify(beachOf(SEEDS[3]))).toBe(JSON.stringify(beachOf(SEEDS[3])));
    const layouts = new Set(maps.map(([, d]) => JSON.stringify(d.cove!.rocks)));
    expect(layouts.size).toBeGreaterThan(95);
    const heights = new Set(maps.map(([, d]) => d.relief!.at(60, 170).toFixed(3)));
    expect(heights.size).toBeGreaterThan(50);
  });

  it('gives no seed a bare field: rocks, debris and a score of the floor or nearly', () => {
    let full = 0;
    for (const [s, def] of maps) {
      const { rocks, pieces } = def.cove!;
      // Red's debris: the field's pieces between the centre line and the camp's front.
      const debris = pieces.filter(p => {
        const z = (p.min[2] + p.max[2]) / 2;
        return DEBRIS_KINDS.includes(p.kind) && z >= ZED / 2 && z < 205;
      });
      expect(rocks.length, `seed ${s}`).toBeGreaterThanOrEqual(LEAST.rocks - 1);
      expect(debris.length, `seed ${s}`).toBeGreaterThanOrEqual(LEAST.pieces - 1);
      const score =
        rocks.reduce((t, [, , R, H]) => t + R * H, 0) +
        debris.reduce(
          (t, { min, max }) =>
            t + (((max[0] - min[0]) * (max[2] - min[2])) / 4) * Math.min(max[1] - min[1], 3),
          0,
        );
      expect(score, `seed ${s}`).toBeGreaterThanOrEqual(0.7 * FEATURE_FLOOR);
      full += +(
        score >= FEATURE_FLOOR &&
        rocks.length >= LEAST.rocks &&
        debris.length >= LEAST.pieces
      );
    }
    expect(full).toBeGreaterThanOrEqual(90);
  });

  it('keeps the rocks, debris and palms off the camp, where the spawns and flags are', () => {
    for (const [s, def] of maps) {
      for (const [x, z, R] of def.cove!.rocks) {
        expect(z + R, `seed ${s}`).toBeLessThan(204);
        expect(Math.hypot(x - START[0], z - START[1]), `seed ${s}`).toBeGreaterThan(R + 3);
      }
      for (const p of def.cove!.pieces.filter(p =>
        ['container', 'panel', 'gear'].includes(p.kind),
      )) {
        const z = (p.min[2] + p.max[2]) / 2;
        expect(Math.min(z, ZED - z), `seed ${s}`).toBeLessThan(201);
      }
    }
  });

  it('passes nearly every seed as drawn: a failing one gives way to the next', () => {
    // Half the seeds: each costs about 0.3 s here and the full hundred ran past the default 60 s
    // on a loaded CI shard.
    const some = SEEDS.slice(0, 50);
    const fit = some.filter(s => {
      const d = beachOf(s);
      return d && !faults(d).length;
    });
    expect(fit.length).toBeGreaterThanOrEqual(47);
  });

  it("keeps the hand-made map's camps, headlands, forest and bunker, without its wreck, a plain seed with its buggies", () => {
    for (const [s, def] of maps.slice(0, 10)) {
      // A forest seed's flags and spawns stand in its home clearings (forest/forest.test.ts).
      if (!def.cove!.walked) {
        expect(
          def.teams.map(t => [t.base, t.spawns]),
          `seed ${s}`,
        ).toEqual(BEACH.teams.map(t => [t.base, t.spawns]));
      }
      expect(def.station, `seed ${s}`).toBe(BEACH.station);
      expect(def.relief!.bound).toEqual(BEACH.relief!.bound);
      // A plain seed's buggies with their roads (buggy.test.ts), a forest seed's none.
      expect(def.rovers ?? [], `seed ${s}`).toEqual(def.drives ? BEACH.rovers : []);
      expect(!def.drives || !def.cove!.walked, `seed ${s}`).toBe(true);
      expect(
        def.cove!.pieces.some(p => ['skin', 'deck', 'wingpiece', 'fallen'].includes(p.kind)),
      ).toBe(false);
      // Past the field, the hand-made ground: the camp, the forest, the headland, the lagoon.
      for (const [x, z] of [
        [60, 220],
        [100, 160],
        [70, 245],
        [10, 170],
        [150, 125],
      ]) {
        expect(def.relief!.at(x, z), `seed ${s} at ${x}, ${z}`).toBeCloseTo(at(x, z), 6);
      }
    }
  });

  it('takes its light and colours from one of the palettes, several over the seeds, and keeps the team colours', () => {
    const used = new Set(maps.map(([, def]) => PALETTES.findIndex(p => p.sky === def.sky)));
    expect(used.has(-1)).toBe(false);
    expect(used.size).toBeGreaterThanOrEqual(5);
    for (const [s, def] of maps) {
      const p = PALETTES.find(p => p.sky === def.sky)!;
      expect(def.cove!.sand, `seed ${s}`).toBe(p.sand);
      expect(def.cove!.sea, `seed ${s}`).toBe(p.sea);
      expect(Math.hypot(...def.sun.dir), `seed ${s}`).toBeCloseTo(1, 9);
      expect(def.tints).toBe(BEACH.tints);
    }
  });

  it("paints every team-coloured brush on blue's half blue, and red's red", () => {
    const [RED, BLUE] = TEAM_TINT;
    for (const [s, def] of maps) {
      for (const b of def.brushes.filter(b => b.tint === RED || b.tint === BLUE)) {
        const blue = b.max[2] <= ZED / 2;
        expect(b.tint, `seed ${s}: ${JSON.stringify([b.min, b.max])}`).toBe(blue ? BLUE : RED);
      }
    }
  });

  it('mirrors every brush, pack and its relief across its centre line', () => {
    for (const [s, def] of maps.slice(0, 30)) {
      for (const [i, b] of def.brushes.entries()) {
        const t: Brush = {
          ...b,
          min: [b.min[0], b.min[1], ZED - b.max[2]],
          max: [b.max[0], b.max[1], ZED - b.min[2]],
        };
        expect(
          def.brushes.some(c => same(c, t)),
          `seed ${s}, brush ${i}`,
        ).toBe(true);
      }
      const flip = ([x, y, z]: number[]) => [x, y, ZED - z];
      const key = (p: number[]) => p.map(v => v.toFixed(6)).join();
      for (const l of [def.packs!, def.ammo!, def.cells!, def.vests!]) {
        expect(l.map(p => key(flip(p))).sort(), `seed ${s}`).toEqual(l.map(key).sort());
      }
      for (const [x, z] of [
        [40, 170],
        [66, 190],
        [20, 140],
      ]) {
        expect(def.relief!.at(x, ZED - z), `seed ${s}`).toBe(def.relief!.at(x, z));
      }
    }
  });

  it('stands its packs on tops or on the sand, clear of brushes', () => {
    for (const [s, def] of maps.slice(0, 25)) {
      expect(problems(def), `seed ${s}`).toEqual([]);
    }
  });

  // Catches a large regression, not small drift: shared CI runners measured 169 to 259 ms a seed
  // under shard load (2026-12-17), against about 57 ms locally.
  it('draws a seed well within a second or two', () => {
    // The median of ten draws: a loaded CI shard stalls a few of them, never most.
    const times = SEEDS.slice(0, 10).map(s => {
      const t = performance.now();
      beachOf(s + 1);
      return performance.now() - t;
    });
    times.sort((a, b) => a - b);
    // About 150 ms here, 700 to 800 ms on a loaded CI shard (the forest seeds draw more).
    expect(times[5]).toBeLessThan(1500);
  });
});

describe('Landfall in the conquest', () => {
  it('plays the hand-made map on Driftwood Cove, a map drawn from its seed on the other territories', () => {
    const c = begin(ROLE.MARINE, 3, 5);
    const beach = TERRITORIES.filter(t => t.region === 'landfall');
    expect(beach.length).toBeGreaterThan(1);
    for (const t of beach) {
      for (const mode of ['ctf', 'deathmatch', 'survival'] as const) {
        const f: Conquest = {
          ...c,
          phase: 'fight',
          pending: { territory: t.id, kind: 'attack', mode },
        };
        const r = rulesOf(f)!;
        const def = mapOf(r.map, r.mode, r.seed);
        if (MAIN.has(t.id)) {
          expect(t.id).toBe('driftwood-cove');
          expect(def).toBe(BEACH);
        } else {
          expect(def, t.id).toBe(generated('landfall', r.seed!));
        }
      }
    }
  });
});
