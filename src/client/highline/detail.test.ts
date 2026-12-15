import { describe, expect, it } from 'vitest';
import { HIGHLINE, ROOFTOPS, TEAM_TINT } from '../../shared/map';
import { build } from '../../shared/world';
import { STRIDE } from '../mesh';
import { palette } from '../render/level';
import { city } from '../city/drawn';
import { dress, parts } from './dress';
import { close, tiers } from '../render/detail/tiers';
import { facade, isTower } from './facade';
import { isCrate, rooftops } from './roof';
import { fins } from './fins';
import { escapes } from './escape';
import { CLEAR, TOP_CHAMFER, UNDER } from './data';
import { isPlateWall } from './viaduct';

const world = build(HIGHLINE);
const drawn = city(world);
const n = HIGHLINE.brushes.length;
const all = drawn.def.brushes;
const points = (v: number[]) =>
  Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE, i * STRIDE + 3));

describe('facade', () => {
  const v = facade(all.slice(0, n), all, HIGHLINE.floor);

  it('draws whole triangles, every band under a tower’s top and at most 30 cm off its faces', () => {
    expect(v.length).toBeGreaterThan(0);
    expect(v.length % (3 * STRIDE)).toBe(0);
    const towers = all.slice(0, n).filter(b => isTower(b, HIGHLINE.floor));
    for (const [x, y, z] of points(v)) {
      expect(
        towers.some(
          b =>
            y <= b.max[1] - TOP_CHAMFER + 1e-4 &&
            x >= b.min[0] - 0.301 &&
            x <= b.max[0] + 0.301 &&
            z >= b.min[2] - 0.301 &&
            z <= b.max[2] + 0.301,
        ),
      ).toBe(true);
    }
  });
});

describe('rooftops', () => {
  it('dresses only crates and masts on the map: nothing over a roof outside them', () => {
    const map = all.slice(0, n);
    const v = rooftops(map, [], HIGHLINE);
    const held = map.filter(b => isCrate(b, HIGHLINE.floor) || b.slick);
    for (const [x, y, z] of points(v)) {
      expect(
        held.some(
          b =>
            x >= b.min[0] - 1.6 &&
            x <= b.max[0] + 1.6 &&
            z >= b.min[2] - 1.6 &&
            z <= b.max[2] + 1.6 &&
            y >= b.min[1] &&
            (b.slick ? y >= b.max[1] - 4 : y <= b.max[1] + 0.05),
        ),
      ).toBe(true);
    }
  });

  it('puts the city’s plant on its own roofs, far from the map', () => {
    const v = rooftops([], all.slice(n), HIGHLINE);
    expect(v.length).toBeGreaterThan(0);
    expect(points(v).every(([x, , z]) => x < -10 || x > 116 || z < -10 || z > 250)).toBe(true);
  });
});

describe('dress', () => {
  const t = dress(world, drawn, n, palette(drawn));

  it('details Highline only', () => {
    expect(dress(build(ROOFTOPS), city(build(ROOFTOPS)), ROOFTOPS.brushes.length, [])).toEqual(
      tiers(),
    );
    expect(t.base.length).toBeGreaterThan(0);
  });

  it('keeps the base and the fine detail together as seen up close, the far stand-ins much smaller', () => {
    for (const v of [t.base, t.near, t.far, t.bare]) {
      expect(v.length % (3 * STRIDE)).toBe(0);
    }
    // Up close, each part is what it is without levels: its base, its near and its bare pieces.
    const p = parts(world, drawn, n, palette(drawn));
    for (const f of [p.plant, p.escapes, p.girders, p.rooftops]) {
      const one = tiers();
      f(one);
      const all = close();
      f(all);
      expect(all.base.length).toBe(one.base.length + one.near.length + one.bare.length);
    }
    // The fine detail is most of the detail; its stand-ins a small share of it.
    expect(t.near.length).toBeGreaterThan(t.base.length / 2);
    expect(t.far.length).toBeLessThan(t.near.length / 10);
  });
});

describe('fins', () => {
  it('keeps every fin and lamp of a tower off what a runner stands on beside it, up to CLEAR over it', () => {
    const map = all.slice(0, n);
    const v = fins(map, all, HIGHLINE.floor);
    expect(v.length % (3 * STRIDE)).toBe(0);
    // The Spine's catch roof (6..26 by 201..212, top 19) lies against its tower's face z = 201: nothing in front of it from 19 to 19 + CLEAR but lamps' stubs.
    for (const [x, y, z] of points(v)) {
      if (x > 7 && x < 25 && z > 201.02 && z < 201.4 && y > 19.1) {
        expect(y > 19 + CLEAR - 0.01 || (y > 21.6 && y < 22.2)).toBe(true);
      }
    }
  });
});

describe('escapes and girders', () => {
  it('hangs fire escapes on outer faces only, their tops UNDER a roof’s top', () => {
    const v = escapes(all.slice(0, n), all, HIGHLINE.floor);
    expect(v.length).toBeGreaterThan(0);
    // Beside any roof (2 m round its footprint), an escape stays UNDER its top, its railing over the landing included.
    const roofs = HIGHLINE.brushes.filter(b => !b.ghost && b.max[1] > 0);
    for (const [x, y, z] of points(v)) {
      for (const b of roofs) {
        if (x > b.min[0] - 2 && x < b.max[0] + 2 && z > b.min[2] - 2 && z < b.max[2] + 2) {
          expect(y).toBeLessThan(b.max[1] - UNDER + 1.2);
        }
      }
    }
  });

  it('dresses the teal walls as girders, not the team banners', () => {
    const walls = HIGHLINE.brushes.filter(b => isPlateWall(b, HIGHLINE.floor));
    expect(walls.length).toBe(6);
    expect(walls.every(b => !TEAM_TINT.includes(b.tint!))).toBe(true);
  });
});
