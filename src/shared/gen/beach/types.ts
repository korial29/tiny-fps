// The shapes of a generated Landfall half (ground.ts, field.ts, routes.ts). Red's half, x and z as
// the map's (z 125 to 250). No DOM, no Node API.
import type { Part } from '../../beach/boxes';

export type P2 = [x: number, z: number];

/** The sand drawn: dunes (height, width, where they start, their offset on the noise), a ridge (x, half width, height), inlets (z, half width, inland end x) and their floor. */
export interface Sand {
  dunes: [number, number, number, number];
  berm?: [number, number, number];
  inlets: [number, number, number][];
  floor: number;
}

/** A boulder: x, z, radius, height, seed (beach/rocks.ts ROCKS' form). */
export type Rock = [number, number, number, number, number];

/** The field drawn on the sand. */
export interface Field {
  /** The bots' lanes, west to east: the camp's front, the near turn, the far turn, the point on the centre line. */
  lanes: P2[][];
  rocks: Rock[];
  /** Red's debris, each a piece and its brush. */
  pieces: Part[];
  /** Pieces across the centre line, written once. */
  centre: Part[];
  /** Red's palms: x, z, trunk radius. */
  palms: number[][];
  /** Red's islets: x, z, radius, top, seed. */
  isles: number[][];
  /** Red's columns of smoke: x, y, z of a piece's top. */
  smokes: number[][];
}
