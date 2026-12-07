import { beforeAll, describe, expect, it } from 'vitest';
import { ROOFTOPS } from '../../shared/map';
import { TEX } from '../../shared/types';
import { build } from '../../shared/world';
import { STRIDE } from '../mesh';
import { LIGHT, MAX_LIGHTS, MAX_SHADOWS } from './lights';
import {
  MAX_PIXELS,
  MAX_TINTS,
  SPEC,
  backing,
  level,
  lightProj,
  pack,
  palette,
  scenery,
  town,
  decor,
} from '../render';
import type { Decor } from '../render';
import { city } from '../city/drawn';
import { trees } from '../city/skyline';
import { street } from '../city/street';
import { LAYERS } from './textures';
import { vision, zones } from './vision';
import { brush, worldOf, spot } from '../../../test/render';

describe('SPEC', () => {
  it('has a row per texture layer, one for the flat bodies, one for polished metal, one for a glossy shell', () => {
    expect(SPEC).toHaveLength(LAYERS + 3);
  });

  it('gives a glossy shell a broader highlight than polished metal, stronger than the flat bodies', () => {
    const [k, e] = SPEC[LAYERS + 2];
    expect(e).toBeLessThan(SPEC[LAYERS + 1][1]);
    expect(k).toBeGreaterThan(SPEC[LAYERS][0] * 5);
  });

  it('gives polished metal a stronger, sharper highlight than the flat bodies and any texture but glass', () => {
    const [k, e] = SPEC[LAYERS + 1];
    expect(k).toBeGreaterThan(SPEC[TEX.METAL][0]);
    expect(e).toBeGreaterThan(SPEC[TEX.STEEL][1]);
    expect(k).toBeGreaterThan(SPEC[LAYERS][0] * 10);
  });

  it('makes metal and grating shinier than brick and wood, and sharper', () => {
    for (const shiny of [TEX.METAL, TEX.GRATE]) {
      for (const dull of [TEX.BRICK, TEX.WOOD]) {
        expect(SPEC[shiny][0]).toBeGreaterThan(SPEC[dull][0] * 5);
        expect(SPEC[shiny][1]).toBeGreaterThan(SPEC[dull][1]);
      }
    }
    expect(SPEC[LAYERS][0]).toBeGreaterThan(0);
    expect(SPEC[LAYERS][0]).toBeLessThan(SPEC[TEX.METAL][0] / 4);
  });

  it('makes glass the shiniest and sharpest of all, then steel, and concrete a dull stone', () => {
    const rows = SPEC.slice(0, LAYERS);
    expect(SPEC[TEX.GLASS][0]).toBe(Math.max(...rows.map(r => r[0])));
    expect(SPEC[TEX.GLASS][1]).toBe(Math.max(...rows.map(r => r[1])));
    expect(SPEC[TEX.GLASS][0]).toBeGreaterThan(1);
    expect(SPEC[TEX.STEEL][0]).toBeGreaterThan(SPEC[TEX.PAINT][0] * 2);
    expect(SPEC[TEX.CONCRETE][0]).toBeLessThan(SPEC[TEX.STEEL][0] / 5);
  });
});

/** The vertices of a built world, one { p, n, uv, layer, light } each. */
const verts = (w: ReturnType<typeof worldOf>) => {
  const v = level(w);
  return Array.from({ length: v.length / STRIDE }, (_, i) => {
    const o = v.slice(i * STRIDE, (i + 1) * STRIDE);
    return { p: o.slice(0, 3), n: o.slice(3, 6), uv: o.slice(6, 8), layer: o[8], light: o[9] };
  });
};
/** The vertices of the faces whose normal is n. */
const facing = (vs: ReturnType<typeof verts>, ...n: number[]) =>
  vs.filter(v => v.n.every((c, i) => c == n[i]));

