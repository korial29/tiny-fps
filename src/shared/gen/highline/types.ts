// The shapes of a generated Highline half (plan.ts, connect.ts, place.ts). No DOM, no Node API.

export type Vec3 = [number, number, number];
/** A footprint: x0, z0 to x1, z1. */
export type Rect = [x0: number, z0: number, x1: number, z1: number];

/** A building of red's half, the tower, or the plaza's red half. */
export interface Block {
  q: Rect;
  /** Its roof's height. */
  h: number;
  kind: 'tower' | 'cell' | 'plaza';
  /** Its column (0 to COLUMNS - 1) and its row from the plaza (0 the nearest); the plaza's are -1. */
  col: number;
  row: number;
  /** What crates and pick-ups keep off on its roof: crossings' lanes, pick-ups, crates. */
  kept: Rect[];
  /**
   * The openings of its edges onto crossings, the parapet left out there (edges.ts): the edge as
   * an index in `q` (0 the low x side, 1 the low z, 2 the high x, 3 the high z), then the
   * stretch along it.
   */
  open: [edge: number, from: number, to: number][];
}

/** A crossing between two blocks across a gap along `axis` (0: x, 2: z), over `span` of the other axis. */
export interface Link {
  a: number;
  b: number;
  axis: 0 | 2;
  /** The gap's two edges along the axis, low then high, and the block on the low side. */
  e: [number, number];
  low: number;
  span: [number, number];
  kind: 'jump' | 'bridge' | 'stairs';
}

/** Red's half drawn: the blocks (the tower first), the plaza's index, the crossings, the map's length. */
export interface Plan {
  blocks: Block[];
  plaza: number;
  links: Link[];
  /** The centre line: the map runs from z 0 to 2 zed. */
  zed: number;
  /** The map's width, x 0 to it. */
  width: number;
}
