// Vertices in tiles, drawn near the eye only (Landfall's undergrowth, Decor.grass; a level's fine
// detail, detail.ts): their triangles sorted by the square of `size` metres their first point is
// in, so that cells() cuts them into one run a tile, and each pass draws the tiles in its view
// within (or past) a distance of the eye. The order inside a tile is kept.
import { GAP, cells, seen } from '../../cells';
import { STRIDE } from '../../mesh';

/** The triangles of `v` (STRIDE floats a point), tile by tile, tiles of `size` metres. */
export const tiled = (v: number[], size: number): number[] => {
  const tile = new Map<string, number[]>();
  const per = 3 * STRIDE;
  for (let t = 0; t < v.length; t += per) {
    const key = `${Math.floor(v[t] / size)} ${Math.floor(v[t + 2] / size)}`;
    let out = tile.get(key);
    if (!out) {
      tile.set(key, (out = []));
    }
    for (let i = 0; i < per; i++) {
      out.push(v[t + i]);
    }
  }
  const all: number[] = [];
  for (const out of tile.values()) {
    for (let i = 0; i < out.length; i++) {
      all.push(out[i]);
    }
  }
  return all;
};

/** What draws: a WebGL2 context or a stand-in in a test. */
export type Drawer = Pick<WebGL2RenderingContext, 'drawArrays' | 'TRIANGLES'>;

/** A stretch of the drawn vertices already tiled (tiled()), and the tiles the last pick chose. */
export interface Tiles {
  /** Its first vertex in the vertex buffer, and how many it has. */
  from: number;
  n: number;
  /**
   * Picks the tiles in the frustum of `m` within `reach` metres of `eye` (past it if `past`), at
   * most `gap` hidden ones drawn through between two seen (seen() in cells.ts): how many runs to draw.
   */
  pick: (
    m: Float32Array,
    eye: ArrayLike<number>,
    reach: number,
    past?: boolean,
    gap?: number,
  ) => number;
  /** Draws the first `k` runs of the last pick. */
  draw: (k: number) => void;
}

/**
 * The `n` vertices of `v` from the vertex `from` on, tiled by tiles of `size` metres (tiled()), as
 * drawn from the vertex buffer that holds `v`.
 */
export const createTiles = (
  gl: Drawer,
  v: number[],
  from: number,
  n: number,
  size: number,
): Tiles => {
  const runs = cells(v.slice(from * STRIDE, (from + n) * STRIDE), n, size);
  const draws = new Int32Array(runs.n * 2);
  return {
    from,
    n,
    pick: (m, eye, reach, past = false, gap = GAP) => seen(runs, m, draws, gap, eye, reach, past),
    draw: k => {
      for (let i = 0; i < k; i++) {
        gl.drawArrays(gl.TRIANGLES, from + draws[i * 2], draws[i * 2 + 1]);
      }
    },
  };
};
