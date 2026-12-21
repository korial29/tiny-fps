// The control points' buildings on Highline (lot 2, 2026-12-20, decided by the main session after
// the user: "a point more interesting to capture, like a strategic building, not an empty roof"):
// A a radio relay on red's Midtown roof, B a power generator under the plaza's solar roof, C a
// landing pad on blue's Midtown roof. Each solid (brushes.ts: ghost brushes under the drawn mesh,
// added to the room on the tactics page alone) and each with lights in its holder's colour
// (mesh.ts). Metres in Highline's frame: y up, red's base at high z, the mirror line z = 120. A
// and C stand on the two mirrored roofs (x 32..64, z 166..182 and 58..74, top 21.2) between their
// crates (x 40..44 and 56..60); B on the dais (x 34..54, z 112..128, top 17.2) and its mat
// (x 38..50, z 116..124, top 17.3), symmetric across z = 120.
//
// Clear of the route legs (routes/highline.ts, flown by map-report): the middle route runs along
// x 45.5 over both Midtown roofs (z 182 to 167.5 and 58 to 72.5), so A and C keep east of x 47.5;
// on the dais it crosses from (45.5, 127.8) to (38, 109) (and blue's mirror), so B's pieces keep
// east of that line by 1.5 m. Red's route over blue's roof keeps to x 38, west of the crates.

type Vec3 = [number, number, number];
/** A box: its low and its high corners. */
export type Box = [lo: Vec3, hi: Vec3];

/** The roofs' and the dais's tops, and the mat's on the dais. */
export const [ROOF, DAIS, MAT] = [21.2, 17.2, 17.3];

/**
 * The points' middles (data.ts POINTS reads them), red's approach first: A's and C's at x 53, east
 * of the route's lane, mirrored in z (A's at the hut's corner, between it and the mast; C's on the
 * pad's deck). B's on the mat at x 49, before the generator's end under the canopy.
 */
export const RELAY_AT: Vec3 = [53, ROOF, 176];
export const PLANT_AT: Vec3 = [49, MAT, 120];
/**
 * The pad's deck: 8 m across x (the lane at x 45.5 and the crate at x 56 either side: no more room)
 * by 12 m, 0.9 m over the roof, three steps of 0.3 (STEP_H 0.5) at each end. The H in its middle.
 */
export const DECK: Box = [
  [47, ROOF, 60],
  [55, ROOF + 0.9, 72],
];
export const PAD_AT: Vec3 = [53, DECK[1][1], 64];
export const PAD_MARK: Vec3 = [51, DECK[1][1], 66];

// ---- A, the radio relay.

/**
 * The mast (pass 2, the main session: a landmark from 70 m up, not a prop): 14 m on a footing
 * 2.6 m square in the roof's free north-east part (x 47.5..64, z 175..182, past the crates), its
 * brush the footing's box, 14 m high.
 */
export const PLINTH: Box = [
  [55.1, ROOF, 177.1],
  [57.7, ROOF + 0.4, 179.7],
];
export const MAST: Box = [
  [55.1, ROOF, 177.1],
  [57.7, ROOF + 14, 179.7],
];
/** The lattice's half width at its feet and at its top, its bays (an X on each face of each). */
export const [MAST_FOOT, MAST_TOP, BAYS] = [1.2, 0.4, 7];
/** The legs' and the braces' radii: thick enough not to shimmer from 70 m up (a pixel ~0.15 m). */
export const [LEG_R, BRACE_R] = [0.13, 0.08];
/**
 * The dishes, about twice pass 1's: height over the roof, radius, yaw (0 faces -z, toward the
 * middle; PI faces +z, the roof's edge; -PI/2 faces +x, the street), each facing out of the side it
 * hangs on, tipped up 15° so its white face shows to the tactics camera over it.
 */
export const DISHES: [y: number, r: number, yaw: number][] = [
  [10.2, 1.9, Math.PI],
  [7.8, 1.7, -Math.PI / 2],
  [12.3, 1.3, 0],
];
export const DISH_TIP = (15 * Math.PI) / 180;
/**
 * The equipment hut: 5.4 m by 4 m, walls 3 m high under a roof 0.2 thick overhanging 0.15 (its
 * brush), west of the mast, east of the route's lane.
 */
export const SHED: Box = [
  [47.8, ROOF, 176.6],
  [53.2, ROOF + 3.2, 180.6],
];
export const SHED_EAVE = 0.15;
/** The battery cabinet against the footing's -z face. */
export const CABINET: Box = [
  [55.6, ROOF, 176.3],
  [57.2, ROOF + 1.3, 177.1],
];

// ---- B, the generator.

