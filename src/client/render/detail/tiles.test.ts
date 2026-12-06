import { describe, expect, it } from 'vitest';
import { BEACH } from '../../../shared/beach';
import { parts } from '../../jungle';
import { STRIDE } from '../../mesh';
import { GRASS_TILE } from '../../landfall/constants';
import { createLevels } from './detail';
import { createTiles, tiled } from './tiles';

const made = parts(BEACH);

/** A triangle of STRIDE floats a point, its first point at (x, 0, z). */
const tri = (x: number, z: number) =>
  [0, 1, 2].flatMap(k => [x + k * 0.1, 0, z, 0, 1, 0, 0, 0, 0, 1]);

/** A view matrix that sees everything: the identity, with every point in the clip box. */
const ALL = new Float32Array([1e-4, 0, 0, 0, 0, 1e-4, 0, 0, 0, 0, 1e-4, 0, 0, 0, 0, 1]);

/** A stand-in for the context that records each draw as [first, count]. */
const recorder = () => {
  const calls: [number, number][] = [];
  return {
    calls,
    gl: {
      TRIANGLES: 4 as const,
      drawArrays: (_: number, f: number, n: number) => void calls.push([f, n]),
    },
  };
};

describe('tiles', () => {
  it('sorts the undergrowth by tile, every triangle kept, each tile one run', () => {
    const g = tiled(made.brush, GRASS_TILE);
    expect(g.length).toBe(made.brush.length);
    const tile = (t: number) =>
      `${Math.floor(g[t * 3 * STRIDE] / GRASS_TILE)} ${Math.floor(g[t * 3 * STRIDE + 2] / GRASS_TILE)}`;
    const seen = new Set<string>();
    let last = '';
    for (let t = 0; t < g.length / (3 * STRIDE); t++) {
      const k = tile(t);
      if (k != last) {
        // A tile met again after another one began: not one run.
        expect(seen.has(k)).toBe(false);
        seen.add(k);
        last = k;
      }
    }
  });

  it('draws the tiles within reach of the eye only, from where they lie in the buffer', () => {
    // Two vertices of something else first, then tiles of 10 m at x = 5, 25 and 105.
    const v = [
      ...new Array(2 * STRIDE).fill(0),
      ...tiled([...tri(105, 5), ...tri(5, 5), ...tri(25, 5), ...tri(6, 6)], 10),
    ];
    const { calls, gl } = recorder();
    const t = createTiles(gl, v, 2, (v.length - 2 * STRIDE) / STRIDE, 10);
    /** The x of each triangle the last draws covered, in order. */
    const drawn = () =>
      calls.flatMap(([f, n]) => Array.from({ length: n / 3 }, (_, k) => v[(f + 3 * k) * STRIDE]));
    t.draw(t.pick(ALL, [0, 0, 0], 30));
    // The tile at x = 5 holds both its triangles, together: one run a tile.
    expect(drawn().sort((a, b) => a - b)).toEqual([5, 6, 25]);
    calls.length = 0;
    t.draw(t.pick(ALL, [0, 0, 0], 30, true));
    expect(drawn()).toEqual([105]);
  });

  it('draws the fine pieces near the eye and their stand-ins past the switch distance', () => {
    const near = tiled([...tri(5, 5), ...tri(105, 5)], 16);
    const far = tiled([...tri(6, 6), ...tri(106, 6)], 16);
    const v = [...near, ...far];
    const { calls, gl } = recorder();
    createLevels(gl, v, 0, near.length / STRIDE, far.length / STRIDE, 16, 50).draw(ALL, [0, 0, 0]);
    expect(calls.map(([f]) => v[f * STRIDE])).toEqual([5, 106]);
  });
});
