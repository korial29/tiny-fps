// The landing's map (docs/ASSAULT.md, the user, 2026-12-19): Landfall played in the mode 'assault'
// (maps.ts VARIANTS). One team lands from the sea in barges, crosses the beach under fire and climbs
// the cliffs the other holds, whose two bunkers each mount a laser machine gun; the attackers win by
// taking the command post on the summit. Not mirrored: red lands (round 1's colours), blue holds
// the hill. Landfall's sea, sand, rocks and palette, its scenery's 'beach'. No DOM, no Node API.
import { BEACH } from '../beach/level';
import { DEPTH } from '../beach/frame';
import type { AssaultDef, Seat } from '../assault/types';
import type { Cove } from '../beach/cove';
import { PALETTES } from '../gen/beach/data';
import type { Spawn, TeamDef, WorldDef } from '../world';
import { BAY } from './cliff';
import { CLIMBS, JUMPS } from './climb';
import { COVER } from './cover';
import { BUNKERS, CASEMATE, FRAME, GULLIES, MID, POST, type Vec3 } from './frame';
import { BANK, bankAt, FLOORS, gy, HOLES, RELIEF } from './ground';
import { clumpsOf, trunkBox, fernsOf, marramOf, turfAt } from './flora';
import { NEST_BOXES, NESTS } from './nests';
import { WIRES } from './wires';
import { CP, GUN, WORKS } from './works';

/** A point on the ground. */
const on = (x: number, z: number): Vec3 => [x, gy(x, z), z];

/** Facing +x (the hill), and -x (the sea): forward(yaw) is (-sin yaw, -cos yaw). */
const [HILLWARD, SEAWARD] = [-Math.PI / 2, Math.PI / 2];

/** The barges' lanes along z (docs/ASSAULT.md "The barges"). */
const LANES = [30, MID, 90];

/** The attackers' spawns: on the wet sand by where the barges ground, two each side of each lane. */
const BEACH_SPAWNS: Spawn[] = LANES.flatMap(z =>
  [-4, -1.5, 1.5, 4].map((dz): Spawn => [
    FRAME.shore + 3,
    gy(FRAME.shore + 3, z + dz),
    z + dz,
    HILLWARD,
  ]),
).filter((_, i) => i % 3 !== 1);

/**
 * The defenders' spawns, over the whole camp behind the crest, out of sight of the beach, in three
 * staggered rows, no two nearer than 6 m (the user, 2026-12-22: "a random spawn in the defenders'
 * camp, never at the same place": the room draws among them).
 */
const REAR: Spawn[] = Array.from({ length: 18 }, (_, k): Spawn => {
  const [x, z] = [[157, 169, 163][k % 3], 9 + 6 * k];
  return [x, gy(x, z), z, SEAWARD];
});

/** A point on the ledge over wall `k` of climb `c`'s bay, `out` m in from its edge. */
const ledge = (c: number, k: number, out: number, z: number): Vec3 => [
  BAY.x[k] + out,
  BAY.tops[c][k],
  z,
];
/** The middle climb's tall column on its second wall: its hard way. */
const PERCH = CLIMBS[1].columns.find(c => c.tall && c.wall === 1)!;
/** Along z on the side climbs' ledges, between their columns. */
const REST = 17.3;

/**
 * One rack of each weapon on the whole map, every rack serving both teams (the user, 2026-12-22:
 * "spread the weapons, one copy of each over the whole field"), each on one of the two teams'
 * lists: the gun behind the bank half way up the beach, the rifle and the katana on a ledge half way up the
 * south and the north climb, the rail gun on the middle climb's tall column (a double jump, or two
 * ledges down from the clifftop and up again), the rocket launcher between the bunkers in the wire's
 * lane, the flak shotgun on the plateau.
 */
const RED: TeamDef = {
  base: on(FRAME.shore + 6, MID),
  spawns: BEACH_SPAWNS,
  rack: on(17, 66),
  rifle: ledge(0, 1, 3, REST),
  rail: [(PERCH.x0 + PERCH.x1) / 2, PERCH.top, (PERCH.z0 + PERCH.z1) / 2],
};
const BLUE: TeamDef = {
  base: on(166, MID),
  spawns: REAR,
  blade: ledge(2, 1, 3, FRAME.wide - REST),
  rocket: on(112, 50.3),
  flak: on(134, 75),
};

const PACKS = [
  on(68, 30),
  on(68, 90),
  // Behind the bank, for who holds it.
  on(18, 34),
  ledge(0, 2, 0.9, REST),
  ledge(2, 2, 0.9, FRAME.wide - REST),
  on(130, 48),
  on(129, 71),
];
const AMMO = [
  on(18, 86),
  on(45, 26),
  on(45, 94),
  on(72, 60),
  on(127, 60),
  // On the trenches' floors, out of their banks, which hid these two (2027-01-01).
  on(141.2, 18),
  on(135, 95),
];
const CELLS = [on(33, 72), on(158, MID)];
const VESTS = [ledge(1, 0, 0.9, MID + 2)];

