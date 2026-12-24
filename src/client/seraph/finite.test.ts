import { expect, test } from 'vitest';
import { generated } from '../../shared/gen';
import { sculpture } from './index';

/** Seeds whose slabs of bone ended on a NaN (3668339987, 387276917) or whose nave's blocks were drawn as steps (2027808452, 387276917), then others. */
const SEEDS = [3668339987, 2027808452, 387276917, 1, 7920, 15839];

test("every number of a generated map's sculpture is finite: no triangle is missing", () => {
  for (const seed of SEEDS) {
    const g = sculpture(generated('seraphfall', seed)!.remains);
    let n = g.next();
    while (!n.done) {
      n = g.next();
    }
    const { land, veil } = n.value;
    expect(
      land.findIndex(v => !Number.isFinite(v)),
      `land of ${seed}`,
    ).toBe(-1);
    expect(
      veil.findIndex(v => !Number.isFinite(v)),
      `veil of ${seed}`,
    ).toBe(-1);
  }
}, 30_000);
