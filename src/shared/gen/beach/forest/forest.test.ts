import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../../../test/pilot';
import { fly } from '../../../../../test/routes';
import { MID, ZED } from '../../../beach/constants';
import { EDGE } from '../../../beach/frame';
import { off, walkedIn } from '../../../beach/forest';
import { ground } from '../../../relief';
import type { Leg } from '../../../routes/legs';
import { build, type WorldDef } from '../../../world';
import { generated } from '../..';
import { PYRAMID, TERRACE } from './data';

/** The seeds the tests draw: a hundred of them, as routes.test.ts. */
const SEEDS = Array.from({ length: 100 }, (_, k) => 1 + k * 7919);
const woods = SEEDS.map(s => [s, generated('landfall', s)!] as const).filter(
  ([, d]) => d.cove!.walked,
);

/** The pyramid's stair, read from the ruins: the blocks as wide as it across the centre line, from the ground up. */
const stairOf = (def: WorldDef) => {
  const w = PYRAMID.stair.half;
  const steps = def.cove!.ruins!.filter(
    // The shrine's roof is as wide, but a slab.
    b =>
      Math.abs(b[2] - (MID - w)) < 1e-6 &&
      Math.abs(b[5] - (MID + w)) < 1e-6 &&
      b[4] - b[1] > PYRAMID.shrine.roof + 0.1,
  );
  // The steps all end at the top's west edge; the plinth's block east of the tiers ends further.
  const edge = Math.min(...steps.map(b => b[3]));
  const stair = steps.filter(b => Math.abs(b[3] - edge) < 1e-6);
  return {
    foot: Math.min(...stair.map(b => b[0])),
    edge,
    top: Math.max(...stair.map(b => b[4])),
  };
};

