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
  sea: -60,
  ground: 18,
  shore: 24,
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
 * The hill's crest height along z (the blockout: about 28 m in the middle, about 18 m at the ends)
 * and how much of it each band of the slope climbs: a gentle foot over `foot` m, the steeper bluff
 * from x `bluff[0]` to `bluff[1]`, then the last rise to the plateau over `top` m. Behind the plateau
 * the ground falls `fall` m over `back` m: the rear is out of sight of the beach.
 */
export const HILL = {
  ends: 18,
  middle: 28,
  foot: 10,
  bluff: [85, 115],
  top: 24,
  share: [0.12, 0.6, 0.28],
  fall: 7,
  back: 22,
  /** How far the foot waves either way of FRAME.foot along z. */
  wave: 4,
};

/**
 * The three gullies up the slope, the attack's paths, each facing a gap in the seawall: their
 * middle z; a floor `half` m either side of it, walls `wall` m wide, up to `deep` m deep between x
 * `from` and `to` (fading in over `ease` m at each end).
 */
export const GULLIES = [20, MID, 100];
export const GULLY = {
  half: 3,
  wall: 5,
  deep: 6,
  from: 80,
  to: 128,
  ease: 12,
  /** Where a wall's rounded profile starts, a share of `half` out from the middle, and how far out from the middle it ends (ground.ts natural()). */
  toe: 0,
  reach: 10.5,
  /** Metres over which the depth's two limits round into each other. */
  round: 1.5,
};

/**
 * The two bunkers, x and z of their middle, on the spurs between the gullies (the blockout's (104, 35)
 * and (104, 85), a metre to the even lattice lines, so that their floor's nodes are level inside
 * their walls). Their fire crosses over the middle gully.
 */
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
  x: 121,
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
 * face looks down 29° over the wall and the apron: the beach to the seawall), under a ceiling at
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
  sill: 0.95,
  slit: 0.8,
  apron: 0.35,
  slitHalf: 3.4,
  ceil: 2.5,
  roof: 0.6,
  visor: 0.45,
  brow: 0.4,
  berm: 3.3,
  door: 2,
  doorH: 2.2,
  passage: [2, 16, 0.6],
  wings: [
    [-3.8, 6.2],
    [-6, 9.2],
  ],
  lip: 1,
  flat: [-4, 4, 4],
};
