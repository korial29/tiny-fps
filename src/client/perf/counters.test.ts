import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import { COUNTERS } from './counters.data';
import type { Counts } from './counters.data';

// A guard on the GPU work of a frame at the perf sweep's spots, with no GPU. `npm run perf --
// --counters` counts them in headless Chrome and runs this file with PERF_COUNTERS naming the numbers
// it wrote; without it, only the table's shape is checked. To update a number on purpose, see
// counters.data.ts.
const KEYS: (keyof Counts)[] = ['draws', 'verts', 'programs', 'bytes', 'textures'];
const file = process.env.PERF_COUNTERS;

describe('GPU work counters', () => {
  it('pins every counter of each spot, on every map', () => {
    const maps = new Set(Object.keys(COUNTERS).map(id => id.split('.')[0]));
    expect([...maps].sort()).toEqual(Object.keys(MAPS).sort());
    for (const [id, c] of Object.entries(COUNTERS)) {
      expect(Object.keys(c).sort(), id).toEqual([...KEYS].sort());
      for (const k of KEYS) {
        expect(Number.isInteger(c[k]) && c[k] >= 0, `${id} ${k}`).toBe(true);
      }
    }
  });

  it.runIf(file)('keeps the counts the run measured', () => {
    const measured = JSON.parse(readFileSync(file!, 'utf8')) as Record<string, Counts>;
    const moved = Object.entries(measured).flatMap(([id, c]) =>
      !COUNTERS[id]
        ? [`${id}: not in the table`]
        : KEYS.filter(k => c[k] !== COUNTERS[id][k]).map(
            k => `${id} ${k}: ${COUNTERS[id][k]} -> ${c[k]}`,
          ),
    );
    expect(
      moved,
      `the GPU work changed; edit src/client/perf/counters.data.ts only if this is intended`,
    ).toEqual([]);
  });
});