describe('level', () => {
  const box = worldOf([brush([2, -6, 3], [6, 1, 9], { top: TEX.STONE, side: TEX.WOOD })]);
  const vs = verts(box);

  it('builds six faces of two triangles for a lone brush', () => {
    expect(level(box)).toHaveLength(6 * 6 * STRIDE);
    for (const n of [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ]) {
      expect(facing(vs, ...n)).toHaveLength(6);
    }
  });

  it('keeps every vertex on its face, on the brush', () => {
    for (const { p, n } of vs) {
      const [min, max] = [
        [2, -6, 3],
        [6, 1, 9],
      ];
      p.forEach((c, i) => expect(c).toBeGreaterThanOrEqual(min[i]));
      p.forEach((c, i) => expect(c).toBeLessThanOrEqual(max[i]));
      n.forEach((c, i) => {
        if (c) {
          expect(p[i]).toBe(c > 0 ? max[i] : min[i]);
        }
      });
    }
  });

  it('puts the top texture on the top face and the side texture on the five others', () => {
    for (const v of vs) {
      expect(v.layer).toBe(v.n[1] == 1 ? TEX.STONE : TEX.WOOD);
    }
  });

  it('draws both triangles of a face over its whole rectangle', () => {
    const top = facing(vs, 0, 1, 0);
    expect(new Set(top.map(v => `${v.p}`))).toEqual(new Set(['2,1,3', '6,1,3', '6,1,9', '2,1,9']));
  });

  it('gives faces world-space texture coordinates: x, z on the horizontal ones, z, y facing x, x, y facing z', () => {
    for (const v of vs) {
      const [x, y, z] = v.p;
      const [u, w] = v.n[0] ? [z, y] : v.n[1] ? [x, z] : [x, y];
      expect(v.uv).toEqual([u, w]);
    }
  });

  it('lines textures up across brushes: the same world point has the same coordinates', () => {
    const two = verts(worldOf([brush([0, -5, 0], [4, 0, 4]), brush([4, -5, 0], [8, 0, 4])]));
    const tops = facing(two, 0, 1, 0).filter(v => v.p[0] == 4);
    expect(tops.length).toBeGreaterThan(2);
    for (const v of tops) {
      expect(v.uv).toEqual([4, v.p[2]]);
    }
  });

  it('skips the faces two brushes share flush, on both sides', () => {
    const stack = worldOf([brush([0, -5, 0], [4, 0, 4]), brush([0, 0, 0], [4, 3, 4])]);
    expect(level(stack)).toHaveLength(10 * 6 * STRIDE);
    const vs = verts(stack);
    expect(facing(vs, 0, 1, 0).every(v => v.p[1] == 3)).toBe(true);
    expect(facing(vs, 0, -1, 0).every(v => v.p[1] == -5)).toBe(true);
  });

  it('skips the face of a small brush a big one covers, not the big one under it', () => {
    const crate = worldOf([brush([0, -5, 0], [10, 0, 10]), brush([2, 0, 2], [4, 1, 4])]);
    const vs = verts(crate);
    // The crate's bottom is hidden; the roof's top, which it only half covers, stays.
    expect(facing(vs, 0, -1, 0).map(v => v.p[1])).toEqual(Array(6).fill(-5));
    expect(facing(vs, 0, 1, 0).filter(v => v.p[1] == 0)).toHaveLength(6);
  });

  it('keeps a face another brush only touches in part, or does not touch flush', () => {
    const [a, b] = [brush([0, -5, 0], [4, 0, 4]), brush([2, 0, 2], [8, 1, 8])];
    expect(level(worldOf([a, b]))).toHaveLength(12 * 6 * STRIDE);
    const gap = worldOf([a, brush([0, 0.1, 0], [4, 1, 4])]);
    expect(level(gap)).toHaveLength(12 * 6 * STRIDE);
  });

  it('skips the bottom of a brush at or under the kill floor: nobody sees it', () => {
    const [low, high] = [
      worldOf([brush([0, -20, 0], [4, 0, 4])]),
      worldOf([brush([0, -19, 0], [4, 0, 4])]),
    ];
    expect(level(low)).toHaveLength(5 * 6 * STRIDE);
    expect(level(high)).toHaveLength(6 * 6 * STRIDE);
    // A floating platform shows its underside.
    const platform = verts(worldOf([brush([0, 4, 0], [4, 4.4, 4])]));
    expect(facing(platform, 0, -1, 0)).toHaveLength(6);
  });

  it('builds nothing for no brushes', () => {
    expect(level(worldOf([]))).toEqual([]);
  });
});

