// Landfall's smoke and fire (docs/BEACH.md): a column of dark smoke over each torn engine and each
// broken end of the hull, small fires at their feet. Built once: every column is a stack of soft
// balls that never move, and the shader makes them smoke (water.ts PLUME, compiled only into
// Landfall's program): a noise that climbs through them by the time alone. No DOM.
import { FIRES } from '../../shared/beach';
import { clamp } from '../../shared/maths/clamp';
import type { WorldDef } from '../../shared/world';
import { BANDS, FLAMES, GAP, LEAN, SLICES, SMOKE } from './data';

export { FIRES };

/** A ball of radii `rx`, `ry` round `c`, as SMOKE: `at` gives c.x from a vertex's height, `id` is c.y, `w` c.w. */
export const ball = (
  o: number[],
  [cx, cy, cz]: number[],
  rx: number,
  ry: number,
  at: (y: number) => number,
  id: number,
  w: number,
) => {
  const p = (i: number, j: number) => {
    const [a, b] = [(Math.PI * i) / BANDS, (2 * Math.PI * j) / SLICES];
    const [nx, ny, nz] = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
    const y = cy + ry * ny;
    return [cx + rx * nx, y, cz + rx * nz, nx, ny, nz, at(y), id, SMOKE, w];
  };
  for (let i = 0; i < BANDS; i++) {
    for (let j = 0; j < SLICES; j++) {
      if (i) {
        o.push(...p(i, j), ...p(i, j + 1), ...p(i + 1, j));
      }
      if (i < BANDS - 1) {
        o.push(...p(i, j + 1), ...p(i + 1, j + 1), ...p(i + 1, j));
      }
    }
  }
};

/** Each map's vertices, and the fires of its chunk they were made with. */
const made = new WeakMap<WorldDef, [number[][], number[]]>();

/**
 * The smoke's and the fires' vertices, in the renderer's format: drawn after the sky, blended
 * (render.ts). A column's balls grow as they rise and lean inland, each overlapping the last;
 * three flames stand round its foot. `blazes` are fires drawn only (Decor.blazes), after the map's.
 */
export const plumes = (def: WorldDef, blazes: number[][] = []): number[] => {
  const [was, kept] = made.get(def) ?? [];
  let o = kept;
  if (!o || was != blazes) {
    made.set(def, [blazes, (o = [])]);
    // Then the small fires among the burnt trees past the nose, their flames k times as big.
    // A generated beach's (WorldDef.cove) over its burning debris, else the wreck's.
    [...(def.cove?.smokes ?? FIRES), ...blazes].forEach(([x, y, z, tall, r0, r1, k = 1], id) => {
      for (let h = 0; h < tall;) {
        const t = h / tall;
        const r = r0 + (r1 - r0) * t ** 0.8;
        // Off the line by a little, each its own way: a column, not a pipe.
        const [dx, dz] = [Math.sin(id + h * 1.7), Math.cos(id * 2 + h * 2.3)];
        ball(
          o!,
          [x + LEAN * tall * t ** 1.6 + 0.2 * r * dx, y + h, z + 0.2 * r * dz],
          r,
          r,
          v => clamp((v - y) / tall),
          id,
          0,
        );
        // A ball every 0.7 m at least: a thin column needs no more to look round.
        h += Math.max(0.8 * r, GAP);
      }
      for (let j = 0; j < FLAMES; j++) {
        const [a, tip] = [id + j * 2.1, (1.6 + 0.5 * j) * k];
        ball(
          o!,
          [x + 0.6 * r0 * Math.cos(a), y + 0.4 * tip, z + 0.6 * r0 * Math.sin(a)],
          0.55 * k,
          0.5 * tip,
          v => (v - y) / tip + 0.1,
          id,
          1,
        );
      }
    });
  }
  return o;
};
