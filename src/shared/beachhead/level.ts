// The landing's map (docs/ASSAULT.md, the user, 2026-12-19): Landfall played in the mode 'assault'
// (maps.ts VARIANTS). One team lands from the sea in barges, crosses the beach under fire and climbs
// the hill the other holds, whose two bunkers each mount a laser machine gun; the attackers win by
// taking the command post on the summit. Not mirrored: red lands (round 1's colours), blue holds
// the hill. Landfall's sea, sand, rocks and palette, its scenery's 'beach'. No DOM, no Node API.
import { BEACH } from '../beach/level';
import { DEPTH } from '../beach/frame';
import type { AssaultDef, Seat } from '../assault/types';
import type { Cove } from '../beach/cove';
import { PALETTES } from '../gen/beach/data';
import type { Spawn, TeamDef, WorldDef } from '../world';
import { COVER } from './cover';
import { BUNKERS, CASEMATE, FRAME, GULLIES, MID, POST, type Vec3 } from './frame';
import { FLOORS, gy, RELIEF } from './ground';
import { clumpsOf, trunkBox, fernsOf, marramOf, turfAt } from './flora';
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

/** The defenders' spawns: behind the crest, out of sight of the beach. */
const REAR: Spawn[] = [44, 52, 60, 68, 76].flatMap(z =>
  [164, 169].map((x): Spawn => [x, gy(x, z + (x > 165 ? 2 : -2)), z + (x > 165 ? 2 : -2), SEAWARD]),
);

const RED: TeamDef = {
  base: on(FRAME.shore + 6, MID),
  spawns: BEACH_SPAWNS,
  // The racks on the wet sand between the lanes, out of the barges' way.
  rack: on(29, 45),
  blade: on(29, 75),
  rifle: on(28, 40),
  rail: on(28, 80),
  flak: on(29, 50),
  rocket: on(29, 70),
};
const BLUE: TeamDef = {
  base: on(166, MID),
  spawns: REAR,
  rack: on(160, 50),
  blade: on(160, 70),
  rifle: on(158, 44),
  rail: on(158, 76),
  flak: on(162, 56),
  rocket: on(162, 64),
};

const PACKS = [on(68, 30), on(68, 90), on(92, 20), on(92, 100), on(127, 48), on(127, 72)];
const AMMO = [on(48, 24), on(48, 96), on(72, 60), on(110, 60), on(136, 30), on(136, 90)];
const CELLS = [on(30, MID), on(158, MID)];
const VESTS = [on(88, MID)];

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

/** The landing's places (assault/types.ts). */
const ASSAULT: AssaultDef = {
  barges: LANES.map(z => ({
    from: [FRAME.sea, FRAME.water + FRAME.deck, z],
    to: [FRAME.ground, FRAME.water + FRAME.deck, z],
  })),
  bunkers: BUNKERS.map(([bx, bz], k) => ({
    // Inside and round the casemate.
    zone: { at: [bx, FLOORS[k], bz], r: 8 },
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
  summit: { at: [POST[0], CP.ground, POST[1]], r: CP.ring + 1 },
  rear: REAR,
  // Past each gap of the seawall, at the hill's foot.
  gullies: GULLIES.map(z => on(FRAME.foot, z)),
  // The beach and the slope's foot, clear of the barges' groundings.
  shells: [25, 4, 85, FRAME.wide - 4],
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
  lore: 'The barges run in under the guns. Cross the sand, climb the hill, silence its two bunkers and take the command post on the crest.',
  brushes: [...COVER, ...WORKS, ...GROVE.palms.map(trunkBox)],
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
  assault: ASSAULT,
  cove: COVE,
  scenery: 'beach',
};
