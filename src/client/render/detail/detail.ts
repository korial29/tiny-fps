// A level's small scenery detail (grilles, railings, rivets, pipes, plant), drawn apart from its large
// surfaces: a level opts in by handing its detail to layDetail() (render/scene.ts sceneryOf()); the
// renderer then draws it with createDetail() (render/ground.ts) and builds the simple program
// (flat.ts, Programs.flat) for that level only. Fine pieces are drawn in tiles near the eye only,
// their stand-ins past it (tiles.ts). See docs/PERFORMANCE.md rule 16.
import type { Cast } from '../cascade/data';
import { cells, seen } from '../cells';
import { STRIDE } from '../../mesh';
import type { Programs } from '../programs';
import type { FlatMaterial } from './flat';
import { createTiles, tiled } from './tiles';
import type { Drawer, Tiles } from './tiles';
import type { Tiers } from './tiers';

/** What a level hands the module: its detail's vertices (STRIDE floats a point), in any order. */
export interface Detail {
  /** Drawn with the level's own program: fine pieces within `reach` of the eye, their stand-ins past it. */
  near: number[];
  far: number[];
  /** Drawn with the level's own program at every distance, in no shadow map (Tiers.bare). */
  bare: number[];
  /** Drawn with the simple program: `base` at every distance, `near` and `far` as above, `bare` as `bare`. */
  flat: Tiers;
  /** Metres a tile of the fine pieces or their stand-ins spans: the runs they are culled by. */
  tile: number;
  /** Metres from the eye within which the fine pieces are drawn, and past which their stand-ins are. */
  reach: number;
  /** The level's own code in the simple program (flat.ts). */
  material: FlatMaterial;
}

/** How many of the detail's vertices each part has, in the order laid (layDetail()), and how it is drawn. */
export interface DetailLayout {
  near: number;
  far: number;
  bare: number;
  base: number;
  flatNear: number;
  flatFar: number;
  flatBare: number;
  /** All of them. */
  n: number;
  tile: number;
  reach: number;
  material: FlatMaterial;
}

/**
 * The detail `d` laid out to be drawn, the last of a level's opaque vertices: the fine pieces, their
 * stand-ins and the bare ones on the level's program, then the simple program's at every distance,
 * fine, stand-ins and bare; the fine pieces and stand-ins tiled (tiled()).
 */
export const layDetail = (d: Detail): { v: number[]; at: DetailLayout } => {
  const parts = [
    tiled(d.near, d.tile),
    tiled(d.far, d.tile),
    d.bare,
    d.flat.base,
    tiled(d.flat.near, d.tile),
    tiled(d.flat.far, d.tile),
    d.flat.bare,
  ];
  const [near, far, bare, base, flatNear, flatFar, flatBare] = parts.map(p => p.length / STRIDE);
  return {
    // concat(), not push(...): a spread of a million numbers overflows the stack.
    v: ([] as number[]).concat(...parts),
    at: {
      near,
      far,
      bare,
      base,
      flatNear,
      flatFar,
      flatBare,
      n: near + far + bare + base + flatNear + flatFar + flatBare,
      tile: d.tile,
      reach: d.reach,
      material: d.material,
    },
  };
};

/** Tiles of fine pieces and of their stand-ins: the first drawn within a distance, the others past it. */
export interface Levels {
  near: Tiles;
  far: Tiles;
  /** Draws the near tiles in the frustum of `m` within the switch distance (times `scale`, Session.reach) of `eye`, the far ones past it. */
  draw: (m: Float32Array, eye: ArrayLike<number>, scale?: number) => void;
}

/**
 * `near` vertices of fine pieces from the vertex `from` of `v`, then `far` of their stand-ins, each
 * tiled by `size` metres (tiled()): the fine tiles drawn within `reach` metres of the eye, the
 * stand-ins' past it.
 */
export const createLevels = (
  gl: Drawer,
  v: number[],
  from: number,
  near: number,
  far: number,
  size: number,
  reach: number,
): Levels => {
  const fine = createTiles(gl, v, from, near, size);
  const stand = createTiles(gl, v, from + near, far, size);
  return {
    near: fine,
    far: stand,
    draw: (m, eye, scale = 1) => {
      // No hidden tile drawn through (gap 0): a fine tile past `reach` would overlap its stand-ins.
      fine.draw(fine.pick(m, eye, reach * scale, false, 0));
      stand.draw(stand.pick(m, eye, reach * scale, true, 0));
    },
  };
};

/** The detail as drawn by createDetail(). */
export interface DrawnDetail {
  draw: (m: Float32Array, eye: ArrayLike<number>, shadow?: Cast, scale?: number) => void;
}

/**
 * Draws the detail laid as `at` from the vertex `from` of `v` (the vertex buffer's), with the
 * programs `P`: `draw(m, eye, shadow)` draws, in the frustum of `m`, the fine pieces within
 * `at.reach` of `eye` and their stand-ins past it on the program in use, and the bare ones; then the
 * simple program's (Programs.flat), the land's program in use after. A `shadow` pass draws only
 * the simple program's pieces drawn at every distance and not bare, on its own program: the sun's
 * map has a texel of some 9 cm (SUN_AREA over SHADOW), as wide as a slat's pitch or a rail, and the
 * fine and bare pieces' shadows were only speckle or a dotted line there. In the sun's near window ('thin', cascade/),
 * whose texel is 2.3 cm, the fine pieces cast too; the bare ones never do (a grate's holes are its texture's).
 */
export const createDetail = (
  gl: WebGL2RenderingContext,
  v: number[],
  from: number,
  at: DetailLayout,
  P: Pick<Programs, 'flat' | 'land' | 'use'>,
): DrawnDetail => {
  const land = createLevels(gl, v, from, at.near, at.far, at.tile, at.reach);
  /** Pieces drawn at every distance from vertex `first`, `n` of them, in runs as the rest of the level. */
  const runs = (first: number, n: number) => {
    const c = cells(v.slice(first * STRIDE, (first + n) * STRIDE), n);
    const draws = new Int32Array(c.n * 2);
    return (m: Float32Array) => {
      const k = seen(c, m, draws);
      for (let i = 0; i < k; i++) {
        gl.drawArrays(gl.TRIANGLES, first + draws[i * 2], draws[i * 2 + 1]);
      }
    };
  };
  const bare = runs(from + at.near + at.far, at.bare);
  const flat = from + at.near + at.far + at.bare;
  const flats = runs(flat, at.base);
  const fine = createLevels(gl, v, flat + at.base, at.flatNear, at.flatFar, at.tile, at.reach);
  const flatBare = runs(flat + at.base + at.flatNear + at.flatFar, at.flatBare);
  return {
    draw: (m: Float32Array, eye: ArrayLike<number>, shadow: Cast = false, scale = 1) => {
      if (!shadow) {
        land.draw(m, eye, scale);
        bare(m);
      } else if (shadow === 'thin') {
        land.near.draw(land.near.pick(m, eye, at.reach));
      }
      // What is drawn at every distance and not bare casts its shadow, with the shadow pass's program.
      const own = shadow ? undefined : P.flat;
      if (own) {
        P.use(own);
      }
      flats(m);
      if (!shadow) {
        fine.draw(m, eye, scale);
        flatBare(m);
      } else if (shadow === 'thin') {
        fine.near.draw(fine.near.pick(m, eye, at.reach));
      }
      if (own) {
        P.use(P.land);
      }
    },
  };
};
