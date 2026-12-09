import { describe, expect, it } from 'vitest';
import { BEACH } from '../../../shared/beach/level';
import { ROOFTOPS } from '../../../shared/map';
import { MOON } from '../../../shared/moon';
import { ground } from '../../../shared/relief';
import { TEX } from '../../../shared/types';
import { atPoint, build } from '../../../shared/world';
import type { Brush, World, WorldDef } from '../../../shared/world';
import { IMPACT, SURFACE } from './data';
import { surfaceHit } from './hit';

/** A 4 m box from y 0 to 1, its top in `top` and its sides in `side`. */
const box = (top: number, side: number): Brush => ({ min: [-2, 0, -2], max: [2, 1, 2], top, side });
const world = (brushes: Brush[], over: Partial<WorldDef> = {}): World =>
  build({ ...ROOFTOPS, brushes, relief: undefined, ...over });

describe('the material a shot struck', () => {
  const w = world([box(TEX.METAL, TEX.WOOD)]);

  it('is the brush top’s on a top and its sides’ on a side or the bottom', () => {
    expect(surfaceHit(w, [0, 1, 0], [0, 1, 0])).toBe(SURFACE.METAL);
    expect(surfaceHit(w, [2, 0.5, 0], [1, 0, 0])).toBe(SURFACE.WOOD);
    expect(surfaceHit(w, [0, 0.5, -2], [0, 0, -1])).toBe(SURFACE.WOOD);
    expect(surfaceHit(w, [0, 0, 0], [0, -1, 0])).toBe(SURFACE.WOOD);
    // A slope steeper than IMPACT.UP is a side; the point a hair off the face still finds it.
    expect(surfaceHit(w, [2.005, 0.5, 0], [0.8, 0.6, 0])).toBe(SURFACE.WOOD);
    expect(surfaceHit(w, [0, 1.005, 0], [0.3, 0.95, 0])).toBe(SURFACE.METAL);
  });

  it('is glass, cloth or stone by the texture, stone for any other', () => {
    expect(surfaceHit(world([box(TEX.GLASS, TEX.FABRIC)]), [2, 0.5, 0], [1, 0, 0])).toBe(
      SURFACE.SOFT,
    );
    expect(surfaceHit(world([box(TEX.GLASS, TEX.BRICK)]), [0, 1, 0], [0, 1, 0])).toBe(
      SURFACE.GLASS,
    );
    expect(surfaceHit(world([box(TEX.CONCRETE, TEX.BRICK)]), [2, 0.5, 0], [1, 0, 0])).toBe(
      SURFACE.STONE,
    );
  });

  it('is metal on a shut door, and the ground where no brush is', () => {
    const d = world([], { doors: [{ min: [5, 0, -1], max: [5.2, 2, 1] }] });
    expect(surfaceHit(d, [5, 1, 0], [-1, 0, 0])).toBe(SURFACE.METAL);
    d.doors![0].open = 1;
    expect(surfaceHit(d, [5, 1, 0], [-1, 0, 0])).toBe(SURFACE.STONE);
    expect(surfaceHit(world([], { scenery: 'moon' }), [9, 0, 9], [0, 1, 0])).toBe(SURFACE.DUST);
    expect(surfaceHit(world([], { scenery: 'beach' }), [9, 0, 9], [0, 1, 0])).toBe(SURFACE.SAND);
  });

  it.each([
    ['Tranquility', MOON, SURFACE.DUST],
    ['Landfall', BEACH, SURFACE.SAND],
  ] as const)(
    'is the relief’s on %s, away from the brushes and over the sea',
    (_, def, surface) => {
      const w = build(def);
      const sea = def.water ?? -Infinity;
      let found = 0;
      for (let x = -60; x <= 60 && found < 5; x += 7) {
        for (let z = -60; z <= 60 && found < 5; z += 7) {
          const y = ground(w, x, z);
          if (
            y > sea + 1 &&
            y > -Infinity &&
            atPoint(w, x, z).every(
              i => w.def.brushes[i].max[1] < y - 1 || w.def.brushes[i].min[1] > y + 1,
            )
          ) {
            expect(surfaceHit(w, [x, y, z], [0, 1, 0])).toBe(surface);
            found++;
          }
        }
      }
      expect(found).toBeGreaterThan(0);
    },
  );

  it('is water at or under the sea’s surface, whatever lies under it', () => {
    const w = world([box(TEX.METAL, TEX.METAL)], { water: 3 });
    expect(surfaceHit(w, [0, 1, 0], [0, 1, 0])).toBe(IMPACT.WATER);
    expect(surfaceHit(w, [9, 3 + IMPACT.WET, 9], [0, 0, 1])).toBe(IMPACT.WATER);
    expect(
      surfaceHit(world([box(TEX.METAL, TEX.METAL)], { water: -3 }), [0, 1, 0], [0, 1, 0]),
    ).toBe(SURFACE.METAL);
    expect(BEACH.water).toBeDefined();
    const beach = build(BEACH);
    expect(surfaceHit(beach, [0, BEACH.water! - 2, 0], [0, 1, 0])).toBe(IMPACT.WATER);
  });
});