/**
 * The generator (pass 2, the main session: the central point, bigger than A's hut, read from 70 m
 * up): 9 m long, from under the canopy (x to 52.2) out over the dais's east edge (x 54) above the
 * plaza (top 15), where a steel frame carries it, so most of it shows to the tactics camera; 4 m
 * wide (the plaza's planters at z 114..117 and 123..126 stand 1 m off), 3 m high, 1.3 m under the
 * canopy. Two brushes: on the dais, and the frame's from the plaza up.
 */
export const PLAZA = 15;
export const GENSET: Box = [
  [50.5, DAIS, 118],
  [59.5, DAIS + 3, 122],
];
export const GENSET_ON: Box = [GENSET[0], [54, GENSET[1][1], GENSET[1][2]]];
export const GENSET_OUT: Box = [[54, PLAZA, GENSET[0][2]], GENSET[1]];
/** Its two exhaust stacks at the far end, mirrored across z = 120, up to 25 m. */
export const STACKS: Box[] = [
  [
    [58.4, DAIS + 3, 118.55],
    [58.9, 25, 119.05],
  ],
  [
    [58.4, DAIS + 3, 120.95],
    [58.9, 25, 121.45],
  ],
];
/** Its fans on the roof (x, radius), along its middle line. */
export const FANS: [x: number, r: number][] = [
  [54.6, 0.85],
  [56.6, 0.85],
];
/** The transformer yard on the plaza east of the dais, mirrored across z = 120, 1.5 m off the planters. */
export const YARD: Box[] = [
  [
    [55, PLAZA, 108.5],
    [59, PLAZA + 2.4, 112.5],
  ],
  [
    [55, PLAZA, 127.5],
    [59, PLAZA + 2.4, 131.5],
  ],
];
/** The canopy's roof (layout.ts): its outline, where the holder's colour runs round its edge. */
export const CANOPY: [x0: number, z0: number, x1: number, z1: number] = [34.6, 112.6, 52.2, 127.4];
/** The switchgear: two cabinets on the mat under the canopy, mirrored across z = 120 (cover in the ring). */
export const TRANSFORMERS: Box[] = [
  [
    [45.8, MAT, 116.2],
    [47.6, MAT + 1.7, 117.6],
  ],
  [
    [45.8, MAT, 122.4],
    [47.6, MAT + 1.7, 123.8],
  ],
];
/** The canopy's posts' tops (layout.ts: x 35..35.8 and 51..51.8, z 113..113.8 and 126.2..127), where the lights stand on its roof. */
export const CANOPY_TOP = 21.9;
export const CANOPY_LAMPS: [number, number][] = [
  [35.4, 113.4],
  [51.4, 113.4],
  [35.4, 126.6],
  [51.4, 126.6],
];

// ---- C, the landing pad.

/** The steps up to the deck at each z end: x 47..53, each 0.3 high, 0.45 deep. */
export const [STEP_X0, STEP_X1, STEP_RISE, STEP_RUN] = [48.5, 53.5, 0.3, 0.45];
/** The fuel tank on the roof east of the deck (along z), its radius, and the crates on the deck. */
export const TANK: Box = [
  [56.4, ROOF, 60.6],
  [58.2, ROOF + 1.75, 64.4],
];
export const CRATES: Box[] = [
  [
    [53.2, DECK[1][1], 69.2],
    [54.4, DECK[1][1] + 1.2, 70.4],
  ],
  [
    [53.4, DECK[1][1], 70.4],
    [54.3, DECK[1][1] + 0.9, 71.3],
  ],
];
/** The windsock's pole on the deck's north-west corner, its height, and its brush (a post). */
export const SOCK: [x: number, z: number, h: number] = [47.5, 71.5, 3.2];
export const SOCK_POST: Box = [
  [SOCK[0] - 0.1, DECK[1][1], SOCK[1] - 0.1],
  [SOCK[0] + 0.1, DECK[1][1] + SOCK[2], SOCK[1] + 0.1],
];
/**
 * Highline's health pack on blue's roof (map.ts packs, at 48, 21.2, 68) falls under the deck: it
 * goes to the roof's free north-east corner (on the deck, the roof under it would be a ledge in
 * its circle, test/pickups.ts).
 */
export const PACK_UNDER: Vec3 = [48, ROOF, 68];
export const PACK_ON: Vec3 = [57.5, ROOF, 72.2];

// ---- Colours (sRGB 0 to 1, as flag.ts teamRgb()).

export const STEEL_RGB = [0.6, 0.62, 0.64];
export const DARK_RGB = [0.2, 0.22, 0.25];
export const WHITE_RGB = [0.92, 0.92, 0.9];
export const YELLOW_RGB = [0.93, 0.7, 0.12];
export const CONCRETE_RGB = [0.66, 0.65, 0.62];
export const CRATE_RGB = [0.36, 0.42, 0.28];
export const COPPER_RGB = [0.55, 0.36, 0.22];
/** A point nobody holds: its lights near white, so they show against the grey roofs (pass 2). */
export const NEUTRAL_RGB = [0.95, 0.95, 0.9];
