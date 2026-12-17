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

/** The set piece along the centre line (data.ts SETS): red's pieces and rocks, the pieces across the line written once, red's smokes. */
export interface SetPiece {
  kind: string;
  pieces: Part[];
  centre: Part[];
  rocks: Rock[];
  smokes: number[][];
}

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
  /** Its set piece, apart from the rest: the field's floor (data.ts FEATURE_FLOOR) leaves it out. */
  set: SetPiece;
}
