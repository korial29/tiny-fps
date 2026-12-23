import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../../test/pilot';
import { fly } from '../../../../test/routes';
import { FLAG_REACH } from '../../constants/core';
import { end } from '../../nav/crossings';
import { build } from '../../world';
import { generated } from '..';

/** The seeds the tests draw: a hundred of them. */
const SEEDS = Array.from({ length: 30 }, (_, k) => 1 + k * 7919);
/** Drawn once for all the tests: generated() keeps the last few only (KEPT). */
const maps = SEEDS.map(s => [s, generated('landfall', s)!] as const);
const ZED = 250;

describe("a generated Landfall's routes", () => {
  it('gives each lane a route, both teams their mirror, each run rushed', () => {
    for (const [s, def] of maps) {
      const r = def.routes ?? [];
      // Three on the sand, two more through a forest seed's clearings.
      expect(r.length, `seed ${s}`).toBe(def.cove!.walked ? 5 : 3);
      for (const chains of r) {
        expect(chains).toHaveLength(4);
        const [out, , blue] = chains;
        expect(blue.from[2]).toBeCloseTo(ZED - out.from[2]);
        expect(blue.legs).toHaveLength(out.legs.length);
        for (const l of chains.flatMap(c => c.legs)) {
          expect(l.k === 'go' && l.rush, `seed ${s}`).toBe(true);
        }
      }
    }
  });

  it('flies every leg with the real physics, both ways and both teams', () => {
    let n = 0;
    for (const [s, def] of maps) {
      const w = build(def);
      for (const [k, chains] of (def.routes ?? []).entries()) {
        for (const { from, legs } of chains) {
          let at = from;
          for (const [i, l] of legs.entries()) {
            const sim = new Sim({ ...Sim.at(w).p }, w).put(...at);
            const aim = l.k === 'leap' ? l.at : l.to;
            sim.p.yaw = toward(at[0], at[2], aim[0], aim[1]);
            const f = fly(sim, [l]);
            expect(
              f.ok,
              `seed ${s}, route ${k}, leg ${i} from ${at}: ${JSON.stringify(f.failed)}`,
            ).toBe(true);
            n++;
            at = end(l);
          }
        }
      }
    }
    expect(n).toBeGreaterThan(5000);
  });

  // 2026-12-18: on a forest seed the routes ran from 3.5 m short of the flag and the sand's from the
  // old camp front, and the bots' captures fell from 2.8 to 0.6 a match.
  it("runs every route of a forest seed from a team's flag onto the other's and back, flown whole", () => {
    let n = 0;
    for (const [s, def] of maps) {
      if (!def.cove!.walked) {
        continue;
      }
      const w = build(def);
      const [red, blue] = def.teams.map(t => t.base);
      for (const [k, chains] of (def.routes ?? []).entries()) {
        chains.forEach(({ from, legs }, c) => {
          // Red's out and back, then blue's: out from its own flag onto the other's.
          const [home, there] = c < 2 ? [red, blue] : [blue, red];
          const [start, goal] = c % 2 ? [there, home] : [home, there];
          const at = `seed ${s}, route ${k}, chain ${c}`;
          expect(Math.hypot(from[0] - start[0], from[2] - start[2]), at).toBeLessThan(FLAG_REACH);
          const sim = new Sim({ ...Sim.at(w).p }, w).put(...from);
          const aim = legs[0].k === 'leap' ? legs[0].at : legs[0].to;
          sim.p.yaw = toward(from[0], from[2], aim[0], aim[1]);
          const f = fly(sim, legs);
          expect(f.ok, `${at}: ${JSON.stringify(f.failed)}`).toBe(true);
          const p = sim.p;
          expect(Math.hypot(p.x - goal[0], p.z - goal[2]), at).toBeLessThan(FLAG_REACH);
          n++;
        });
      }
    }
    expect(n).toBeGreaterThan(250);
  });
});
