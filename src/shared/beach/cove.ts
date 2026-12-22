// What Landfall's scenery (client/landfall/, hulk/, jungle/) draws a generated beach from, past
// what the brushes and the relief say (WorldDef.cove, gen/beach/): no wreck, no buggy, no volcano;
// the field's debris, boulders, palms and islets, and the palette's sand, forest floor and sea. Absent:
// the hand-made Landfall's (beach/level.ts). No DOM, no Node API.
import type { Vec3 } from './constants';
import type { Piece } from './boxes';

export interface Cove {
  /** Every piece drawn on a box, both halves (LAYOUT.pieces' form): the camps' and the field's debris. */
  pieces: Piece[];
  /** Red's boulders on the sand, x, z, radius, height and seed (ROCKS' form): blue's are their mirrors. */
  rocks: number[][];
  /** Red's islets in the lagoon, x, z, radius, top and seed (ISLETS' form): blue's are their mirrors. */
  isles: number[][];
  /** Red's palms on the sand, x, z and the trunk's radius (TRUNKS' form): blue's are their mirrors. */
  palms: number[][];
  /** The columns of smoke over burning debris, both halves (FIRES' form). */
  smokes: number[][];
  /** The dry sand's colour and the litter's under the trees (client/landfall/data.ts PALE, LITTER). */
  sand: [Vec3, Vec3];
  /** Where the litter's colour starts on the ground, x (absent: the hand-made map's first trees): the landing's hill (beachhead/). */
  litter?: number;
  /** Grass over the sand (the landing's dune, beachhead/flora.ts turfAt()): its colour and its share, 0 to 1, at each point. */
  turf?: { rgb: Vec3; at: (x: number, z: number) => number };
  /** The sea: its colour in the shallows, out deep, and what a metre of it takes of red, green and blue (water.ts WATER). */
  sea: [Vec3, Vec3, Vec3];
  /** A forest seed's clearings and paths, both halves (forest.ts WALKED's form): absent, the hand-made glade and paths. */
  walked?: [number, number, number, number][];
  /** A forest seed's ruins of stone, both halves: each x0, y0, z0, x1, y1, z1 of a block, drawn bevelled (client/landfall/ruins.ts). */
  ruins?: number[][];
  /** A forest seed's plaza round its pyramid (x0, z0, x1, z1): client/landfall/flagstones.ts lays its broken flagstones. */
  plaza?: [number, number, number, number];
  /** A forest seed's terraces' tiers, both halves, among `ruins` too (ruins' form): ruins.ts draws them with a rim course. */
  terraces?: number[][];
  /** A forest seed's flags, both halves (x, z): flagstones.ts paves a court round each base's square. */
  courts?: [number, number][];
}
