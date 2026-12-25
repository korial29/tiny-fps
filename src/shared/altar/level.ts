// Kazehime's arena (docs/KAZEHIME.md; maps.ts DENS): Seraphfall in her fight. Every box of the hand-made map in its
// place, and over the seraph's back the sanctuary's nave (data.ts): one level floor, walls and balustrades nobody
// gets over, eight covers taller than a man. client/altar/ draws it. No DOM, no Node API.
import { SERAPH } from '../seraph';
import { THICK } from '../seraph/ruins';
import { TEX } from '../types';
import type { Brush, Spawn, TeamDef, WorldDef } from '../world';
import { ALTAR_AT, COVERS, DECK, EDGES, FLOOR, RED_AT, SLAB, type Stretch } from './data';

type Vec3 = [number, number, number];
const [X0, Z0, X1, Z1] = FLOOR;
/** Where the walls' boxes start, inside the floor. */
const LOW = DECK - 1;

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Brush => ({
  min: [x0, y0, z0],
  max: [x1, y1, z1],
  top: TEX.STONE,
  side: TEX.STONE,
  // The scenery's: never drawn as a box, never held by a chain.
  ghost: true,
  slick: true,
});
/** A bound (Brush.sheer): no body gets over it nor holds on it, be it lifted by an updraft. */
const bound = (b: Brush): Brush => ({ ...b, sheer: true });

const edge = ({ side, at: [a, b], h }: Stretch): Brush => {
  const top = DECK + h;
  switch (side) {
    case 'north':
      return bound(box(a, LOW, Z0 - THICK, b, top, Z0));
    case 'south':
      return bound(box(a, LOW, Z1, b, top, Z1 + THICK));
    case 'west':
      return bound(box(X0 - THICK, LOW, a, X0, top, b));
    default:
      return bound(box(X1, LOW, a, X1 + THICK, top, b));
  }
};

const P = SLAB.past;
const nave: Brush[] = [
  box(X0 - P, DECK - SLAB.thick, Z0 - P, X1 + P, DECK, Z1 + P),
  ...EDGES.map(edge),
  ...COVERS.map(([x0, z0, x1, z1, h]) => bound(box(x0, DECK, z0, x1, DECK + h, z1))),
];

const on = (x: number, z: number): Vec3 => [x, DECK, z];
/** Facing +x, toward her, and -x, toward red. */
const [EAST, WEST] = [-Math.PI / 2, Math.PI / 2];

/** Red's racks along the west wall either side of the gate: who comes back arms himself before the storm hurts him; blue's their mirrors. */
const RACKS: [keyof TeamDef, number][] = [
  ['rack', 91.5],
  ['blade', 89],
  ['rifle', 86.5],
  ['rail', 108.5],
  ['flak', 111],
  ['rocket', 113.5],
];
const racks = (x: number) => Object.fromEntries(RACKS.map(([k, z]) => [k, on(x, z)]));

const RED: TeamDef = {
  base: on(16, 100),
  spawns: RED_AT.map(([x, z]): Spawn => [x, DECK, z, EAST]),
  ...racks(13.2),
};
const BLUE: TeamDef = {
  base: on(52.5, 100),
  spawns: [-4, -2, 2, 4].map((z): Spawn => [52.5, DECK, ALTAR_AT[1] + z, WEST]),
  ...racks(52.8),
};

const both = (x: number, z: number): Vec3[] => [on(x, z), on(x, 200 - z)];

export const ALTAR: WorldDef = {
  ...SERAPH,
  tag: 'The altar of the wind',
  lore: 'The sanctuary’s nave fell with the seraph and lies across its back, open to the sky. The Hyoko hung it with charms, raised an altar there and called the wind down to it. It answered.',
  brushes: [
    // The plain map's boxes in their order. No chain holds on them: off the nave a red would be out of the fight.
    ...SERAPH.brushes.map(b => ({ ...b, slick: true })),
    ...nave,
  ],
  teams: [RED, BLUE],
  packs: [...both(25, 82), ...both(51.5, 93)],
  // The eye passes over the middle: the ammunition is there.
  ammo: [...both(30, 95), ...both(46, 95.5)],
  cells: both(17, 83),
  vests: [],
  furies: [],
  plates: [],
  rankPlates: [],
  altar: true,
};
