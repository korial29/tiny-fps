import type { Uv } from '../../face/features';

/**
 * One shape() call's mesh under construction, made once by context() and passed to every stage:
 * the level of detail, and the arrays the stages push into, in the order of the returned Skin.
 */
export type Shape = {
  lod: number;
  xeno: boolean;
  /** The ninja's armpit, raised with his arm (PIT_FLOOR): his skins alone, not the marine's. */
  pit: boolean;
  /** 0 far, 1 near, 2 close, from `lod` (see context()). */
  tier: number;
  /** Six floats a vertex: its position, then its normal (filled by shade()). */
  v: number[];
  /** Two joints a vertex, and the second one's weight in `w`. */
  j: number[];
  w: number[];
  /** Three vertex ids a triangle, three colours (`c`, the second `c2` and their mix `cm`) and one part (`l`). */
  t: number[];
  c: number[];
  l: number[];
  /** The KIND of each vertex. */
  g: number[];
  c2: number[];
  cm: number[];
  /** The KIND of the vertices being put, and what the fields know of each (Uv). */
  kind: number;
  uvs: Uv[];
};

/** The trunk's rows of vertices, as lofts() leaves them, and the sides of its rings: the head starts on its last row. */
export type Trunk = {
  T: number[][];
  N: number;
  /** The vertices of the xenomorph's arms' openings (ARM_HOLE), which armpits() leaves in place. */
  hole: number[];
};

/** The head's pieces under construction, made by head() and passed to tri(), patch() and the face's stages. */
export type Head = {
  s: Shape;
  tints: number[][];
  spots: Map<string, number>;
};
