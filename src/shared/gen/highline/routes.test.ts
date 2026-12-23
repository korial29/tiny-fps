import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../../test/pilot';
import { fly } from '../../../../test/routes';
import { navOf } from '../../nav/build';
import { locate } from '../../nav/locate';
import { end } from '../../nav/crossings';
import { build } from '../../world';
import { generated } from '..';

/** The seeds the tests draw: a hundred of them. */
const SEEDS = Array.from({ length: 100 }, (_, k) => 1 + k * 7919);
/** Drawn once for all the tests: generated() keeps the last few only (KEPT). */
const maps = SEEDS.map(s => [s, generated('highline', s)!] as const);

describe("a generated Highline's routes", () => {
  it('gives each camp two routes where the layout allows, both teams their mirror', () => {
    let two = 0;
    for (const [s, def] of maps) {
      const r = def.routes ?? [];
      expect(r.length, `seed ${s}`).toBeGreaterThan(0);
      two += r.length > 1 ? 1 : 0;
      const length = Math.max(...def.brushes.map(b => b.max[2]));
      for (const chains of r) {
        expect(chains).toHaveLength(4);
        const [out, , blue] = chains;
        expect(blue.from[2]).toBeCloseTo(length - out.from[2]);
        expect(blue.legs).toHaveLength(out.legs.length);
      }
    }
    expect(two).toBeGreaterThan(80);
  });

  it('flies every leg from one roof onto another with the real physics, both ways and both teams', () => {
    let n = 0;
    for (const [s, def] of maps) {
      const w = build(def);
      const nav = navOf(w);
      for (const [k, chains] of (def.routes ?? []).entries()) {
        for (const { from, legs } of chains) {
          let at = from;
          for (const [i, l] of legs.entries()) {
            const to = end(l);
            const next = legs[i + 1];
            // A leap flies from its run-up's start; a run on one roof is the mesh's (no link).
            const runUp = l.k === 'go' && next?.k === 'leap';
            if (!runUp && locate(nav, w, at)[0] !== locate(nav, w, to)[0]) {
              const sim = new Sim({ ...Sim.at(w).p }, w).put(...at);
              const aim = l.k === 'leap' ? l.at : l.to;
              sim.p.yaw = toward(at[0], at[2], aim[0], aim[1]);
              const f = fly(sim, [l]);
              expect(
                f.ok,
                `seed ${s}, route ${k}, leg ${i} from ${at}: ${JSON.stringify(f.failed)}`,
              ).toBe(true);
              n++;
            }
            at = to;
          }
        }
      }
    }
    expect(n).toBeGreaterThan(500);
  });
});
