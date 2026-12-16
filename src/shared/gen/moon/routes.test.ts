import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../../test/pilot';
import { fly } from '../../../../test/routes';
import { end } from '../../nav/crossings';
import { build } from '../../world';
import { generated } from '..';

/** The seeds the tests draw: a hundred of them. */
const SEEDS = Array.from({ length: 100 }, (_, k) => 1 + k * 7919);

describe("a generated Tranquility's routes", () => {
  it('gives each crossing of the rille a route, both teams their mirror, each run rushed', () => {
    for (const s of SEEDS) {
      const def = generated('tranquility', s)!;
      const r = def.routes ?? [];
      expect(r.length, `seed ${s}`).toBeGreaterThanOrEqual(3);
      for (const chains of r) {
        expect(chains).toHaveLength(4);
        const [out, , blue] = chains;
        expect(blue.from[2]).toBeCloseTo(280 - out.from[2]);
        expect(blue.legs).toHaveLength(out.legs.length);
        for (const l of chains.flatMap(c => c.legs)) {
          expect(l.k === 'leap' || (l.k === 'go' && l.rush), `seed ${s}`).toBe(true);
        }
      }
    }
  });

  it('flies every leg with the real physics, both ways and both teams', () => {
    let n = 0;
    for (const s of SEEDS) {
      const def = generated('tranquility', s)!;
      const w = build(def);
      for (const [k, chains] of (def.routes ?? []).entries()) {
        for (const { from, legs } of chains) {
          let at = from;
          for (const [i, l] of legs.entries()) {
            const to = end(l);
            // A leap flies from its run-up's start.
            const next = legs[i + 1];
            if (!(l.k === 'go' && next?.k === 'leap' && next.sprint)) {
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
    expect(n).toBeGreaterThan(1500);
  });
});