describe('palette and tint packing', () => {
  const [warm, cold]: [number, number, number][] = [
    [1, 0.5, 0.25],
    [0.25, 0.5, 1],
  ];
  const tinted = (...tints: (typeof warm | undefined)[]) =>
    worldOf(tints.map((tint, i) => brush([4 * i, -5, 0], [4 * i + 3, 0, 3], { tint })));
  const w = tinted(warm, undefined, cold, warm);
  /** The shader's unpacking: the index is floor(w / 2), the light what is left. */
  const unpack = (v: number): [number, number] => [
    Math.floor(v * 0.5),
    v - 2 * Math.floor(v * 0.5),
  ];
  /** The packed light of the first vertex of each brush (a lone brush has 36). */
  const lights = (world: ReturnType<typeof worldOf>) =>
    level(world).filter((_, i) => i % (36 * STRIDE) == 9);

  it('lists white first, then each tint once', () => {
    expect(palette(w)).toEqual([[1, 1, 1], warm, cold]);
    expect(palette(worldOf([brush([0, 0, 0], [1, 1, 1])]))).toEqual([[1, 1, 1]]);
    expect(palette(tinted([1, 1, 1]))).toEqual([[1, 1, 1]]);
  });

  it('round-trips the palette index through the vertex, with a light of 1', () => {
    const pal = palette(w);
    const got = lights(w).map(unpack);
    expect(got.map(([i]) => pal[i])).toEqual([warm, [1, 1, 1], cold, warm]);
    expect(got.map(([, l]) => l)).toEqual([1, 1, 1, 1]);
  });

  it('leaves an untinted brush as the bare light, index 0', () => {
    expect(lights(tinted(undefined, undefined))).toEqual([1, 1]);
  });

  it('stamps every face of a brush with its tint', () => {
    const lone = tinted(cold);
    for (const v of verts(lone)) {
      expect(palette(lone)[unpack(v.light)[0]]).toEqual(cold);
    }
  });

  it('keeps at most MAX_TINTS, the rest falling back to white', () => {
    const many = worldOf(
      Array.from({ length: MAX_TINTS + 4 }, (_, i) =>
        brush([4 * i, -5, 0], [4 * i + 3, 0, 3], { tint: [i / 100, 0.5, 0.5] }),
      ),
    );
    expect(palette(many)).toHaveLength(MAX_TINTS);
    const last = unpack(level(many)[(MAX_TINTS + 3) * 36 * STRIDE + 9]);
    expect(last[0]).toBe(0);
  });
});

describe('scenery', () => {
  const w = build(ROOFTOPS);
  // Highline's chunk, which brings the city's look, its skyline, street and trees.
  let d: Decor;
  let v: number[];
  beforeAll(async () => {
    d = await decor(ROOFTOPS);
    v = scenery(w, d);
  });

  it('draws the brushes, a distant city, its trees, the runner red and the team zones, in whole triangles', () => {
    expect(v.length % (3 * STRIDE)).toBe(0);
    const [brushes, tower, road, wood, vis, zone] = [
      level(w),
      town(w, d),
      street(w.def),
      trees(w.def),
      vision(w.def),
      zones(w.def),
    ].map(a => a.length);
    expect(tower).toBeGreaterThan(brushes);
    expect(road).toBeGreaterThan(0);
    expect(wood).toBeGreaterThan(0);
    expect(vis).toBeGreaterThan(0);
    expect(v).toHaveLength(tower + road + wood + vis + zone);
  });

  it('puts the map first and the red last, so the red is never hidden by the city', () => {
    expect(v.slice(0, 20)).toEqual(town(w, d).slice(0, 20));
    expect(v.slice(-STRIDE)).toEqual(zones(w.def).slice(-STRIDE));
  });

  it('keeps the world the physics reads as it was', () => {
    expect(w.def.brushes).toBe(ROOFTOPS.brushes);
    expect(city(w).grid).toBe(w.grid);
  });
});

