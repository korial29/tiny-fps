import { describe, expect, it } from 'vitest';
import { HIGHLINE } from '../../shared/map';
import { MAPS } from '../../shared/maps';
import { TEX } from '../../shared/types';
import { build } from '../../shared/world';
import { STRIDE } from '../mesh';
import { decor, sceneryOf } from '../render/scenery/decor';
import { palette } from '../render/level';
import { city } from '../city/drawn';
import { FLAT_PARTS, detailed, dress, parts } from './dress';
import { flatFrag } from '../render/detail/flat';
import { FLAT_PIECES } from '../render/shader/flat';
import { FLAT_CITY } from './surface/flat';

const world = build(HIGHLINE);
/** Highline's look, from its chunk. */
const look = await decor(HIGHLINE);
const drawn = city(world);
const n = HIGHLINE.brushes.length;
const count = (t: { base: number[]; near: number[]; far: number[] }) =>
  (t.base.length + t.near.length + t.far.length) / STRIDE;

describe('the detail drawn flat', () => {
  const s = sceneryOf(world, look);
  const { base: b, flatNear: k, flatFar: f } = s.detail!;
  const flat = s.v.slice(s.v.length - (b + k + f) * STRIDE);

  it('takes Highline’s small parts, but for their grates, and leaves the facades on the land’s program', () => {
    expect([...FLAT_PARTS].every(p => p in parts(world, drawn, n, palette(drawn)))).toBe(true);
    expect(FLAT_PARTS.has('facade')).toBe(false);
    const all = dress(world, drawn, n, palette(drawn), true);
    const layers = Array.from({ length: flat.length / STRIDE }, (_, i) => flat[i * STRIDE + 8]);
    expect(layers).not.toContain(TEX.GRATE);
    // Every vertex of the flat parts is drawn: flat, or with the rest for a grate.
    const grates = [all.base, all.near, all.far]
      .flatMap(v => Array.from({ length: v.length / STRIDE }, (_, i) => v[i * STRIDE + 8]))
      .filter(l => l === TEX.GRATE).length;
    expect(grates).toBeGreaterThan(0);
    expect(b + k + f + grates).toBe(count(all));
    expect(b).toBeGreaterThan(0);
    expect(k).toBeGreaterThan(f);
  });

  it('is none on any other map, which builds no flat program', () => {
    for (const def of Object.values(MAPS)) {
      if (def === HIGHLINE) {
        continue;
      }
      expect(detailed(def), def.tag).toBe(false);
      expect(sceneryOf(build(def), look).detail, def.tag).toBeUndefined();
    }
    expect(detailed(HIGHLINE)).toBe(true);
  });

  it('reads no texture but a texel of its mipmap’s top, and computes no relief', () => {
    const src = flatFrag(FLAT_PIECES, FLAT_CITY);
    expect(src).not.toMatch(/texture\((?!D,)|textureGrad|dFdx|dFdy|fwidth/);
    expect(src.match(/textureLod\((Ha|S),/g)).toHaveLength(2);
  });
});
