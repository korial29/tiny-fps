// The shapes of a generated Landfall's forest (forest/index.ts). No DOM, no Node API.
import type { P2, Rock } from '../types';

/** A rectangle on the ground, x0, z0, x1, z1. */
export type Quad = [number, number, number, number];
/** A block of stone, x0, y0, z0, x1, y1, z1. */
export type Block = [number, number, number, number, number, number];

/** The clearings and paths, red's but the plaza, which lies across the line. */
export interface Layout {
  plaza: Quad;
  /** Red's clearings: the first, off the plaza, and the deeper one. */
  clearings: [Quad, Quad];
  /** Red's paths: from the sand to the first clearing and to the plaza, and the links between. */
  paths: Quad[];
  /** Red's routes through the forest, each from the camp's front to the centre line. */
  lanes: P2[][];
}

/** The pyramid on the centre line: its blocks, written once, where it stands, its top and its shrine's roof. */
export interface Temple {
  blocks: Block[];
  quad: Quad;
  /** Where an eye stands on it: on the top tier, and on the shrine's roof when there is one. */
  eyes: [number, number, number][];
}

/** A forest seed's play space and what stands in it. */
export interface Forest {
  /** Every clearing and path, both halves: the forest's walked rectangles (beach/forest.ts WALKED's form). */
  walked: Quad[];
  /** The plaza round the pyramid, both halves. */
  plaza: Quad;
  /** Red's routes through it. */
  lanes: P2[][];
  /** The pyramid's blocks, across the line, written once. */
  temple: Block[];
  /** Red's ruins, palms (x, z, trunk radius) and boulders. */
  ruins: Block[];
  palms: number[][];
  rocks: Rock[];
}
