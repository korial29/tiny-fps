import { writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { STRIDE } from '../mesh';
import { COUNT, sculpture } from './index';

/**
 * The map's own scenery may have this many vertices at most (docs/SERAPH.md "Visuals"): 400 000
 * (the user, 2026-12-01), plus 15 000 proposed for Hell's crust, stair and islets (2026-12-06),
 * plus 55 000 for the sanctuary's ruins round the camps (the user agreed to about 470 000 in all,
 * 2026-12-15). The camps' emblems (crest/) come on top of what this test counts, the sculpture
 * alone. With them the scenery (perf/vertices.data.ts) is 469 890 for Krigare and Terran; a pair
 * with Hyōkō goes over, 472 620 with Terran and 473 358 with Krigare, which the user accepted
 * (2026-12-23).
 */
const BUDGET = 470_000;

test('the sculpture holds its budget of vertices, every family counted', () => {
  const g = sculpture();
  let n = g.next();
  while (!n.done) {
    n = g.next();
  }
  const all = n.value.land.concat(n.value.veil);
  const total = all.length / STRIDE;
  // SERAPH_COUNT=<file> writes the counts there: the test run is quiet.
  if (process.env.SERAPH_COUNT) {
    writeFileSync(process.env.SERAPH_COUNT, `${JSON.stringify(COUNT)} ${total}\n`);
  }
  expect(all.every(Number.isFinite)).toBe(true);
  expect(Object.values(COUNT).reduce((a, b) => a + b, 0)).toBe(total);
  expect(Object.values(COUNT).every(c => c > 0)).toBe(true);
  expect(total).toBeLessThan(BUDGET);
});
