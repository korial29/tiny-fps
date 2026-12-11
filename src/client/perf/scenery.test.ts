import { describe, expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import { build } from '../../shared/world';
import { STRIDE } from '../mesh';
import { decor, sceneryOf } from '../render/scenery/decor';
import { SCENERY } from './vertices.data';

// A guard on what each map's scenery builder lays, with no GPU. To update a number on purpose, see
// vertices.data.ts.
describe('scenery vertices', () => {
  it('pins a count for every map', () => {
    expect(Object.keys(SCENERY).sort()).toEqual(Object.keys(MAPS).sort());
  });

  it.each(Object.keys(MAPS))('%s keeps its vertex counts', async key => {
    const def = MAPS[key];
    const s = sceneryOf(build(def), await decor(def));
    const [all, detail] = [s.v.length / STRIDE, s.detail?.n ?? 0];
    const want = SCENERY[key];
    expect(
      `${key} all: ${all}, detail: ${detail}`,
      `${key}: the scenery's vertices changed, ${want.all} -> ${all} (detail ${want.detail} -> ${detail}); edit src/client/perf/vertices.data.ts only if this is intended`,
    ).toBe(`${key} all: ${want.all}, detail: ${want.detail}`);
  });
});