describe('pack', () => {
  it('keeps the first MAX_LIGHTS lights', () => {
    const many = Array.from({ length: MAX_LIGHTS + 5 }, (_, i) =>
      spot({ shadow: false, range: i + 1 }),
    );
    const pk = pack(many);
    expect(pk.n).toBe(MAX_LIGHTS);
    expect(pk.a[(MAX_LIGHTS - 1) * 4 + 3]).toBe(MAX_LIGHTS);
    expect(pk.maps).toBe(0);
    expect(pack([]).n).toBe(0);
  });

  it('writes position and range, direction and cone, colour and slot', () => {
    const pk = pack([spot({ p: [1, 2, 3], d: [0, 1, 0], cone: 0.5, range: 9, color: [4, 5, 6] })]);
    expect([...pk.a.slice(0, 4)]).toEqual([1, 2, 3, 9]);
    expect([...pk.b.slice(0, 4)]).toEqual([0, 1, 0, 0.5]);
    expect([...pk.k.slice(0, 4)]).toEqual([4, 5, 6, 0]);
  });

  it('gives slots to the first MAX_SHADOWS shadowed spots only', () => {
    const lights = [
      spot({ shadow: false }),
      ...Array.from({ length: MAX_SHADOWS + 2 }, () => spot()),
    ];
    const pk = pack(lights);
    const slots = lights.map((_, i) => pk.k[i * 4 + 3]);
    expect(slots).toEqual([-1, 0, 1, 2, 3, -1, -1]);
    expect(pk.maps).toBe(MAX_SHADOWS);
  });

  it('gives none to a point, even with shadow set, and no cone', () => {
    const pk = pack([spot({ kind: LIGHT.POINT, cone: 0.3 }), spot()]);
    expect(pk.k[3]).toBe(-1);
    expect(pk.b[3]).toBeLessThan(-1);
    expect(pk.k[7]).toBe(0);
    expect(pk.maps).toBe(1);
  });

  it('reuses its arrays and clears what an earlier frame left in them', () => {
    const first = pack([spot(), spot()]);
    const kept = first.a;
    expect(first.n).toBe(2);
    const second = pack([spot({ p: [7, 8, 9], range: 3 })]);
    expect(second.a).toBe(kept);
    expect(second.n).toBe(1);
    expect([...second.a.slice(0, 4)]).toEqual([7, 8, 9, 3]);
    expect([...second.a.slice(4, 8)]).toEqual([0, 0, 0, 0]);
    expect([...second.m.slice(16)].every(v => v == 0)).toBe(true);
  });

  it('stores each slot matrix at 16 floats a slot', () => {
    const [a, b] = [spot({ p: [1, 1, 1] }), spot({ p: [5, 1, 5], d: [1, 0, 0] })];
    const pk = pack([a, b]);
    expect([...pk.m.slice(0, 16)]).toEqual([...lightProj(a)]);
    expect([...pk.m.slice(16, 32)]).toEqual([...lightProj(b)]);
  });
});

describe('backing', () => {
  it('keeps the pixel ratio, up to 2, on a small canvas', () => {
    expect(backing(800, 600, 1)).toEqual([800, 600]);
    expect(backing(640, 480, 2)).toEqual([1280, 960]);
    expect(backing(400, 300, 3)).toEqual([800, 600]);
  });

  it('scales a big canvas down to MAX_PIXELS, keeping its ratio', () => {
    const [w, h] = backing(1024, 768, 2);
    expect(w * h).toBeLessThanOrEqual(MAX_PIXELS * 1.01);
    expect(w / h).toBeCloseTo(1024 / 768, 2);
    expect(backing(1920, 1080, 1)).toEqual([1920, 1080]);
    expect(backing(2560, 1440, 2)[0]).toBeLessThan(2560);
  });
});

describe('ghost brushes', () => {
  it('are collided with but not drawn, and hide no face of another brush', () => {
    const base = build({ ...ROOFTOPS, brushes: [ROOFTOPS.brushes[0]] });
    const ghosted = build({
      ...ROOFTOPS,
      brushes: [ROOFTOPS.brushes[0], { ...ROOFTOPS.brushes[0], ghost: true }],
    });
    expect(level(ghosted)).toEqual(level(base));
  });
});
