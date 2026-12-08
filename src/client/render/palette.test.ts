import { describe, expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import { build } from '../../shared/world';
import { STRIDE } from '../mesh';
import { city } from '../city/drawn';
import { palette } from './level';
import { decor, sceneryOf } from './scenery/decor';

// The renderer uploads the drawn city's palette (city/drawn.ts city()) only with Highline's chunk
// (render/gpu.ts climate()), and the map's own palette on every other map: on those, the drawn
// city's tints start with the map's, and no vertex reads a tint past them, so each map looks as it
// did when every map uploaded the drawn city's.
describe("a map's palette without the city", () => {
  const maps = Object.entries(MAPS).filter(([, def]) => def.scenery && def.scenery !== 'city');

  it.each(maps)('%s: the drawn city palette starts with the map own', (_, def) => {
    const w = build(def);
    expect(palette(city(w)).slice(0, palette(w).length)).toEqual(palette(w));
  });

  it.each(maps)('%s: no vertex reads a tint past the map own', async (_, def) => {
    const w = build(def);
    const { v } = sceneryOf(w, await decor(def));
    const tints = palette(w).length;
    let most = 0;
    // The shader reads G[floor(w / 2)] on a map texture's layer (c.z >= 0) only (frag.ts).
    for (let i = 0; i < v.length; i += STRIDE) {
      if (v[i + 8] >= 0) {
        most = Math.max(most, Math.floor(v[i + 9] * 0.5));
      }
    }
    expect(most).toBeLessThan(tints);
  });
});
