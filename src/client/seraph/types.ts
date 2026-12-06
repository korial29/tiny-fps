// Seraphfall's sculpture (docs/SERAPH.md): what its mesh families share.
import type { Vec3 } from '../mesh';

/** A vertex before it is written: its place, its normal and its flat colour. */
export type Vert = [p: Vec3, n: Vec3, rgb: number[]];

/** A face of a piece's box: across the axis `a` (0 x, 1 y, 2 z), its low (-1) or high (1) side. */
export type Face = {
  a: number;
  s: number;
  /** Only this many metres of the face under the box's top are touched (a slab's flanks: its ledge). */
  band?: number;
};

/** How a plate (a wall a runner goes along: a feather on edge, a rib, the crest) is drawn. */
export type Style = {
  /** The colour at `u` along the plate (0 to 1), `f` across it (-1 the foot, 0 the shaft, 1 the top), on its `k`th band. */
  paint: (u: number, f: number, k: number) => number[];
  /** How far the bands' normals lean either way: the barbs' grooves. */
  groove: number;
  /** Metres a band spans along the plate. */
  band: number;
  /** How far the top and the foot arch past the box at the middle, metres. */
  arch: [top: number, foot: number];
  /**
   * Its top is flush with its box's: the rim's round lies on it and no blade stands past an end near
   * it. A rib's is landed on off the back; the crest's is passed over by its runners.
   */
  flush?: boolean;
  /** Metres the bands lean toward the tip at the edges. */
  slant: number;
  /** Metres the outline runs on past the root's end and past the tip's, where nothing is near (plate.ts room()). */
  end?: [root: number, tip: number];
  /** How strongly the flutes along a flank lean the light (1 by default): less on polished gold. */
  flute?: number;
  /** How far the normals of every other station across lean up and down: growth lines along the plate. */
  ridge?: number;
  /** The share of its thickness the plate loses toward the lowest point of its foot's arch. */
  taper?: number;
  /** A shaft along the middle of each flank. */
  shaft?: number[];
  layer?: number;
  /** The shaft's layer and the rim's, if not the flanks'. */
  horn?: number;
};
