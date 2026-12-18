// The shapes of a generated Tranquility half (rille.ts, field.ts, routes.ts). Red's half, x and z
// as the map's (z 140 to 280). No DOM, no Node API.
import type { Leg } from '../../routes/legs';

export type P2 = [x: number, z: number];

/** A crossing of the rille: its kind, its middle x (the stones' west edge), its span kept straight and level, x0 to x1. */
export interface Crossing {
  kind: 'bridge' | 'jump' | 'stones';
  x: number;
  span: [number, number];
  /** Where its bots' run starts on red's side (the lane's end), and the legs from there to blue's side. */
  start: P2;
  legs: Leg[];
  /** Where the legs end on blue's side; its mirror is where blue's come down on red's. */
  end: P2;
}

/** The rille drawn: its crossings west to east, the spires' x, the lip's straight stretches. */
export interface Rille {
  crossings: Crossing[];
  spires: number[];
  straight: [number, number][];
}

/** A crater of the field: its middle, radius, the bowl's depth under the floor, the rim's height. */
export interface Bowl {
  x: number;
  z: number;
  r: number;
  deep: number;
  rim: number;
}

/** A mound: its middle, radius and height. */
export interface Mound {
  x: number;
  z: number;
  r: number;
  h: number;
}

/** A boulder: its middle, radius, height and seed (moon/rocks.ts rockOf()). */
export interface Rock {
  x: number;
  z: number;
  r: number;
  h: number;
  s: number;
}

/** A rock shelf, a mesa: its box x0, z0, x1, z1 and its flat top y, drawn as the rille's stones are. */
export type Mesa = [x0: number, z0: number, x1: number, z1: number, y: number];

/**
 * An outcrop of the field (shelves.ts): its mesas, low to high, each a tier over the last, and
 * the climb up them, a run-up on the ground and a leap onto each in turn (WorldDef.jumps).
 */
export interface Outcrop {
  mesas: Mesa[];
  from: P2;
  legs: Leg[];
}

/** The field drawn: the bots' lanes (a polyline each, by crossing), the features, the packs' places. */
export interface Field {
  lanes: P2[][];
  bowls: Bowl[];
  mounds: Mound[];
  rocks: Rock[];
  /** The rock shelves, climbed tier by tier off the lanes. */
  outcrops: Outcrop[];
  /** The cracks as moon/rift.ts reads them: points x, z from the centre line, half width. */
  cracks: number[][][];
  /** The sinkholes: x, z from the centre line, radius. */
  sinks: number[][];
  /** Level ground (moon/sites.ts FLATS): x0, z0, x1, z1, z from the centre line; a point is x, z, x, z. */
  flats: number[][];
  /** The crossings' strips, as flats. */
  strips: number[][];
  /** Where the field's packs lie, red's: on the lanes' turns. */
  packs: P2[];
  /** Where on the noise the field's swells are taken: a map's own stretch of it. */
  swell: P2;
}
