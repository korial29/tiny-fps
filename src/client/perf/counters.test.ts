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
  it.each(Object.keys(COUNTERS))('pins every counter of each spot, on every map, in %s', mode => {
    const table = COUNTERS[mode as keyof typeof COUNTERS];
    const maps = new Set(Object.keys(table).map(id => id.split('.')[0]));
    expect([...maps].sort()).toEqual(Object.keys(MAPS).sort());
    for (const [id, c] of Object.entries(table)) {
      expect(Object.keys(c).sort(), `${mode} ${id}`).toEqual([...KEYS].sort());
      for (const k of KEYS) {
        expect(Number.isInteger(c[k]) && c[k] >= 0, `${mode} ${id} ${k}`).toBe(true);
      }
    }
  });

  it.runIf(file)('keeps the counts the run measured', () => {
    const measured = JSON.parse(readFileSync(file!, 'utf8')) as Record<
      string,
      Record<string, Counts>
    >;
    const moved = Object.entries(measured).flatMap(([mode, spots]) => {
      const table = COUNTERS[mode as keyof typeof COUNTERS] as Record<string, Counts> | undefined;
      return Object.entries(spots).flatMap(([id, c]) =>
        !table?.[id]
          ? [`${mode} ${id}: not in the table`]
          : KEYS.filter(k => c[k] !== table[id][k]).map(
              k => `${mode} ${id} ${k}: ${table[id][k]} -> ${c[k]}`,
            ),
      );
    });
    expect(
      moved,
      `the GPU work changed; edit src/client/perf/counters.data.ts only if this is intended`,
    ).toEqual([]);
  });
});
