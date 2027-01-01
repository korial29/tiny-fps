import { describe, expect, it } from 'vitest';
import { CAVES_MAP } from '../../shared/caves/data';
import { loadCaves } from '../../shared/caves/load';
import { ARENAS, MAPS, mapOf } from '../../shared/maps';
import { loadRevolt } from '../../shared/revolt/load';
import { REVOLT_MAP } from '../../shared/uprising/data';
import { build } from '../../shared/world';
import type { WorldDef } from '../../shared/world';
import { STRIDE } from '../mesh';
import { decor, sceneryOf } from '../render/scenery/decor';
import { SCENERY, VARIANT_SCENERY } from './vertices.data';

// A guard on what each map's scenery builder lays, with no GPU. To update a number on purpose, see
// vertices.data.ts.
// The maps and the arenas (the boss mode's palace).
await loadCaves();
await loadRevolt();
const ALL: Record<string, WorldDef> = {
  ...MAPS,
  ...ARENAS,
  [CAVES_MAP]: mapOf(CAVES_MAP),
  [REVOLT_MAP]: mapOf(REVOLT_MAP),
};

describe('scenery vertices', () => {
  it('pins a count for every map', () => {
    expect(Object.keys(SCENERY).sort()).toEqual(Object.keys(ALL).sort());
  });

  it.each(Object.keys(ALL))('%s keeps its vertex counts', async key => {
    const def = ALL[key];
    const s = sceneryOf(build(def), await decor(def));
    const [all, detail] = [s.v.length / STRIDE, s.detail?.n ?? 0];
    const want = SCENERY[key];
    expect(
      `${key} all: ${all}, detail: ${detail}`,
      `${key}: the scenery's vertices changed, ${want.all} -> ${all} (detail ${want.detail} -> ${detail}); edit src/client/perf/vertices.data.ts only if this is intended`,
    ).toBe(`${key} all: ${want.all}, detail: ${want.detail}`);
  });

  it.each(Object.keys(VARIANT_SCENERY))('the variant %s keeps its vertex counts', async name => {
    const [key, mode, boss] = name.split(':');
    const def = mapOf(
      key,
      mode as Parameters<typeof mapOf>[1],
      undefined,
      boss as Parameters<typeof mapOf>[3],
    );

    expect(def).not.toBe(MAPS[key]);
    const s = sceneryOf(build(def), await decor(def));
    const [all, detail] = [s.v.length / STRIDE, s.detail?.n ?? 0];
    expect(s.v.findIndex(v => !Number.isFinite(v))).toBe(-1);
    const want = VARIANT_SCENERY[name];
    expect(
      `${name} all: ${all}, detail: ${detail}`,
      `${name}: the scenery's vertices changed, ${want.all} -> ${all}; edit src/client/perf/vertices.data.ts only if this is intended`,
    ).toBe(`${name} all: ${want.all}, detail: ${want.detail}`);
  });
});