describe("a generated Landfall's forest seeds", () => {
  // Two in three since 2026-12-18 (the user: the game played in the forest), a third before.
  it('draws about two seeds in three inland', () => {
    expect(woods.length).toBeGreaterThanOrEqual(52);
    expect(woods.length).toBeLessThanOrEqual(75);
  });

  it('stands the flags and the spawns in a home clearing among the trees, nearer each other than the camps', () => {
    for (const [s, def] of woods) {
      const walked = def.cove!.walked!;
      const [red, blue] = def.teams;
      // 172 m between the camps' flags; 120 to 140 between the homes'.
      const apart = red.base[2] - blue.base[2];
      expect(apart, `seed ${s}`).toBeGreaterThanOrEqual(110);
      expect(apart, `seed ${s}`).toBeLessThanOrEqual(140);
      for (const { base, spawns } of def.teams) {
        expect(base[0], `seed ${s}`).toBeGreaterThan(EDGE.east);
        for (const [x, , z] of [base, ...spawns]) {
          expect(off(x, z, walked), `seed ${s} at ${x}, ${z}`).toBe(0);
          // Within the home: its spawns no further than 12 m from its flag.
          expect(Math.hypot(x - base[0], z - base[2]), `seed ${s}`).toBeLessThan(12);
        }
      }
      expect(blue.base).toEqual([red.base[0], red.base[1], ZED - red.base[2]]);
    }
  });

  // The trees and the undergrowth stand only off the walked ground (client jungle/: 1.2 m and more
  // for a palm, 0.25 m for a fern), the forest's solid too: 2 m inside it, a flag and a spawn are
  // 3 m and more from any trunk, with nothing standing over the feet within 2 m (2026-12-18).
  it('stands every flag and spawn in the open: 2 m inside the walked ground, nothing taller than a step within 2 m', () => {
    for (const [s, def] of woods) {
      const walked = def.cove!.walked!;
      for (const { base, spawns } of def.teams) {
        for (const [x, y, z] of [base, ...spawns]) {
          for (let a = 0; a < 16; a++) {
            const [u, v] = [
              x + 2 * Math.cos((a * Math.PI) / 8),
              z + 2 * Math.sin((a * Math.PI) / 8),
            ];
            expect(walkedIn(u, v, walked), `seed ${s} round ${x}, ${z}`).toBe(true);
          }
          const near = def.brushes.filter(
            b =>
              b.min[0] < x + 2 &&
              b.max[0] > x - 2 &&
              b.min[2] < z + 2 &&
              b.max[2] > z - 2 &&
              b.max[1] > y + 0.5 &&
              b.min[1] < y + 2,
          );
          expect(
            near.map(b => [b.min, b.max]),
            `seed ${s} at ${x}, ${z}`,
          ).toEqual([]);
        }
      }
    }
  });

  it('gives every forest seed terraces of three tiers, each a vault over the last or a ledge, mirrored', () => {
    let ledges = 0;
    let count = 0;
    for (const [s, def] of woods) {
      // Red's climbs (blue's are their mirrors): the tops each leg lands on, low to high.
      const red = (def.jumps ?? []).filter((_, i) => i % 2 === 0);
      expect(red.length, `seed ${s}`).toBeGreaterThanOrEqual(1);
      count += red.length;
      for (const { from, legs } of red) {
        const tops = legs.map(l => l.y);
        expect(tops, `seed ${s}`).toHaveLength(3);
        // The first a vault from the ground at its face, each next a vault or a ledge over the last.
        expect(tops[0] - from[1], `seed ${s}`).toBeLessThanOrEqual(TERRACE.slope + 0.3);
        tops.slice(1).forEach((y, i) => {
          expect(y - tops[i], `seed ${s}`).toBeGreaterThan(0.5);
          expect(y - tops[i], `seed ${s}`).toBeLessThanOrEqual(TERRACE.ledge.rise[1] + 0.05);
        });
        ledges += legs[2].k === 'leap' ? 1 : 0;
        // Each tier a block of the ruins and its mirror, the leg landing on its top.
        for (const l of legs) {
          const [x, z] = l.k === 'go' ? l.to : l.k === 'leap' ? l.to : [0, 0];
          for (const zz of [z, ZED - z]) {
            const block = def.cove!.ruins!.find(
              b => b[0] < x && x < b[3] && b[2] < zz && zz < b[5] && Math.abs(b[4] - l.y) < 1e-9,
            );
            expect(block, `seed ${s}: a tier at ${x}, ${zz}`).toBeDefined();
          }
        }
      }
    }
    expect(count / woods.length).toBeGreaterThanOrEqual(1.5);
    expect(ledges).toBeGreaterThanOrEqual(20);
  });

  it("climbs every terrace with the real physics: a marine's run, vaults and leaps up its tiers", () => {
    let n = 0;
    for (const [s, def] of woods) {
      const w = build(def);
      for (const [k, { from, legs }] of (def.jumps ?? []).entries()) {
        const sim = new Sim({ ...Sim.at(w).p }, w).put(...from);
        const l = legs[0];
        const aim = l.k === 'leap' ? l.at : l.k === 'go' ? l.to : [from[0], from[2]];
        sim.p.yaw = toward(from[0], from[2], aim[0], aim[1]);
        const f = fly(sim, legs);
        expect(f.ok, `seed ${s}, climb ${k} from ${from}: ${JSON.stringify(f.failed)}`).toBe(true);
        n++;
      }
    }
    expect(n).toBeGreaterThan(150);
  });

  it("walks a runner up the pyramid's stair to its top, with the real physics", () => {
    for (const [s, def] of woods) {
      const w = build(def);
      const { foot, edge, top } = stairOf(def);
      const sim = new Sim({ ...Sim.at(w).p }, w).put(foot - 3, ground(w, foot - 3, MID), MID);
      const up: Leg = { k: 'go', to: [edge - 0.1, MID], y: top, sprint: false };
      const flight = fly(sim, [up]);
      expect(flight.ok, `seed ${s}: ${JSON.stringify(flight.failed)}`).toBe(true);
    }
  });
});
