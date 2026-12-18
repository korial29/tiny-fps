// The shapes of a generated Landfall's forest (forest/index.ts). No DOM, no Node API.
import type { Leg } from '../../../routes/legs';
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
  /** Red's routes through the forest, each from the home's flag to the centre line. */
  lanes: P2[][];
  /** The sand's lanes' start: from the flag out of the home onto the beach. */
  out: P2[];
  /** Red's home clearing, where its flag and spawns are, and the flag's x and z in it. */
  home: Quad;
  flag: P2;
  /** Where the forest's packs lie, on the relief's nodes: in the first clearing, at the plaza's side. */
  packs: P2[];
}

/** A climb: its run-up's start on the ground and its legs, each onto the next tier. */
export interface Climb {
  from: P2;
  legs: Leg[];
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
  /** The sand's lanes' start: from the flag out of the home onto the beach. */
  out: P2[];
  /** The pyramid's blocks, across the line, written once. */
  temple: Block[];
  /** Red's ruins, palms (x, z, trunk radius) and boulders. */
  ruins: Block[];
  palms: number[][];
  rocks: Rock[];
  /** Red's terraces' blocks (among `ruins` too) and their climbs, the run-up's ground read. */
  terraces: Block[][];
  climbs: { from: [number, number, number]; legs: Leg[] }[];
  /** Red's flag on its dais (x, y, z) and its spawns (x, y, z, yaw). */
  base: [number, number, number];
  spawns: [number, number, number, number][];
  /** Red's gun, katana, flak and rocket racks round its flag. */
  racks: [number, number, number][];
  /** Where the forest's packs lie, red's. */
  packs: P2[];
}
