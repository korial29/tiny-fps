// The landing's map (docs/ASSAULT.md, the user, 2026-12-19): Landfall in the mode 'assault'. Its
// frame, from the approved Blender blockout (~/dev/tiny-fps-blockouts/landfall-assault.blend, Blender
// x = game x, Blender y = game z, Blender z = game y). The attack runs along +x, from the sea to the
// hill; the map is not mirrored. Metres, y up, the water's surface y = 0. No DOM, no Node API.

export type Vec3 = [number, number, number];

/**
 * Across x, from the sea to the hill: the barges set out at `sea` and ground near `ground`, the sand
 * meets the water at `shore` and rises to `sand` m at the seawall (`wall`); the hill's foot waves
 * round `foot`, its crest's plateau runs from `crest` to `plateau`, the defenders' rear behind it to
 * the wall nobody passes at `rear`. Along z the beach runs from 0 to `wide`, closed by a headland at
 * each end.
 */
export const FRAME = {
  // 44 m further out since the user, 2026-12-22 ("make the beach longer to cross, enlarge it"): 90 m of
  // sand to the seawall for 46, the wall and all behind it where they were. The lanes keep their 78 m.
  sea: -104,
  ground: -26,
  shore: -20,
  sand: 2.6,
  wall: 70,
  foot: 74,
  crest: 138,
  plateau: 150,
  rear: 176,
  wide: 120,
  water: 0,
  // The barges' well deck over the water, where the carried stand (BargeLane's height): the drawn
  // hull's freeboard (client/assault/barge/), and clear of Landfall's sea sheet (LIFT 0.05 m),
  // which would flood the well were the deck at the waterline (the sculptor, 2026-12-19).
  deck: 0.3,
};
/** The middle of the beach along z: the middle gully, the command post. */
export const MID = FRAME.wide / 2;

/**
 * The hill behind the seawall (raised on cliffs the user, 2026-12-22: "put the bunkers much higher,
 * on cliffs"): a gentle foot of sand over `foot` m, `toe` of the old hill's height (`old`, at the
 * ends and in the middle), up to the cliffs' foot (cliff.ts);
 * over their lip the clifftop, level to `shelf` m at x `flat`, where the bunkers stand, then the
 * rise to the crest, `ends` m high at the beach's ends and `middle` in the middle. Behind the
 * plateau the ground falls `fall` m over `back` m: the rear is out of sight of the beach.
 */
export const HILL = {
  ends: 34.5,
  middle: 37.5,
  shelf: 30,
  flat: 106,
  old: [18, 28],
  toe: 0.12,
  foot: 10,
  fall: 7,
  back: 22,
  /** How far the foot waves either way of FRAME.foot along z. */
  wave: 4,
};

/**
 * The attack's three ways up, each a climb in a bay of the cliffs (climb.ts), facing a gap in the
 * seawall: their middle z; `half` m either side of it kept clear of trees and ferns from the
 * cliffs' foot to x `to`, a tree `wall` m more. They were gullies until 2026-12-22.
 */
export const GULLIES = [20, MID, 100];
export const GULLY = { half: 3, wall: 5, to: 116 };

/**
 * The two bunkers, x and z of their middle, on the headlands between the bays (the blockout's (104, 35)
 * and (104, 85), a metre to the even lattice lines, so that their floor's nodes are level inside
 * their walls). Their fire crosses over the beach. `FLOOR` is the
 * height of their floors (17.5 until the user, 2026-12-22: "put the bunkers much higher, on cliffs").
 */
export const FLOOR = 30;
export const BUNKERS: [number, number][] = [
  [104, 36],
  [104, 84],
];

/** The command post on the plateau, the last zone. */
export const POST: [number, number] = [143, MID];

/**
 * The seawall: a wave-return wall `high` m over the sand on a gently waving line round x `x`,
 * broken by `gaps` (z0, z1) facing the gullies.
 */
export const SEAWALL = {
  x: FRAME.wall,
  high: 2.8,
  thick: 1.2,
  wave: 1.2,
  gaps: [
    [15, 25],
    [55, 65],
    [95, 105],
  ] as [number, number][],
};

/**
 * The zigzag trench under the crest: round x `x`, swinging `swing` m either way every `leg` m of z,
 * `deep` m deep, its floor `half` m either side of its line and its walls `wall` m wide; broken
 * where it meets a gully (it opens into its walls), from z `from` to `to`.
 */
export const TRENCH = {
  // 2 m further from the bunkers since 2026-12-22: room to walk between their wire and its parapet.
  x: 123,
  swing: 2.5,
  leg: 8,
  deep: 1.3,
  half: 1,
  wall: 1.4,
  from: 6,
  to: 114,
};

/** The relief's lattice: metres between two nodes (a gully's floor and the trench need it fine). */
export const CELL = 2;

/**
 * A bunker in its own frame: x from its middle up the slope (its slit faces -x, the sea), z from its
 * middle. A casemate buried in its spur (main session, 2026-12-19: a concrete mouth in the hill, not
 * an object on it): inside from x `inside[0]` to `inside[1]`, z ±`inside[2]`; the front wall `wall`
 * thick, leaning back `batter` m a metre, bulging `bulge` more at its middle as a low apron `apron`
 * high; the side and back walls `side` thick, from the lattice's line inside to the next one out, so
 * that the earth heaped over them (`berm` over the floor) rises within the walls, never inside. The
 * slit from `sill` to `sill + slit` over the floor, ±`slitHalf` along z (the gun at the slit's inner
 * face looks down 42° over the wall and the rock's lip: the beach to the seawall), under a ceiling at
 * `ceil` and a roof `roof` thick, its brow `brow` thick and out `visor` past the front, following the front's curve, its top under the berm's sod.
 * A door `door` wide and `doorH` high in the back wall opens into a passage `passage[0]` m either
 * side of its line, level through the back wall, then climbing `passage[2]` m a metre to x
 * `passage[1]`, where the trench runs. The
 * berm's grass flanks slope down the spur's sides to a low concrete lip splayed out from each of the
 * front's corners (`wings`, x and |z| of its ends), showing `lip` m over the ground before it (the
 * main session, 2026-12-19: earth, not grey slabs, beside the mouth). The lattice is level at the floor over `flat`
 * (x0, x1, |z|).
 */
export const CASEMATE = {
  inside: [-3, 4, 4],
  wall: 0.8,
  side: 2,
  batter: 0.22,
  bulge: 0.8,
  // Cut down with the lower aim (the user, 2026-12-22): 0.95, 0.8 and 0.35 before.
  sill: 0.4,
  slit: 1.35,
  apron: -0.2,
  slitHalf: 3.4,
  ceil: 2.5,
  roof: 0.6,
  visor: 0.45,
  brow: 0.4,
  berm: 3.3,
  door: 2,
  doorH: 2.2,
  passage: [2, 18, 0.6],
  wings: [
    [-3.8, 6.2],
    [-5, 8.6],
  ],
  lip: 1,
  flat: [-4, 4, 4],
};
