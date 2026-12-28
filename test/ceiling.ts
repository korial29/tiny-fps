// Test helper: a cave's ceiling (docs/CAVES.md "Walls and ceiling") over a floor at y = 0: a wall along x = 2 up
// to it, then going west 5 m high, 4.6 past x = 0, 5.1 past x = -3, and an edge at x = -6, 9 m beyond it. At
// z = 6 a block hangs 1 m under it across the way.
import { TEX } from '../src/shared/types';
import { build } from '../src/shared/world';
import type { Brush, WorldDef } from '../src/shared/world';
import { duo } from './teams';

type Vec3 = [number, number, number];
const box = (min: Vec3, max: Vec3): Brush => ({ min, max, top: TEX.TILE, side: TEX.BRICK });
const slab = (x0: number, x1: number, y: number): Brush => box([x0, y, -30], [x1, 12, 30]);

export const CEILING_DEF: WorldDef = {
  brushes: [
    box([-40, -5, -40], [40, 0, 40]),
    box([2, 0, -30], [3, 12, 30]),
    slab(0, 2, 5),
    slab(-3, 0, 4.6),
    slab(-6, -3, 5.1),
    slab(-20, -6, 9),
    box([-3, 3.6, 6], [0, 5, 7]),
  ],
  teams: duo([[-20, 0, 20, 0]]),
  floor: -50,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};
export const ceiling = build(CEILING_DEF);
