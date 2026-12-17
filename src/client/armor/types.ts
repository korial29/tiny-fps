/** A corner being clipped: its place at rest, its weights of its skin triangle's corners, its normal at rest, then the limits it lies on (BITS). */
export type Corner = number[];

/**
 * A recipe: triangles of corners, each [skin triangle, its three weights, how far off the skin,
 * the slope of the swell at rest (x, y, z), the normal at rest (x, y, z)], and per triangle its
 * colour, layer, whether it is a wall (its normal its own, flat) and its region (-1: a scratch).
 */
export interface Recipe {
  c: number[];
  t: number[];
  /** Per triangle, the region it lies on: its own, or for a scratch its plate's (-1: none). */
  on?: number[];
  /** The triangles each kind of wearer has (armor()'s `ninja`, astronaut and `bare` bits), listed on first use. */
  k?: Int32Array[];
  /** Their corners, each distinct one once (shared()), by the same wearer. */
  s?: Shared[];
}

/**
 * A wearer's armour as armor() reads it each frame, in typed arrays in the order read. Next to each
 * other, triangles share their corners, two or three times over on the marine: each distinct one is
 * here once.
 */
export interface Shared {
  /** Per corner, the first float of its skin triangle in what skin() wrote. */
  o: Int32Array;
  /**
   * Per corner, PACK numbers: its three weights; the same for its normal (the other way where it is
   * turned), and for its normal's height (0 where turned); how far off the skin; the slope of the
   * swell at rest; the unit normal at rest (only where there is a slope).
   */
  g: Float64Array;
  /** Per triangle, its three corners. */
  x: Int32Array;
  /** Per triangle, 1 for a wall (its normal its own, flat). */
  wall: Uint8Array;
  /** Per triangle, its colour and layer as the shader takes them (r, g, layer, b), painted for `by`. */
  tint: Float64Array;
  /** The plates' colour (-1s for none), the accent and whether it is the ninja's breastplate's, that `tint` was painted for. */
  by: number[];
}

/** The numbers of a corner in Shared.g. */
export const PACK = 16;
export const CORNER = 11;
export const TRI = 6;
/** A triangle's kind, bits: 1 a wall (its normal its own, flat); from TURN on, one for each corner of its skin triangle whose normal is taken the other way. */
export const TURN = 2;

/** A moulded corner: how far off the skin, the tilt of its normal (rest normal less the shell's), its rest normal. */
export type Moulded = number[];

/** A moulded plate's shell: its axis, the fit's weights, its clearance, per build and region. */
export interface Shell {
  z0: number;
  w: number[];
  clear: number;
}
