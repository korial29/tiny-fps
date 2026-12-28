import type { Leg } from '../routes/legs';

export type Vec3 = [number, number, number];
export type Rect = [x0: number, z0: number, x1: number, z1: number];

/** A rectangle of floor at the height `y`, or on the relief's ground when `r`. */
export interface Poly {
  q: Rect;
  y: number;
  r?: boolean;
  /** Under something too low to stand: gone through crouched. */
  low?: boolean;
  /** Deep water, swum at its level (`y`, the feet's): left onto a top by a climb out (portals()). */
  wet?: boolean;
  /** Under the weak spot of that index (World.weak): no floor while it is closed (barred()). */
  weak?: number;
}

/** How a body goes through a portal: walks either way, drops down it, or jumps up onto a box. */
export const PASS = { WALK: 0, DROP: 1, HOP: 2 } as const;

/** A way out of a rectangle: through a portal (from `a` to `b` on the line between the two), or a link of legs. */
export interface Edge {
  to: number;
  a?: [number, number];
  b?: [number, number];
  pass?: number;
  /** A link: where its first leg starts, where its last ends, its legs and the route it is a leg of (-1 none). */
  from?: Vec3;
  end?: Vec3;
  legs?: Leg[];
  route?: number;
  /** Seconds, about, past the walk to it: a link's own. */
  cost: number;
  /** How often a bot came down off this link: each makes it dearer for the room's life. */
  fails?: number;
  /** The seconds it takes, about, for the shortest way (short.ts quick()), once worked out. */
  quick?: number;
  /** The first link of a crossing (the moon's): AREA more for a bot that prefers another route. */
  toll?: boolean;
}

export interface Nav {
  polys: Poly[];
  out: Edge[][];
  /** Cell key to the rectangles that touch the cell, PORTAL metres round included. */
  grid: Map<number, number[]>;
  /** The route each rectangle is a crossing of, under `ways`; -1 for none. */
  route: Int8Array;
  /** How many routes the world has for its bots to spread over: ROUTES', or Landfall's five ways. */
  ways: number;
  /** How many times longer a metre swum takes than one run, for the class the map is built for. */
  swim: number;
}

/** A point a bot goes to: walking, or flying a leg there (`edge` the link of the leg). */
export interface Step {
  to: Vec3;
  leg?: Leg;
  edge?: Edge;
  /** The walk to it goes through deep water (Poly.wet), though the point itself may be on a floor. */
  wet?: boolean;
}
