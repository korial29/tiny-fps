import { describe, expect, it } from 'vitest';
import { Sim } from '../../../../../test/pilot';
import { fly } from '../../../../../test/routes';
import { MID } from '../../../beach/constants';
import { ground } from '../../../relief';
import type { Leg } from '../../../routes/legs';
import { build, type WorldDef } from '../../../world';
import { generated } from '../..';
import { PYRAMID } from './data';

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
  it('draws about a third of the seeds inland', () => {
    expect(woods.length).toBeGreaterThanOrEqual(25);
    expect(woods.length).toBeLessThanOrEqual(45);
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
