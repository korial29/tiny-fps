// A level's dressing in three steps by distance, on the level's own program (the landing's trenches,
// beachhead/trench/, 2026-12-23): fine near the eye, stand-ins past it, rough shapes further still, which
// also cast for the others in the shadow maps. The steps are switched a tile at a time and a tile has one
// box for all of its steps, so that where one ends the next begins: no piece twice, none missing.
import { GAP, seen, type Cells, type SightOf } from '../cells';
import { STRIDE } from '../../mesh';
import type { Drawer } from './tiles';

/** A tile's vertices (STRIDE floats a point) by when they are drawn. */
export interface Step {
  /** Within StepsAt.reach metres of the eye; past it to StepsAt.end; past that, and at every distance in the shadow maps. */
  near: number[];
  far: number[];
  rough: number[];
  /** In the shadow maps alone, beside `rough`. */
  cast: number[];
  /** At every distance, in no shadow map. */
  bare: number[];
}

/** The switch distances (metres, times Session.reach) and what a tile spans. */
export interface StepsAt {
  tile: number;
  reach: number;
  end: number;
  /** Its sight goes by each step's own points, not by the bounds its tile has for all: a low step is hidden where a tall one shows. */
  apart?: boolean;
}

/** Dressing by the tile. */
export interface Steps {
  /** The tile round the place (x, z): what stands there goes there whole, at each of its steps. Those of another `layer` (a floor over it) are tiles of their own. */
  at: (x: number, z: number, layer?: number) => Step;
  /** The tiles, row after row. */
  all: () => Step[];
}

export const createSteps = (tile: number): Steps => {
  const tiles = new Map<string, { i: number; j: number; l: number; s: Step }>();
  return {
    at: (x, z, l = 0) => {
      const [i, j] = [Math.floor(x / tile), Math.floor(z / tile)];
      const k = `${i} ${j} ${l}`;
      let t = tiles.get(k);
      if (!t) {
        tiles.set(k, (t = { i, j, l, s: { near: [], far: [], rough: [], cast: [], bare: [] } }));
      }
      return t.s;
    },
    all: () =>
      [...tiles.values()].sort((a, b) => a.i - b.i || a.j - b.j || a.l - b.l).map(t => t.s),
  };
};

/** Draws the dressing in the frustum of `m` for `eye`, the switch distances times `scale`. */
export type DrawSteps = (
  m: Float32Array,
  eye: ArrayLike<number>,
  shadow?: boolean,
  scale?: number,
) => void;

/** Dressing laid out: its vertices, and its drawer once they are in the vertex buffer from the vertex `from` on. */
export interface Dressing {
  v: number[];
  drawer: (gl: Drawer, from: number) => DrawSteps;
}

/** `sight`: what the map itself hides of them (Decor.sight). */
export const laySteps = (
  steps: Steps,
  { reach, end, apart }: StepsAt,
  sight?: SightOf,
): Dressing => {
  const tiles = steps.all();
  const n = tiles.length;
  const box = new Float32Array(n * 6);
  tiles.forEach((t, i) => {
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (const v of Object.values(t) as number[][]) {
      for (let o = 0; o < v.length; o += STRIDE) {
        for (let k = 0; k < 3; k++) {
          b[k] = Math.min(b[k], v[o + k]);
          b[k + 3] = Math.max(b[k + 3], v[o + k]);
        }
      }
    }
    // A centimetre round it, as cells() has.
    box.set(
      b.map((c, k) => c + (k < 3 ? -0.01 : 0.01)),
      i * 6,
    );
  });
  const v: number[] = [];
  const run = (step: keyof Step): Cells => {
    const [first, count] = [new Int32Array(n), new Int32Array(n)];
    tiles.forEach((t, i) => {
      first[i] = v.length / STRIDE;
      count[i] = t[step].length / STRIDE;
      for (let o = 0; o < t[step].length; o++) {
        v.push(t[step][o]);
      }
    });
    return { n, first, count, box };
  };
  const [near, far, rough, cast, bare] = (['near', 'far', 'rough', 'cast', 'bare'] as const).map(
    run,
  );
  const draws = new Int32Array(n * 2);
  // Asked of each step by its own points, or of the tiles once.
  const looks = (apart ? [[near], [far], [rough], [bare]] : [[near, far, rough, cast, bare]]).map(
    runs => sight?.(v, runs),
  );
  /** What each of them says in a frame. */
  const on: (Uint8Array | undefined)[] = [];
  return {
    v,
    drawer: (gl, from) => {
      const draw = (k: number) => {
        for (let i = 0; i < k; i++) {
          if (draws[i * 2 + 1]) {
            gl.drawArrays(gl.TRIANGLES, from + draws[i * 2], draws[i * 2 + 1]);
          }
        }
      };
      return (m, eye, shadow = false, scale = 1) => {
        if (shadow) {
          draw(seen(rough, m, draws));
          draw(seen(cast, m, draws));
          return;
        }
        // No tile of another step's drawn through (gap 0).
        const [a, b] = [reach * scale, end * scale];
        for (let k = 0; k < 4; k++) {
          on[k] = looks[k] ? looks[k]!(m, eye) : on[0];
        }
        draw(seen(near, m, draws, 0, eye, a, false, Infinity, on[0]));
        draw(seen(far, m, draws, 0, eye, a, true, b, on[1]));
        draw(seen(rough, m, draws, 0, eye, b, true, Infinity, on[2]));
        draw(seen(bare, m, draws, GAP, undefined, 0, false, Infinity, on[3]));
      };
    },
  };
};