/** The points the trees and the undergrowth keep clear of (flora.ts): spawns, racks, pickups. */
const KEEP: number[][] = [
  ...[RED, BLUE].flatMap(t => [
    t.base,
    ...t.spawns,
    ...[t.rack, t.blade, t.rifle, t.rail, t.flak, t.rocket].filter(p => !!p),
  ]),
  ...PACKS,
  ...AMMO,
  ...CELLS,
  ...VESTS,
  ...NESTS.flatMap(n => [n.gun, n.door]),
].map(p => [p[0], p[2]]);
const TREES = clumpsOf(KEEP);
/**
 * What grows on the dune (flora.ts, the user, 2026-12-21): the clumps of palms, each its mass of
 * leaves solid; their palms (x, z, size, seed); the ferns (x, z, kind, seed) and the marram's tufts
 * (x, z, seed), drawn only.
 */
const FERNS = fernsOf(KEEP, TREES.clumps, TREES.trees);
export const GROVE = {
  clumps: TREES.clumps,
  palms: TREES.trees,
  ferns: FERNS,
  marram: marramOf(KEEP, FERNS),
};

/** The sea's side of the bank, where a runner crouches out of the guns' sight: rounds along it, `r` m. */
const LEE: [number, number, number][] = Array.from(
  { length: 40 },
  (_, k): [number, number, number] => {
    const z = 1.5 + 3 * k;
    return [bankAt(z)[0] - BANK.sea, z, 1.6];
  },
).filter(([, z]) => bankAt(z)[1] > 1);

/** The landing's places (assault/types.ts). */
const ASSAULT: AssaultDef = {
  barges: LANES.map(z => ({
    from: [FRAME.sea, FRAME.water + FRAME.deck, z],
    to: [FRAME.ground, FRAME.water + FRAME.deck, z],
  })),
  bunkers: BUNKERS.map(([bx, bz], k) => ({
    // Inside and round the casemate, out to its wire. 9 m (8 until 2026-12-22): with the rock before
    // the slit closed to bodies, the bots found no place to hold nearer than its back wall.
    zone: { at: [bx, FLOORS[k], bz], r: 9 },
    gun: [bx + CASEMATE.inside[0] + GUN.back, FLOORS[k] + GUN.up, bz, SEAWARD],
    // In the passage, 2 m behind the back wall.
    door: on(bx + CASEMATE.inside[1] + CASEMATE.side + 2, bz),
    // Once it fell: four seats on its floor by the back wall, two in the passage by the door.
    forward: [
      ...[-3, -1.2, 1.2, 3].map((dz): Seat => [
        bx + CASEMATE.inside[1] - 1.5,
        FLOORS[k],
        bz + dz,
        HILLWARD,
      ]),
      ...[-1, 1].map((dz): Seat => {
        const [x, y, z] = on(bx + CASEMATE.inside[1] + CASEMATE.side + 1, bz + dz);
        return [x, y, z, HILLWARD];
      }),
    ],
  })),
  nests: NESTS,
  summit: { at: [POST[0], CP.ground, POST[1]], r: CP.ring + 1 },
  rear: REAR,
  // Past each gap of the seawall, at the hill's foot.
  gullies: GULLIES.map(z => on(FRAME.foot, z)),
  // The open beach alone, clear of the barges' groundings and short of the seawall: the wall and
  // the cliffs' foot are the attackers' shelter (the user, 2026-12-22: no random shell where there
  // is cover; it ran to x 80).
  shells: [FRAME.shore + 1, 4, 68, FRAME.wide - 4],
  // The shell holes and the foot of the bank, cover too, which no brush shows.
  hollows: [...HOLES, ...LEE],
  wires: WIRES,
};

/**
 * What Landfall's scenery reads of a beach that is not the hand-made one (beach/cove.ts): none of
 * its pieces, rocks, islets or palms (client/beachhead/ draws the landing's own), the hand-made
 * map's sand and sea; the hill a dune from behind the seawall up, its sand drier and greyer, grass in
 * patches toward its top (the user, 2026-12-21: "a vegetated dune: sand with ferns, and patches of
 * grass here and there at its summit"; Normandy's beaches only an example of the look).
 */
const COVE: Cove = {
  pieces: [],
  rocks: [],
  isles: [],
  palms: [],
  smokes: [],
  sand: [PALETTES[0].sand[0], [0.6, 0.56, 0.47]],
  litter: FRAME.wall + 3,
  turf: { rgb: [0.2, 0.27, 0.1], at: turfAt },
  sea: PALETTES[0].sea,
};

export const BEACHHEAD: WorldDef = {
  ...BEACH,
  name: 'Landfall',
  tag: 'Beach · landing',
  lore: 'The barges run in under the guns. Cross the sand, climb the cliffs, silence its two bunkers and take the command post on the crest.',
  brushes: [...COVER, ...WORKS, ...NEST_BOXES, ...GROVE.palms.map(trunkBox)],
  teams: [RED, BLUE],
  packs: PACKS,
  ammo: AMMO,
  cells: CELLS,
  vests: VESTS,
  furies: [],
  plates: [],
  rovers: undefined,
  drives: undefined,
  fires: [],
  station: undefined,
  floor: DEPTH,
  water: FRAME.water,
  relief: RELIEF,
  jumps: JUMPS,
  assault: ASSAULT,
  cove: COVE,
  scenery: 'beach',
};
